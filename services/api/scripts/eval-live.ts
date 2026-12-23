#!/usr/bin/env node
/**
 * Live eval (`pnpm eval`): calls the real provider through the gateway on synthetic answers.
 * It costs about $0.02 and stops at MAX_USD. It needs DEEPSEEK_API_KEY.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  AiGatewayError,
  assessmentEvaluationSchema,
  correctionOutputSchema,
  createGateway,
  DeepSeekProvider,
  mediaReflectionSchema,
  productionEvaluateOutputSchema,
  type AiRequest,
} from '@loqua/ai';
import { RULES } from '@loqua/content';
import { cefrLevelSchema, cefrRank } from '@loqua/core';
import { z } from 'zod';

const MAX_USD = 0.1;
const CONCURRENCY = 10;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(path.join(root, file));
  } catch {
    // Optional env files.
  }
}
const apiKey = process.env.DEEPSEEK_API_KEY;
if (!apiKey) {
  console.error('eval: live mode needs DEEPSEEK_API_KEY; use --recorded');
  process.exit(1);
}

const golden = z
  .object({
    samples: z.array(z.object({ level: cefrLevelSchema.nullable(), task: z.string(), text: z.string() })),
  })
  .parse(
    JSON.parse(
      readFileSync(path.join(root, 'packages/ai/fixtures/assessment.evaluate.golden.json'), 'utf8'),
    ),
  );

const gateway = createGateway({ provider: new DeepSeekProvider({ apiKey }) });
const rules = RULES.map((rule) => ({ id: rule.id, title: rule.title }));
const ruleIds = rules.map((rule) => rule.id);
const language = {
  targetLang: 'en',
  nativeLang: 'it',
  explanationMode: 'target_simple',
  proficiencyFramework: 'CEFR',
} as const;

const totals = { usd: 0, calls: 0, repairs: 0, failed: 0 };
const latencies: number[] = [];

async function call<TInput, TOutput>(request: AiRequest<TInput, TOutput>): Promise<TOutput | null> {
  if (totals.usd > MAX_USD) throw new Error(`eval: stopped at $${MAX_USD}`);
  totals.calls += 1;
  try {
    const { data, meta } = await gateway.call(request);
    totals.usd += meta.costUsd;
    totals.repairs += meta.repairs;
    latencies.push(meta.latencyMs);
    return data;
  } catch (error) {
    totals.failed += 1;
    if (error instanceof AiGatewayError) totals.usd += error.meta?.costUsd ?? 0;
    console.error(`  ${request.promptId}: ${error instanceof Error ? error.message.slice(0, 160) : 'failed'}`);
    return null;
  }
}

const levels = { exact: 0, near: 0, rated: 0, offTopicCaught: 0, offTopic: 0, badSpans: 0 };

const jobs: (() => Promise<void>)[] = golden.samples.flatMap((sample) => [
  async () => {
    const data = await call({
      promptId: 'assessment.evaluate',
      promptVersion: 3,
      tier: 'fast',
      input: { ...language, cefrTarget: 'B1', taskKind: 'writing', taskPrompt: sample.task, responseText: sample.text, ruleIds },
      schema: assessmentEvaluationSchema,
    });
    if (!data) return;
    levels.badSpans += data.errors.filter((error) => !sample.text.includes(error.span)).length;
    if (sample.level === null) {
      levels.offTopic += 1;
      if (data.confidence < 0.5) levels.offTopicCaught += 1;
      return;
    }
    const distance = Math.abs(cefrRank(data.estimatedLevel) - cefrRank(sample.level));
    levels.rated += 1;
    if (distance === 0) levels.exact += 1;
    if (distance <= 1) levels.near += 1;
  },
]);

// Answers at the length learners really write: this is where output limits used to fail.
for (const sample of golden.samples.filter((entry) => entry.level === 'B1' || entry.level === 'B2')) {
  const shared = { ...language, cefrLevel: 'B1' as const, learnerText: sample.text, rules };
  jobs.push(
    async () => {
      await call({
        promptId: 'production.evaluate',
        promptVersion: 2,
        tier: 'fast',
        input: { ...shared, mode: 'writing', taskPrompt: sample.task },
        schema: productionEvaluateOutputSchema,
      });
    },
    async () => {
      await call({
        promptId: 'correction.evaluate',
        promptVersion: 5,
        tier: 'fast',
        input: shared,
        schema: correctionOutputSchema,
      });
    },
    async () => {
      await call({
        promptId: 'media.reflect',
        promptVersion: 2,
        tier: 'fast',
        input: {
          targetLang: language.targetLang,
          nativeLang: language.nativeLang,
          explanationMode: language.explanationMode,
          learner: { level: 'B1' },
          media: { title: 'A Quiet Trip', kind: 'movie' },
          responseText: sample.text,
          ruleIds,
        },
        schema: mediaReflectionSchema,
      });
    },
  );
}

const queue = [...jobs];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await job();
  }),
);

const sorted = [...latencies].sort((left, right) => left - right);
const near = levels.near / Math.max(1, levels.rated);
const valid = 1 - totals.failed / totals.calls;
console.log(`calls ${totals.calls}, valid ${(valid * 100).toFixed(0)}%, repairs ${totals.repairs}`);
console.log(`level exact ${levels.exact}/${levels.rated}, within one ${levels.near}/${levels.rated}`);
console.log(`off-topic caught ${levels.offTopicCaught}/${levels.offTopic}, invented spans ${levels.badSpans}`);
console.log(`latency p50 ${sorted[sorted.length >> 1] ?? 0} ms, max ${sorted.at(-1) ?? 0} ms, cost $${totals.usd.toFixed(4)}`);

// Thresholds of docs/prompts/assessment.md.
const passed = valid >= 0.99 && near >= 0.85 && levels.offTopicCaught === levels.offTopic;
console.log(passed ? 'PASS' : 'FAIL');
process.exit(passed ? 0 : 1);
