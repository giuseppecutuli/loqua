/**
 * Merges the editorial verdicts (audit/item-review.json) with the hand-written corrections into
 * the revisions the content bank applies. Usage: tsx build-item-revisions.ts <manual.mjs>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { SOURCE_ITEMS, type ItemRevision } from '@loqua/content';

interface Verdict {
  readonly verdict: 'ok' | 'fix' | 'retire';
  readonly issues?: readonly string[];
  readonly prompt?: string | null;
  readonly correct?: string | null;
  readonly others?: readonly string[] | null;
  readonly explanation?: string | null;
  readonly hint?: string | null;
  readonly typedAnswers?: readonly string[] | null;
}

interface Manual {
  readonly DROP_AI: readonly string[];
  readonly RETIRE: Readonly<Record<string, readonly string[]>>;
  readonly FIX: Readonly<Record<string, ItemRevision>>;
}

const content = (path: string) => new URL(`../../../packages/content/${path}`, import.meta.url);
const manualPath = process.argv[2];
if (!manualPath) throw new Error('usage: build-item-revisions.ts <manual.mjs>');
const manual = (await import(pathToFileURL(manualPath).href)) as Manual;
const file = JSON.parse(readFileSync(content('audit/item-review.json'), 'utf8')) as {
  verdicts?: Record<string, Verdict>;
} & Record<string, Verdict>;
const verdicts: Record<string, Verdict> = file.verdicts ?? file;

function resolve(key: string): string {
  const hits = SOURCE_ITEMS.filter(
    (item) => item.id === `bank.${key}` || item.id.endsWith(`.${key}`),
  );
  const exact = hits.find((item) => item.id === `bank.${key}`);
  if (exact) return exact.id;
  if (hits.length !== 1) throw new Error(`${key}: ${hits.length} items match`);
  return hits[0]!.id;
}

const fixes = new Map(Object.entries(manual.FIX).map(([key, value]) => [resolve(key), value]));
const retired = new Map(
  Object.entries(manual.RETIRE).flatMap(([issue, keys]) =>
    keys.map((key) => [resolve(key), issue] as const),
  ),
);

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const uniqueAnswers = (texts: readonly string[]) =>
  texts.filter((text, index) => texts.findIndex((other) => same(other, text)) === index);
/** A hint that contains the answer is not a hint. Two-letter words are too common to judge. */
const givesAway = (clue: string, key: string) =>
  key.length > 3 && clue.toLowerCase().includes(key.toLowerCase());
const revisions: Record<string, ItemRevision> = {};
let typedCount = 0;

for (const item of SOURCE_ITEMS) {
  const verdict = verdicts[item.id];
  const byHand = fixes.get(item.id);
  const retireIssue = retired.get(item.id);
  if (retireIssue || (verdict?.verdict === 'retire' && !byHand)) {
    revisions[item.id] = {
      retire: true,
      issues: [retireIssue ?? verdict?.issues?.[0] ?? 'review'],
    };
    continue;
  }
  const mode = item.answerMode ?? 'mcq';
  const applyAi = verdict?.verdict === 'fix' && !byHand && !manual.DROP_AI.includes(item.id);
  // The reviewer did not see the word bank: its rewritten order prompts repeat the words.
  const promptUseful = mode !== 'order' || !verdict?.prompt?.includes(' / ');
  const wrongCount = item.options.length - 1;
  const ai: ItemRevision = applyAi
    ? {
        ...(verdict.issues ? { issues: verdict.issues } : {}),
        ...(verdict.prompt && promptUseful ? { prompt: verdict.prompt } : {}),
        ...(verdict.correct ? { correct: verdict.correct } : {}),
        ...(mode === 'mcq' && verdict.others?.length === wrongCount && wrongCount > 0
          ? { others: verdict.others }
          : {}),
        ...(verdict.explanation ? { explanation: verdict.explanation } : {}),
      }
    : {};
  const merged: ItemRevision = { ...ai, ...byHand };
  const key =
    merged.correct ?? item.options.find((option) => option.id === item.correctOptionId)?.text ?? '';
  const typed = verdict?.typedAnswers ?? [];
  const clue = byHand?.prompt || byHand?.correct ? undefined : verdict?.hint;
  const convertible =
    mode === 'mcq' &&
    !byHand &&
    !item.tags?.includes('assessment') &&
    !item.audioText &&
    (merged.prompt ?? item.prompt).includes('___') &&
    typed[0] !== undefined &&
    same(typed[0], key) &&
    !key.includes('(');
  if (convertible) typedCount += 1;
  const revision: ItemRevision = {
    ...merged,
    ...(clue && !givesAway(clue, key) ? { clue } : {}),
    ...(convertible ? { typed: uniqueAnswers([key, ...typed.slice(1)]) } : {}),
  };
  if (Object.keys(revision).length > 0) revisions[item.id] = revision;
}

writeFileSync(content('src/bank/revisions.json'), `${JSON.stringify(revisions, null, 1)}\n`);
const all = Object.values(revisions);
process.stdout.write(
  `${all.length} revisions: ${all.filter((r) => r.retire).length} retired, ` +
    `${all.filter((r) => r.prompt || r.correct || r.others || r.explanation).length} corrected, ` +
    `${all.filter((r) => r.clue).length} clues, ${typedCount} typed\n`,
);
