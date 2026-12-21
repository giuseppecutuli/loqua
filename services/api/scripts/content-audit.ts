#!/usr/bin/env node
// Reviews every foundation item with item.review. Usage:
//   pnpm content:audit run [--limit=100] [--max-usd=3] [--concurrency=10]   (live AI, resumable)
//   pnpm content:audit report
// Verdicts are kept in packages/content/audit/item-review.json; items already reviewed are skipped.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  createGateway,
  DeepSeekProvider,
  InMemoryCostSink,
  InMemoryDailyBudget,
  itemReviewOutputSchema,
  type ItemReviewInput,
  type ItemReviewOutput,
  type ItemReviewVerdict,
} from '@loqua/ai';
import { ALL_CONCEPTS, FOUNDATION_ITEMS, type FoundationItem } from '@loqua/content';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const file = path.join(root, 'packages/content/audit/item-review.json');
const [command = 'report', ...args] = process.argv.slice(2);
const flag = (name: string, fallback: number) =>
  Number(args.find((arg) => arg.startsWith(`--${name}=`))?.split('=')[1] ?? fallback);
const BATCH = 6;

function read(): Record<string, ItemReviewVerdict> {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as Record<string, ItemReviewVerdict>;
  } catch {
    return {};
  }
}

function save(verdicts: Record<string, ItemReviewVerdict>): void {
  mkdirSync(path.dirname(file), { recursive: true });
  const sorted = Object.fromEntries(
    Object.entries(verdicts).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(file, `${JSON.stringify(sorted, null, 1)}\n`);
}

const titles = new Map(ALL_CONCEPTS.map((concept) => [concept.id, concept.title]));

function toInput(item: FoundationItem): ItemReviewInput['items'][number] {
  return {
    id: item.id,
    level: item.cefrLevel,
    skill: item.skill,
    concept: titles.get(item.conceptId) ?? item.conceptId,
    mode: item.answerMode ?? 'mcq',
    prompt: item.prompt,
    audioText: item.audioText ?? null,
    correct: item.options.find((option) => option.id === item.correctOptionId)?.text ?? '',
    others: item.options
      .filter((option) => option.id !== item.correctOptionId)
      .map((option) => option.text),
    explanation: item.explanation,
  };
}

async function run(): Promise<void> {
  process.loadEnvFile(path.join(root, '.env'));
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY is required');
  const maxUsd = flag('max-usd', 3);
  const ai = createGateway({
    provider: new DeepSeekProvider({ apiKey, timeoutMs: 240_000 }),
    costSink: new InMemoryCostSink(),
    budget: new InMemoryDailyBudget(maxUsd),
  });
  const verdicts = read();
  const todo = FOUNDATION_ITEMS.filter((item) => !verdicts[item.id]).slice(0, flag('limit', 1e9));
  const batches = Array.from({ length: Math.ceil(todo.length / BATCH) }, (_, index) =>
    todo.slice(index * BATCH, (index + 1) * BATCH),
  );
  let cost = 0;
  let failed = 0;
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < batches.length && cost < maxUsd) {
      const batch = batches[next] ?? [];
      next += 1;
      try {
        const result = await ai.call<ItemReviewInput, ItemReviewOutput>({
          promptId: 'item.review',
          promptVersion: 1,
          tier: 'reason',
          input: {
            targetLang: 'en',
            nativeLang: 'it',
            explanationMode: 'target_simple',
            proficiencyFramework: 'CEFR',
            items: batch.map(toInput),
          },
          schema: itemReviewOutputSchema,
          maxRepairs: 1,
        });
        cost += result.meta.costUsd;
        const ids = new Set(batch.map((item) => item.id));
        for (const verdict of result.data.items) {
          if (ids.has(verdict.id)) verdicts[verdict.id] = verdict;
        }
      } catch (error) {
        failed += 1;
        if (failed <= 3)
          console.error(error instanceof Error ? error.message.slice(0, 200) : error);
      }
      done += 1;
      if (done % 20 === 0) {
        save(verdicts);
        console.log(`${done}/${batches.length} calls, $${cost.toFixed(3)}, failed ${failed}`);
      }
    }
  };
  await Promise.all(Array.from({ length: flag('concurrency', 10) }, worker));
  save(verdicts);
  console.log(`done: $${cost.toFixed(3)}, failed calls ${failed}`);
}

function report(): void {
  const verdicts = Object.values(read());
  const count = (pick: (verdict: ItemReviewVerdict) => readonly string[]) =>
    verdicts
      .flatMap(pick)
      .reduce<Record<string, number>>((acc, key) => ({ ...acc, [key]: (acc[key] ?? 0) + 1 }), {});
  console.log(`${verdicts.length}/${FOUNDATION_ITEMS.length} reviewed`);
  console.log(
    count((verdict) => [verdict.verdict]),
    count((verdict) => verdict.issues),
  );
}

if (command === 'run') await run();
report();
