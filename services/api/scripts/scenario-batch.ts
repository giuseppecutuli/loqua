#!/usr/bin/env node
// Offline generation of conversation scenarios. Usage:
//   pnpm scenario:batch plan     [--level=A1,B2] [--calls=40]
//   pnpm scenario:batch generate [--level=..] [--calls=..] [--max-usd=2] [--concurrency=6]  (needs DEEPSEEK_API_KEY)
//   pnpm scenario:batch sample   [--batch=<id>] [--share=0.1]   writes a markdown review sample
//   pnpm scenario:batch approve  --batch=<id> (--ids=a,b | --all)
//   pnpm scenario:batch reject   --batch=<id> --ids=a,b
// Drafts stay pending in packages/content/generated-scenarios/ until approved; approval rewrites
// packages/content/src/scenarios-generated.json, which the API serves.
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
import { CEFR_LEVELS, type CefrLevel } from '@loqua/core';
import {
  CONVERSATION_SCENARIOS,
  planScenarioGeneration,
  renderGeneratedScenarios,
  reviewSample,
  scenariosWithStatus,
  setScenarioReviewStatus,
  type ConversationScenario,
  type ScenarioBatch,
  type ScenarioReviewStatus,
} from '@loqua/content';

import { runScenarioBatch } from '../src/services/content/scenario-batch.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const batchesDir = path.join(root, 'packages/content/generated-scenarios');
const bankFile = path.join(root, 'packages/content/src/scenarios-generated.json');
for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(path.join(root, file));
  } catch {
    // Host-injected environment is also supported.
  }
}

/** Rough per-call token use of scenario.generate (5 scenarios), for the dry-run estimate. */
const EST_TOKENS = { in: 1300, out: 1900 };

const [command = 'plan', ...args] = process.argv.slice(2);

function flag(name: string): string | undefined {
  return args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
}

function levels(): CefrLevel[] | undefined {
  const value = flag('level');
  if (!value) return undefined;
  const parts = value.split(',').map((part) => part.trim().toUpperCase());
  const valid = parts.filter((part): part is CefrLevel =>
    (CEFR_LEVELS as readonly string[]).includes(part),
  );
  if (valid.length !== parts.length) throw new Error(`--level: use ${CEFR_LEVELS.join(',')}`);
  return valid;
}

function readBatches(): ScenarioBatch[] {
  mkdirSync(batchesDir, { recursive: true });
  return readdirSync(batchesDir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => JSON.parse(readFileSync(path.join(batchesDir, file), 'utf8')) as ScenarioBatch);
}

function writeBatch(batch: ScenarioBatch): void {
  mkdirSync(batchesDir, { recursive: true });
  writeFileSync(
    path.join(batchesDir, `${batch.batchId}.json`),
    `${JSON.stringify(batch, null, 2)}\n`,
  );
}

function writeBank(batches: readonly ScenarioBatch[]): number {
  const approved = scenariosWithStatus(batches, 'approved');
  writeFileSync(bankFile, renderGeneratedScenarios(approved));
  execFileSync(
    process.execPath,
    [path.join(root, 'node_modules/prettier/bin/prettier.cjs'), '--write', bankFile],
    {
      stdio: 'ignore',
    },
  );
  return approved.length;
}

function bankSoFar(batches: readonly ScenarioBatch[]): ConversationScenario[] {
  return [
    ...CONVERSATION_SCENARIOS,
    ...scenariosWithStatus(batches, 'approved'),
    ...scenariosWithStatus(batches, 'pending'),
  ];
}

function plan() {
  const batches = readBatches();
  const calls = flag('calls');
  const specs = planScenarioGeneration(bankSoFar(batches), {
    ...(levels() ? { levels: levels() } : {}),
    ...(calls ? { maxCalls: Number(calls) } : {}),
  });
  return { specs, batches };
}

function printPlan() {
  const { specs, batches } = plan();
  const model = process.env.DEEPSEEK_MODEL ?? MODEL_BY_TIER.fast;
  const perCall = estimateCostUsd(model, EST_TOKENS.in, EST_TOKENS.out);
  const byLevel = new Map<string, number>();
  for (const spec of specs) byLevel.set(spec.level, (byLevel.get(spec.level) ?? 0) + spec.count);
  console.log(
    `plan: ${specs.length} calls, ${specs.reduce((n, s) => n + s.count, 0)} scenarios, ~$${(perCall * specs.length).toFixed(2)} (model ${model}); pending ${scenariosWithStatus(batches, 'pending').length}, approved ${scenariosWithStatus(batches, 'approved').length}`,
  );
  for (const [level, count] of byLevel) console.log(`  ${level}: ${count}`);
}

async function generate() {
  const { specs, batches } = plan();
  const maxUsd = Number(flag('max-usd') ?? '2');
  if (!Number.isFinite(maxUsd) || maxUsd <= 0) throw new Error('--max-usd must be positive');
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY is required for generate; use plan for a dry run');
  if (specs.length === 0) {
    console.log('nothing to generate: level targets reached');
    return;
  }
  const model = process.env.DEEPSEEK_MODEL ?? MODEL_BY_TIER.fast;
  const ai = createGateway({
    provider: new DeepSeekProvider({ apiKey, baseUrl: process.env.DEEPSEEK_BASE_URL, model }),
    costSink: new InMemoryCostSink(),
    budget: new InMemoryDailyBudget(maxUsd),
  });
  const batchId = `scenarios-${new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '')}`;
  let lastSave = 0;
  const batch = await runScenarioBatch({
    ai,
    specs,
    existing: bankSoFar(batches),
    language: { targetLang: 'en', nativeLang: 'it', proficiencyFramework: 'CEFR' },
    batchId,
    model,
    concurrency: Number(flag('concurrency') ?? '6'),
    now: () => new Date(),
    onProgress: (event) => {
      console.log(
        `${event.done}/${event.total} ${event.spec.level} ${event.spec.domainId}: +${event.accepted} -${event.rejected} ($${event.costUsd.toFixed(3)})`,
      );
      // Save every ~10 calls so an interrupted run keeps its work.
      if (event.done - lastSave >= 10) {
        lastSave = event.done;
        writeBatch(event.snapshot);
      }
    },
  });
  writeBatch(batch);
  const reasons: Record<string, number> = {};
  for (const entry of batch.rejected) reasons[entry.reason] = (reasons[entry.reason] ?? 0) + 1;
  console.log(
    `batch ${batchId}: ${batch.items.length} pending, ${batch.rejected.length} rejected ${JSON.stringify(reasons)}, cost $${batch.costUsd.toFixed(3)}`,
  );
  console.log(`review sample: pnpm scenario:batch sample --batch=${batchId}`);
}

function sample() {
  const only = flag('batch');
  const share = Number(flag('share') ?? '0.1');
  const pending = readBatches()
    .filter((batch) => !only || batch.batchId === only)
    .flatMap((batch) =>
      batch.items.filter((entry) => entry.status === 'pending').map((entry) => entry.scenario),
    );
  const picked = reviewSample(pending, share);
  const lines = [
    `# Scenario review sample (${picked.length} of ${pending.length} pending)`,
    '',
    'Check: natural English, right level, safe, distinct, goal reachable in the turns.',
    '',
  ];
  for (const scenario of picked) {
    lines.push(
      `## ${scenario.level} · ${scenario.topic} · ${scenario.title}`,
      `\`${scenario.id}\` · ${scenario.register} · ${scenario.learnerRole} ↔ ${scenario.tutorRole} · ${scenario.maxTurns} turns`,
      '',
      `- **Setting:** ${scenario.setting}`,
      `- **Goal:** ${scenario.goal}`,
      `- **Opening:** ${scenario.openingLine}`,
      `- **Phrases:** ${scenario.targetPhrases.join(' · ')}`,
      `- **Safety:** ${scenario.safetyNotes.join(' · ')}`,
      '',
    );
  }
  const out = path.join(root, '.verify', 'scenario-review-sample.md');
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, lines.join('\n'));
  console.log(`wrote ${out}`);
}

function setStatus(status: ScenarioReviewStatus) {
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
  const updated = setScenarioReviewStatus(target, ids, status);
  writeBatch(updated);
  const total = writeBank(batches.map((batch) => (batch.batchId === batchId ? updated : batch)));
  console.log(`${batchId}: ${status}; ${total} approved generated scenarios in the bank`);
}

switch (command) {
  case 'plan':
    printPlan();
    break;
  case 'generate':
    await generate();
    break;
  case 'sample':
    sample();
    break;
  case 'approve':
    setStatus('approved');
    break;
  case 'reject':
    setStatus('rejected');
    break;
  default:
    throw new Error(`unknown command ${command}: plan | generate | sample | approve | reject`);
}
