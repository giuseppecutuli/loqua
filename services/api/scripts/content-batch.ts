#!/usr/bin/env node
// Offline batch generation for the foundation bank. Usage:
//   pnpm content:batch plan     [--purpose=practice|assessment] [--level=C1] [--skill=grammar] [--batches=20] [--per-concept=1]
//   pnpm content:batch generate [same filters] [--max-usd=0.50]   (live AI, needs DEEPSEEK_API_KEY)
//   pnpm content:batch review   [--batch=<id>]
//   pnpm content:batch approve  --batch=<id> (--ids=a,b | --all)
//   pnpm content:batch reject   --batch=<id> (--ids=a,b | --all)
// Generated items stay pending in packages/content/generated/ until approved; approval rewrites
// packages/content/src/bank/generated.ts, which is part of the foundation bank.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  createGateway,
  DeepSeekProvider,
  estimateCostUsd,
  InMemoryCostSink,
  InMemoryDailyBudget,
  MODEL_BY_TIER,
} from '@loqua/ai';
import type { CefrLevel } from '@loqua/core';
import {
  ALL_CONCEPTS,
  approvedGeneratedItems,
  FOUNDATION_ITEMS,
  GENERATED_BANK,
  GENERATION_SKILLS,
  planGeneration,
  renderGeneratedBank,
  setReviewStatus,
  type GenerationBatch,
  type GenerationPurpose,
  type GenerationSkill,
  type ReviewStatus,
} from '@loqua/content';

import { runGenerationBatch } from '../src/services/content/batch.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const batchesDir = path.join(root, 'packages/content/generated');
const bankFile = path.join(root, 'packages/content/src/bank/generated.ts');
for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(path.join(root, file));
  } catch {
    // Host-injected environment is also supported.
  }
}

/** Beta coverage targets; keep in sync with tools/content/coverage.mjs. */
const TARGETS = { practice: 2400, assessment: 600 };
const BATCH_SIZE = 6;
const DEFAULT_MAX_USD = 0.5;
const LEVELS: readonly CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
/** Rough per-call token use of exercise.generate, for the dry-run estimate. */
const EST_TOKENS = { in: 1400, out: 1300 };

const [command = 'plan', ...args] = process.argv.slice(2);

function flag(name: string): string | undefined {
  return args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
}

function list<T extends string>(name: string, allowed: readonly T[]): T[] | undefined {
  const value = flag(name);
  if (!value) return undefined;
  const parts = value.split(',').map((part) => part.trim());
  const bad = parts.filter((part) => !(allowed as readonly string[]).includes(part));
  if (bad.length > 0) throw new Error(`--${name}: unknown ${bad.join(', ')}`);
  return parts as T[];
}

function readBatches(): GenerationBatch[] {
  mkdirSync(batchesDir, { recursive: true });
  return readdirSync(batchesDir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map(
      (file) => JSON.parse(readFileSync(path.join(batchesDir, file), 'utf8')) as GenerationBatch,
    );
}

function writeBatch(batch: GenerationBatch): void {
  mkdirSync(batchesDir, { recursive: true });
  writeFileSync(
    path.join(batchesDir, `${batch.batchId}.json`),
    `${JSON.stringify(batch, null, 2)}\n`,
  );
}

function writeBank(batches: readonly GenerationBatch[]): number {
  const items = approvedGeneratedItems(batches);
  writeFileSync(bankFile, renderGeneratedBank(items));
  execFileSync(
    process.execPath,
    [path.join(root, 'node_modules/prettier/bin/prettier.cjs'), '--write', bankFile],
    {
      stdio: 'ignore',
    },
  );
  return items.length;
}

function plan() {
  const purposes: readonly GenerationPurpose[] = ['practice', 'assessment'];
  const purpose = list('purpose', purposes)?.[0];
  const pending = readBatches().flatMap((batch) =>
    batch.items.filter((entry) => entry.status === 'pending').map((entry) => entry.item),
  );
  const specs = planGeneration([...FOUNDATION_ITEMS, ...pending], ALL_CONCEPTS, {
    practiceTarget: TARGETS.practice,
    assessmentTarget: TARGETS.assessment,
    batchSize: BATCH_SIZE,
    maxBatches: Number(flag('batches') ?? 20),
    maxPerConcept: Number(flag('per-concept') ?? 1),
    ...(purpose ? { purpose } : {}),
    ...(list('level', LEVELS) ? { levels: list('level', LEVELS) } : {}),
    ...(list('skill', GENERATION_SKILLS)
      ? { skills: list<GenerationSkill>('skill', GENERATION_SKILLS) }
      : {}),
  });
  return { specs, pending };
}

async function generate() {
  const { specs, pending } = plan();
  const maxUsd = Number(flag('max-usd') ?? DEFAULT_MAX_USD);
  if (!Number.isFinite(maxUsd) || maxUsd <= 0) throw new Error('--max-usd must be positive');
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY is required for generate; use plan for a dry run');
  if (specs.length === 0) {
    console.log('nothing to generate: targets reached for these filters');
    return;
  }
  const model = process.env.DEEPSEEK_MODEL ?? MODEL_BY_TIER.fast;
  const ai = createGateway({
    provider: new DeepSeekProvider({ apiKey, baseUrl: process.env.DEEPSEEK_BASE_URL, model }),
    costSink: new InMemoryCostSink(),
    budget: new InMemoryDailyBudget(maxUsd),
  });
  const now = new Date();
  const batchId = `batch-${now.toISOString().replace(/[-:]/g, '').replace(/\..*/, '')}`;
  const batch = await runGenerationBatch({
    ai,
    specs,
    concepts: ALL_CONCEPTS,
    existing: [...FOUNDATION_ITEMS, ...pending],
    language: {
      targetLang: 'en',
      nativeLang: 'it',
      explanationMode: 'target_simple',
      proficiencyFramework: 'CEFR',
    },
    maxUsd,
    batchId,
    model,
    now: () => new Date(),
    onProgress: (event) =>
      console.log(
        `${event.index + 1}/${event.total} ${event.conceptId}: +${event.accepted} -${event.rejected} ($${event.costUsd.toFixed(4)})`,
      ),
  });
  writeBatch(batch);
  const reasons = Object.entries(
    batch.rejected.reduce<Record<string, number>>((acc, entry) => {
      acc[entry.reason] = (acc[entry.reason] ?? 0) + 1;
      return acc;
    }, {}),
  );
  console.log(
    `batch ${batchId}: ${batch.items.length} pending, ${batch.rejected.length} rejected ${JSON.stringify(Object.fromEntries(reasons))}, cost $${batch.costUsd.toFixed(4)}`,
  );
  console.log(`review: pnpm content:batch review --batch=${batchId}`);
}

function review() {
  const only = flag('batch');
  for (const batch of readBatches()) {
    if (only && batch.batchId !== only) continue;
    const pending = batch.items.filter((entry) => entry.status === 'pending');
    console.log(`\n# ${batch.batchId} (${pending.length} pending / ${batch.items.length})`);
    for (const { item } of pending) {
      const correct = item.options.find((option) => option.id === item.correctOptionId)?.text;
      console.log(`\n[${item.id}] ${item.cefrLevel} ${item.skill} ${item.type} (${item.tags[0]})`);
      if (item.audioText) console.log(`  audio: ${item.audioText}`);
      console.log(`  ${item.prompt}`);
      if (item.wordBank) console.log(`  words: ${item.wordBank.join(' / ')}`);
      console.log(`  options: ${item.options.map((option) => option.text).join(' | ')}`);
      console.log(`  answer: ${correct}`);
      console.log(`  why: ${item.explanation}`);
    }
  }
}

function setStatus(status: ReviewStatus) {
  const batchId = flag('batch');
  if (!batchId) throw new Error('--batch=<id> is required');
  const ids = args.includes('--all')
    ? 'all'
    : new Set(
        (flag('ids') ?? '')
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean),
      );
  if (ids !== 'all' && ids.size === 0) throw new Error('pass --ids=a,b or --all');
  const batches = readBatches();
  const target = batches.find((batch) => batch.batchId === batchId);
  if (!target) throw new Error(`unknown batch ${batchId}`);
  const updated = setReviewStatus(target, ids, status);
  writeBatch(updated);
  const total = writeBank(batches.map((batch) => (batch.batchId === batchId ? updated : batch)));
  console.log(`${batchId}: ${status}; generated bank now has ${total} approved items`);
}

function printPlan() {
  const { specs, pending } = plan();
  const model = process.env.DEEPSEEK_MODEL ?? MODEL_BY_TIER.fast;
  const perCall = estimateCostUsd(model, EST_TOKENS.in, EST_TOKENS.out);
  const items = specs.reduce((total, spec) => total + spec.count, 0);
  const byKey = new Map<string, number>();
  for (const spec of specs) {
    const concept = ALL_CONCEPTS.find((entry) => entry.id === spec.conceptId);
    const key = `${spec.purpose} ${concept?.level ?? '?'} ${concept?.domain ?? '?'}`;
    byKey.set(key, (byKey.get(key) ?? 0) + spec.count);
  }
  console.log(
    `plan: ${specs.length} calls, ${items} items requested, ~$${(perCall * specs.length).toFixed(4)} (model ${model}); ${pending.length} items already pending review; ${GENERATED_BANK.items.length} approved generated items in the bank`,
  );
  for (const [key, count] of [...byKey.entries()].sort()) console.log(`  ${key}: ${count}`);
}

switch (command) {
  case 'plan':
    printPlan();
    break;
  case 'generate':
    await generate();
    break;
  case 'review':
    review();
    break;
  case 'approve':
    setStatus('approved');
    break;
  case 'reject':
    setStatus('rejected');
    break;
  default:
    throw new Error(`unknown command ${command}: plan | generate | review | approve | reject`);
}
