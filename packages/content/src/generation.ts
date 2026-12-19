import type { AnswerMode, AssessmentItemType, CefrLevel } from '@loqua/core';

import { LEVEL_DIFFICULTY } from './bank/builder.js';
import { validateFoundationItems, type FoundationItem } from './item-bank.js';
import type { Concept } from './knowledge-graph.js';

// Offline batch generation: deterministic planning of what to generate, and deterministic
// acceptance of AI drafts before a human review. The AI call itself lives in the API script.

export type GenerationPurpose = 'practice' | 'assessment';
export type GenerationSkill = 'grammar' | 'vocabulary' | 'reading' | 'listening' | 'pragmatics';
export type GenerationType = Extract<
  AssessmentItemType,
  | 'cloze'
  | 'transformation'
  | 'word_order'
  | 'error_spotting'
  | 'reuse_lexicon'
  | 'reading_mcq'
  | 'listening_mcq'
>;

export const GENERATION_SKILLS: readonly GenerationSkill[] = [
  'grammar',
  'vocabulary',
  'reading',
  'listening',
  'pragmatics',
];

export const GENERATION_TYPES: Record<
  GenerationSkill,
  Record<GenerationPurpose, readonly GenerationType[]>
> = {
  grammar: {
    practice: ['cloze', 'transformation', 'word_order', 'error_spotting'],
    assessment: ['cloze', 'error_spotting'],
  },
  vocabulary: { practice: ['cloze', 'reuse_lexicon'], assessment: ['cloze', 'reuse_lexicon'] },
  reading: { practice: ['reading_mcq'], assessment: ['reading_mcq'] },
  listening: { practice: ['listening_mcq'], assessment: [] },
  pragmatics: { practice: ['cloze', 'reading_mcq'], assessment: ['cloze'] },
};

const ANSWER_MODE_BY_TYPE: Record<GenerationType, Exclude<AnswerMode, 'write' | 'speak'>> = {
  cloze: 'mcq',
  error_spotting: 'mcq',
  reuse_lexicon: 'mcq',
  reading_mcq: 'mcq',
  listening_mcq: 'mcq',
  transformation: 'text',
  word_order: 'order',
};

/** Share of each target per level. Placement needs finer discrimination at B1-C1; practice
 * needs a long runway at every level a learner can sit at. */
export const LEVEL_SHARE: Record<GenerationPurpose, Record<CefrLevel, number>> = {
  practice: { A1: 0.15, A2: 0.2, B1: 0.25, B2: 0.2, C1: 0.2 },
  assessment: { A1: 0.125, A2: 0.125, B1: 0.25, B2: 0.25, C1: 0.25 },
};

/** Max words in a single-sentence prompt (gap sentences and word-order answers). */
export const SENTENCE_WORD_LIMIT: Record<CefrLevel, number> = {
  A1: 10,
  A2: 12,
  B1: 18,
  B2: 24,
  C1: 30,
};
const PASSAGE_WORD_LIMIT = 120;
const INSTRUCTION_SLACK = 8;

const TOPICS = [
  'work',
  'friends',
  'travel',
  'food',
  'home',
  'shopping',
  'free time',
  'health',
  'city',
  'money',
  'family',
  'technology',
] as const;

export interface GenerationSpec {
  readonly conceptId: string;
  readonly purpose: GenerationPurpose;
  readonly count: number;
  readonly types: readonly GenerationType[];
  readonly topics: readonly string[];
}

export interface GenerationPlanOptions {
  readonly practiceTarget: number;
  readonly assessmentTarget: number;
  readonly batchSize: number;
  readonly maxBatches: number;
  /** Batches per concept and purpose in one run; more makes items of one concept too alike. */
  readonly maxPerConcept?: number;
  readonly purpose?: GenerationPurpose;
  readonly levels?: readonly CefrLevel[];
  readonly skills?: readonly GenerationSkill[];
}

const NAMESPACED_CONCEPT = /^[a-z]{2,3}\./;
const LEVEL_ORDER: Record<CefrLevel, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };

function isGenerationSkill(value: string): value is GenerationSkill {
  return (GENERATION_SKILLS as readonly string[]).includes(value);
}

export function isAssessmentItem(item: FoundationItem): boolean {
  return item.tags.includes('assessment');
}

function eligibleConcepts(
  concepts: readonly Concept[],
  purpose: GenerationPurpose,
  options: GenerationPlanOptions,
): Concept[] {
  return concepts.filter((concept) => {
    // Legacy ids (concept-en-*) only keep old items linked; new items use namespaced ids.
    if (!NAMESPACED_CONCEPT.test(concept.id)) return false;
    if (!isGenerationSkill(concept.domain)) return false;
    if (GENERATION_TYPES[concept.domain][purpose].length === 0) return false;
    if (options.levels && !options.levels.includes(concept.level)) return false;
    if (options.skills && !options.skills.includes(concept.domain)) return false;
    return true;
  });
}

/**
 * Water-filling: each batch goes to the concept with the fewest items (existing + planned),
 * ties broken towards higher levels, where the runway is shortest.
 */
function fill(
  concepts: readonly Concept[],
  counts: Map<string, number>,
  gap: number,
  purpose: GenerationPurpose,
  batchSize: number,
  maxBatches: number,
  maxPerConcept: number,
): GenerationSpec[] {
  const specs: GenerationSpec[] = [];
  const picked = new Map<string, number>();
  let remaining = gap;
  while (remaining > 0 && specs.length < maxBatches) {
    const next = concepts
      .filter((concept) => (picked.get(concept.id) ?? 0) < maxPerConcept)
      .sort(
        (a, b) =>
          (counts.get(a.id) ?? 0) - (counts.get(b.id) ?? 0) ||
          LEVEL_ORDER[b.level] - LEVEL_ORDER[a.level] ||
          a.id.localeCompare(b.id),
      )[0];
    if (!next || !isGenerationSkill(next.domain)) break;
    const count = Math.min(batchSize, remaining);
    const seq = specs.length;
    specs.push({
      conceptId: next.id,
      purpose,
      count,
      types: GENERATION_TYPES[next.domain][purpose],
      topics: [0, 1, 2].map((offset) => TOPICS[(seq * 3 + offset) % TOPICS.length] ?? 'work'),
    });
    counts.set(next.id, (counts.get(next.id) ?? 0) + count);
    picked.set(next.id, (picked.get(next.id) ?? 0) + 1);
    remaining -= count;
  }
  return specs;
}

function countBy(items: readonly FoundationItem[], keep: (item: FoundationItem) => boolean) {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (keep(item)) counts.set(item.conceptId, (counts.get(item.conceptId) ?? 0) + 1);
  }
  return counts;
}

function interleave<T>(a: readonly T[], b: readonly T[]): T[] {
  const out: T[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const left = a[i];
    const right = b[i];
    if (left) out.push(left);
    if (right) out.push(right);
  }
  return out;
}

function planPurpose(
  items: readonly FoundationItem[],
  concepts: readonly Concept[],
  options: GenerationPlanOptions,
  purpose: GenerationPurpose,
): GenerationSpec[] {
  const matches = (item: FoundationItem) => isAssessmentItem(item) === (purpose === 'assessment');
  const target = purpose === 'assessment' ? options.assessmentTarget : options.practiceTarget;
  const counts = countBy(items, matches);
  const pool = eligibleConcepts(concepts, purpose, options);
  const specs: GenerationSpec[] = [];
  // Highest levels first: their runway and placement discrimination are the thinnest.
  for (const level of ['C1', 'B2', 'B1', 'A2', 'A1'] as const) {
    const current = items.filter((item) => matches(item) && item.cefrLevel === level).length;
    specs.push(
      ...fill(
        pool.filter((concept) => concept.level === level),
        counts,
        Math.round(target * LEVEL_SHARE[purpose][level]) - current,
        purpose,
        options.batchSize,
        options.maxBatches,
        options.maxPerConcept ?? 1,
      ),
    );
  }
  return specs;
}

export function planGeneration(
  items: readonly FoundationItem[],
  concepts: readonly Concept[],
  options: GenerationPlanOptions,
): GenerationSpec[] {
  const practice =
    options.purpose === 'assessment' ? [] : planPurpose(items, concepts, options, 'practice');
  const assessment =
    options.purpose === 'practice' ? [] : planPurpose(items, concepts, options, 'assessment');
  return interleave(practice, assessment).slice(0, options.maxBatches);
}

export interface GeneratedDraft {
  readonly type: string;
  readonly prompt: string;
  readonly audioText: string | null;
  readonly answerMode: string;
  readonly wordBank: readonly string[] | null;
  readonly answers: readonly string[];
  readonly explanation: string;
  readonly difficulty: number;
  readonly topic: string;
  readonly selfCheck: {
    readonly uniqueAnswer: boolean;
    readonly ambiguous: boolean;
    readonly cefrAppropriate: boolean;
  };
}

export type DraftRejectionReason =
  | 'self_check'
  | 'type_not_allowed'
  | 'answer_mode'
  | 'answers'
  | 'duplicate_answers'
  | 'audio_text'
  | 'word_bank'
  | 'missing_gap'
  | 'too_long'
  | 'duplicate'
  | 'invalid'
  | 'generation_failed';

export interface DraftRejection {
  readonly prompt: string;
  readonly reason: DraftRejectionReason;
  readonly detail?: string;
}

export interface DraftAcceptance {
  readonly accepted: readonly FoundationItem[];
  readonly rejected: readonly DraftRejection[];
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/** Dedupe key: case, spacing and punctuation do not make a prompt new. */
export function generationDedupeKey(item: Pick<FoundationItem, 'prompt' | 'audioText'>): string {
  return [...words(item.prompt), '|', ...words(item.audioText ?? '')].join(' ');
}

function fnv1a(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Answers that differ only in case or punctuation count once; the first spelling wins. */
function uniqueAnswers(answers: readonly string[]): string[] {
  const seen = new Set<string>();
  return answers
    .map((answer) => answer.trim())
    .filter((answer) => {
      const key = words(answer).join(' ');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/** Deterministic shuffle of the answer's words that never returns the solved order. */
function shuffledWordBank(sentence: string, seed: string): string[] {
  const tokens = sentence
    .trim()
    .replace(/[.?!]$/, '')
    .split(/\s+/);
  const out = [...tokens];
  let state = Number.parseInt(seed, 16) || 1;
  for (let i = out.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    const j = state % (i + 1);
    [out[i], out[j]] = [out[j] ?? '', out[i] ?? ''];
  }
  if (out.join(' ') === tokens.join(' ')) out.push(out.shift() ?? '');
  return out;
}

const OPTION_IDS = ['a', 'b', 'c', 'd', 'e'] as const;

function toOptions(answers: readonly string[], mode: AnswerMode, seed: string) {
  if (mode !== 'mcq') {
    return {
      options: answers.map((text, i) => ({ id: OPTION_IDS[i] ?? `o${i}`, text })),
      correctOptionId: 'a',
    };
  }
  const position = Number.parseInt(seed.slice(0, 4), 16) % answers.length;
  const ordered = [...answers.slice(1)];
  ordered.splice(position, 0, answers[0] ?? '');
  return {
    options: ordered.map((text, i) => ({ id: OPTION_IDS[i] ?? `o${i}`, text })),
    correctOptionId: OPTION_IDS[position] ?? 'a',
  };
}

function checkDraft(
  draft: GeneratedDraft,
  spec: GenerationSpec,
  concept: Concept,
): DraftRejection | null {
  const reject = (reason: DraftRejectionReason, detail?: string): DraftRejection => ({
    prompt: draft.prompt,
    reason,
    ...(detail ? { detail } : {}),
  });
  const { selfCheck } = draft;
  if (!selfCheck.uniqueAnswer || selfCheck.ambiguous || !selfCheck.cefrAppropriate) {
    return reject('self_check');
  }
  const type = spec.types.find((entry) => entry === draft.type);
  if (!type) return reject('type_not_allowed', draft.type);
  const mode = ANSWER_MODE_BY_TYPE[type];
  if (draft.answerMode !== mode) return reject('answer_mode', `${draft.answerMode} for ${type}`);

  if (draft.answers.some((answer) => words(answer).length === 0)) return reject('answers');
  const answers = uniqueAnswers(draft.answers);
  // Text answers may repeat with different punctuation; repeated mcq options are a broken item.
  if (mode === 'mcq' && answers.length !== draft.answers.length) return reject('duplicate_answers');
  if (mode === 'mcq' && (answers.length < 3 || answers.length > 5)) return reject('answers');
  if (mode === 'order' && answers.length !== 1) return reject('answers');

  const listening = concept.domain === 'listening';
  if (listening !== (draft.audioText !== null && draft.audioText.trim().length > 0)) {
    return reject('audio_text');
  }
  if (mode === 'order' && words(draft.answers[0] ?? '').length < 3) return reject('word_bank');
  if (type === 'cloze' && !draft.prompt.includes('___')) return reject('missing_gap');

  const limit = SENTENCE_WORD_LIMIT[concept.level];
  if (type === 'reading_mcq') {
    if (words(draft.prompt).length > PASSAGE_WORD_LIMIT) return reject('too_long');
  } else if (listening) {
    if (words(draft.audioText ?? '').length > PASSAGE_WORD_LIMIT) return reject('too_long');
  } else if (type === 'word_order') {
    if (words(draft.answers[0] ?? '').length > limit) return reject('too_long');
  } else if (words(draft.prompt).length > limit + INSTRUCTION_SLACK) {
    return reject('too_long');
  }
  return null;
}

function bankPromptKey(prompt: string): string {
  return prompt.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * The bank needs unique prompts. Listening items may legitimately share a generic question
 * over different audio, so a taken prompt gets its situation as a prefix before giving up.
 */
export function disambiguatePrompt(
  prompt: string,
  topic: string,
  used: ReadonlySet<string>,
  audioText?: string,
): string | null {
  const trimmed = prompt.trim();
  const label = topic.trim();
  const opening = audioText?.trim().split(/\s+/).slice(0, 5).join(' ');
  const candidates = [
    trimmed,
    ...(label ? [`${label.charAt(0).toUpperCase()}${label.slice(1)}: ${trimmed}`] : []),
    ...(opening ? [`"${opening}…" ${trimmed}`] : []),
  ];
  return candidates.find((candidate) => !used.has(bankPromptKey(candidate))) ?? null;
}

export function acceptGeneratedDrafts(input: {
  readonly drafts: readonly GeneratedDraft[];
  readonly spec: GenerationSpec;
  readonly concept: Concept;
  readonly existing: readonly FoundationItem[];
}): DraftAcceptance {
  const { spec, concept } = input;
  const seen = new Set(input.existing.map(generationDedupeKey));
  const usedPrompts = new Set(input.existing.map((item) => bankPromptKey(item.prompt)));
  // Audio is the content of a listening item: the same audio is a duplicate whatever the question.
  const usedAudio = new Set(
    input.existing.flatMap((item) => (item.audioText ? [words(item.audioText).join(' ')] : [])),
  );
  const accepted: FoundationItem[] = [];
  const rejected: DraftRejection[] = [];

  for (const draft of input.drafts) {
    const problem = checkDraft(draft, spec, concept);
    if (problem) {
      rejected.push(problem);
      continue;
    }
    const key = generationDedupeKey({
      prompt: draft.prompt,
      ...(draft.audioText ? { audioText: draft.audioText } : {}),
    });
    const audioKey = draft.audioText ? words(draft.audioText).join(' ') : null;
    const prompt =
      seen.has(key) || (audioKey !== null && usedAudio.has(audioKey))
        ? null
        : disambiguatePrompt(draft.prompt, draft.topic, usedPrompts, draft.audioText ?? undefined);
    if (prompt === null) {
      rejected.push({ prompt: draft.prompt, reason: 'duplicate' });
      continue;
    }
    const type = draft.type as GenerationType;
    const mode = ANSWER_MODE_BY_TYPE[type];
    const hash = fnv1a(key);
    const difficulty = LEVEL_DIFFICULTY[concept.level] + (draft.difficulty - 3) * 0.2;
    const item: FoundationItem = {
      id: `gen.${concept.id.replace(/^[a-z]+\./, '').replace(/\./g, '_')}.${hash}`,
      conceptId: concept.id,
      skill: concept.domain,
      cefrLevel: concept.level,
      type,
      prompt,
      ...(draft.audioText ? { audioText: draft.audioText.trim() } : {}),
      ...(mode !== 'mcq' ? { answerMode: mode } : {}),
      ...(mode === 'order' ? { wordBank: shuffledWordBank(draft.answers[0] ?? '', hash) } : {}),
      ...toOptions(uniqueAnswers(draft.answers), mode, hash),
      explanation: draft.explanation.trim(),
      difficultyB: Math.round(Math.min(3, Math.max(-3, difficulty)) * 100) / 100,
      topic: draft.topic.trim().toLowerCase(),
      register: 'neutral',
      tags: [spec.purpose, 'generated', type, concept.level],
    };
    const errors = validateFoundationItems([item], [concept]);
    if (errors.length > 0) {
      rejected.push({ prompt: draft.prompt, reason: 'invalid', detail: errors.join('; ') });
      continue;
    }
    seen.add(key);
    usedPrompts.add(bankPromptKey(prompt));
    if (audioKey !== null) usedAudio.add(audioKey);
    accepted.push(item);
  }
  return { accepted, rejected };
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface GenerationBatchItem {
  readonly status: ReviewStatus;
  readonly purpose: GenerationPurpose;
  readonly item: FoundationItem;
}

/** One offline run: kept in the repo as the review record for its items. */
export interface GenerationBatch {
  readonly batchId: string;
  readonly createdAt: string;
  readonly promptId: string;
  readonly promptVersion: number;
  readonly model: string;
  readonly costUsd: number;
  readonly items: readonly GenerationBatchItem[];
  readonly rejected: readonly DraftRejection[];
}

export function approvedGeneratedItems(batches: readonly GenerationBatch[]): FoundationItem[] {
  return batches
    .flatMap((batch) => batch.items)
    .filter((entry) => entry.status === 'approved')
    .map((entry) => entry.item)
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function setReviewStatus(
  batch: GenerationBatch,
  ids: ReadonlySet<string> | 'all',
  status: ReviewStatus,
): GenerationBatch {
  return {
    ...batch,
    items: batch.items.map((entry) =>
      (ids === 'all' ? entry.status === 'pending' : ids.has(entry.item.id))
        ? { ...entry, status }
        : entry,
    ),
  };
}

/** Source of `bank/generated.ts`; written by the batch tool, never edited by hand. */
export function renderGeneratedBank(items: readonly FoundationItem[]): string {
  return [
    '// Generated by `pnpm content:batch approve`. Do not edit by hand: edit the batch file in',
    '// packages/content/generated/ and approve again.',
    "import type { FoundationItem, FoundationItemPack } from '../item-bank.js';",
    '',
    `const items: FoundationItem[] = ${JSON.stringify(items, null, 2)};`,
    '',
    "export const GENERATED_BANK: FoundationItemPack = { id: 'bank.generated.v1', items };",
    '',
  ].join('\n');
}
