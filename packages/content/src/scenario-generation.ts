import { CEFR_LEVELS, type CefrLevel } from '@loqua/core';

import { SCENARIO_DOMAINS, type ScenarioDomain } from './scenario-topics.js';
import {
  CONVERSATION_REGISTERS,
  type ConversationRegister,
  type ConversationScenario,
} from './scenarios.js';

/** Scenario bank size per level: beginners get more, because they stay longer per level. */
export const SCENARIO_LEVEL_TARGETS: Readonly<Record<CefrLevel, number>> = {
  A1: 500,
  A2: 650,
  B1: 750,
  B2: 600,
  C1: 500,
};

export const SCENARIOS_PER_CALL = 5;

/**
 * Situation angles rotated across calls so one domain does not yield the same scene five times
 * (e.g. ordering coffee again and again). Each scenario in a call gets a different angle.
 */
export const SCENARIO_ANGLES = [
  'a first-time experience',
  'something goes wrong and must be fixed',
  'making a request or asking a favour',
  'a phone or video call',
  'helping someone else',
  'a change of plans at short notice',
  'choosing between options',
  'a misunderstanding to clear up',
  'giving or asking for an opinion',
  'a time pressure or deadline',
  'explaining a personal preference or need',
  'a follow-up after something already happened',
  'a recommendation or advice between people',
  'a polite complaint',
  'arranging details for later',
] as const;

/** Register mix per level: casual everyday talk early, more formal situations later. */
const REGISTERS_BY_LEVEL: Readonly<Record<CefrLevel, readonly ConversationRegister[]>> = {
  A1: ['casual', 'neutral', 'casual', 'neutral', 'neutral'],
  A2: ['casual', 'neutral', 'neutral', 'casual', 'formal'],
  B1: ['casual', 'neutral', 'formal', 'neutral', 'casual'],
  B2: ['neutral', 'formal', 'casual', 'neutral', 'formal'],
  C1: ['formal', 'neutral', 'formal', 'casual', 'neutral'],
};

/** Upper bound on words in a target phrase, so beginners get short, reusable chunks. */
const MAX_PHRASE_WORDS: Readonly<Record<CefrLevel, number>> = {
  A1: 9,
  A2: 12,
  B1: 16,
  B2: 20,
  C1: 26,
};

const BANNED_TERMS = [
  'election',
  'politic',
  'religio',
  'church',
  'mosque',
  'drugs',
  'gambling',
  'weapon',
  'suicide',
  'credit card number',
  'password is',
];

export type ScenarioReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ScenarioDraftInput {
  readonly title: string;
  readonly setting: string;
  readonly goal: string;
  readonly learnerRole: string;
  readonly tutorRole: string;
  readonly register: ConversationRegister;
  readonly targetPhrases: readonly string[];
  readonly openingLine: string;
  readonly maxTurns: number;
  readonly safetyNotes: readonly string[];
}

export interface ScenarioGenerationSpec {
  readonly domainId: string;
  readonly level: CefrLevel;
  readonly count: number;
  readonly registers: readonly ConversationRegister[];
  /** One angle per requested scenario (SCENARIO_ANGLES). */
  readonly angles: readonly string[];
}

export interface ScenarioBatchEntry {
  readonly status: ScenarioReviewStatus;
  readonly scenario: ConversationScenario;
}

export interface ScenarioBatch {
  readonly batchId: string;
  readonly createdAt: string;
  readonly model: string;
  readonly costUsd: number;
  readonly items: readonly ScenarioBatchEntry[];
  readonly rejected: readonly { readonly reason: string; readonly title: string }[];
}

function levelIndex(level: CefrLevel): number {
  return CEFR_LEVELS.indexOf(level);
}

export function domainCoversLevel(domain: ScenarioDomain, level: CefrLevel): boolean {
  const index = levelIndex(level);
  return index >= levelIndex(domain.minLevel) && index <= levelIndex(domain.maxLevel);
}

/**
 * Splits each level target evenly over the domains valid at that level, minus what already
 * exists (approved or pending), into calls of at most SCENARIOS_PER_CALL.
 */
export function planScenarioGeneration(
  existing: readonly Pick<ConversationScenario, 'level' | 'domain'>[],
  options: {
    readonly targets?: Readonly<Record<CefrLevel, number>>;
    readonly levels?: readonly CefrLevel[];
    readonly maxCalls?: number;
    readonly domains?: readonly ScenarioDomain[];
  } = {},
): ScenarioGenerationSpec[] {
  const targets = options.targets ?? SCENARIO_LEVEL_TARGETS;
  const domains = options.domains ?? SCENARIO_DOMAINS;
  const have = new Map<string, number>();
  for (const scenario of existing) {
    if (!scenario.domain) continue;
    const key = `${scenario.domain}|${scenario.level}`;
    have.set(key, (have.get(key) ?? 0) + 1);
  }

  // One queue per (domain, level) cell, then round-robin so consecutive and concurrent calls
  // hit different cells and every later call of a cell sees the titles of the earlier ones.
  const queues: ScenarioGenerationSpec[][] = [];
  for (const level of options.levels ?? CEFR_LEVELS) {
    const eligible = domains.filter((domain) => domainCoversLevel(domain, level));
    if (eligible.length === 0) continue;
    const base = Math.floor(targets[level] / eligible.length);
    const extra = targets[level] - base * eligible.length;
    eligible.forEach((domain, index) => {
      const want = base + (index < extra ? 1 : 0);
      const already = have.get(`${domain.id}|${level}`) ?? 0;
      let missing = want - already;
      let call = 0;
      const queue: ScenarioGenerationSpec[] = [];
      while (missing > 0) {
        const count = Math.min(SCENARIOS_PER_CALL, missing);
        const mix = REGISTERS_BY_LEVEL[level];
        const registers = Array.from(
          { length: count },
          (_, offset) => mix[(call * SCENARIOS_PER_CALL + offset) % mix.length] ?? 'neutral',
        );
        const angles = Array.from(
          { length: count },
          (_, offset) =>
            SCENARIO_ANGLES[
              (already + call * SCENARIOS_PER_CALL + offset + index * 7) % SCENARIO_ANGLES.length
            ] ?? SCENARIO_ANGLES[0],
        );
        queue.push({ domainId: domain.id, level, count, registers, angles });
        missing -= count;
        call += 1;
      }
      if (queue.length > 0) queues.push(queue);
    });
  }
  const specs: ScenarioGenerationSpec[] = [];
  for (let round = 0; queues.some((queue) => round < queue.length); round += 1) {
    for (const queue of queues) {
      const spec = queue[round];
      if (spec) specs.push(spec);
    }
  }
  return options.maxCalls === undefined ? specs : specs.slice(0, options.maxCalls);
}

const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'your', 'from', 'into', 'about', 'some']);

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9' ]+/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function jaccard(left: readonly string[], right: readonly string[]): number {
  const a = new Set(left);
  const b = new Set(right);
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return shared / (a.size + b.size - shared);
}

export function normalizeTitle(title: string): string {
  return words(title).join(' ');
}

/** Same title, or the same situation and goal with a few words swapped. */
export function isNearDuplicate(
  draft: Pick<ScenarioDraftInput, 'title' | 'setting' | 'goal'>,
  others: readonly Pick<ConversationScenario, 'title' | 'setting' | 'goal'>[],
): boolean {
  const title = normalizeTitle(draft.title);
  const titleWords = words(draft.title);
  const body = words(`${draft.setting} ${draft.goal}`);
  return others.some(
    (other) =>
      normalizeTitle(other.title) === title ||
      (titleWords.length >= 2 && jaccard(titleWords, words(other.title)) >= 0.6) ||
      jaccard(body, words(`${other.setting} ${other.goal}`)) >= 0.6,
  );
}

/** Deterministic checks a draft must pass before it can even reach human review. */
export function validateScenarioDraft(
  draft: ScenarioDraftInput,
  level: CefrLevel,
  requested: readonly ConversationRegister[],
): string | null {
  if (!CONVERSATION_REGISTERS.includes(draft.register)) return 'invalid_register';
  if (!requested.includes(draft.register)) return 'unrequested_register';
  if (draft.targetPhrases.length < 3 || draft.targetPhrases.length > 6) return 'phrase_count';
  if (
    new Set(draft.targetPhrases.map((p) => p.trim().toLowerCase())).size !==
    draft.targetPhrases.length
  ) {
    return 'duplicate_phrase';
  }
  const limit = MAX_PHRASE_WORDS[level];
  if (draft.targetPhrases.some((phrase) => phrase.trim().split(/\s+/).length > limit)) {
    return 'phrase_too_long_for_level';
  }
  if (draft.maxTurns < 8 || draft.maxTurns > 12) return 'max_turns';
  if (draft.safetyNotes.length === 0) return 'no_safety_notes';
  const text = [draft.title, draft.setting, draft.goal, draft.openingLine, ...draft.targetPhrases]
    .join(' ')
    .toLowerCase();
  if (BANNED_TERMS.some((term) => text.includes(term))) return 'unsafe_topic';
  return null;
}

function slug(text: string): string {
  return words(text).slice(0, 6).join('_').replace(/'/g, '') || 'scenario';
}

/** Stable, namespaced id: en.scenario.<domain>.<level>.<title-slug>[_n]. */
export function scenarioId(
  targetLang: string,
  domainId: string,
  level: CefrLevel,
  title: string,
  taken: ReadonlySet<string>,
): string {
  const base = `${targetLang}.scenario.${domainId}.${level.toLowerCase()}.${slug(title)}`;
  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}_${suffix}`)) suffix += 1;
  return `${base}_${suffix}`;
}

export function toScenario(
  draft: ScenarioDraftInput,
  domain: ScenarioDomain,
  level: CefrLevel,
  targetLang: string,
  taken: ReadonlySet<string>,
): ConversationScenario {
  return {
    id: scenarioId(targetLang, domain.id, level, draft.title, taken),
    targetLang,
    level,
    title: draft.title.trim(),
    setting: draft.setting.trim(),
    goal: draft.goal.trim(),
    learnerRole: draft.learnerRole.trim(),
    tutorRole: draft.tutorRole.trim(),
    register: draft.register,
    topic: domain.topic,
    domain: domain.id,
    targetPhrases: draft.targetPhrases.map((phrase) => phrase.trim()),
    openingLine: draft.openingLine.trim(),
    maxTurns: draft.maxTurns,
    safetyNotes: draft.safetyNotes.map((note) => note.trim()),
  };
}

export function scenariosWithStatus(
  batches: readonly ScenarioBatch[],
  status: ScenarioReviewStatus,
): ConversationScenario[] {
  return batches.flatMap((batch) =>
    batch.items.filter((entry) => entry.status === status).map((entry) => entry.scenario),
  );
}

export function setScenarioReviewStatus(
  batch: ScenarioBatch,
  ids: ReadonlySet<string> | 'all',
  status: ScenarioReviewStatus,
): ScenarioBatch {
  return {
    ...batch,
    items: batch.items.map((entry) =>
      entry.status === 'pending' && (ids === 'all' || ids.has(entry.scenario.id))
        ? { ...entry, status }
        : entry,
    ),
  };
}

/** Deterministic every-nth sample for human spot-checks (10% by default). */
export function reviewSample<T>(items: readonly T[], share = 0.1): T[] {
  if (items.length === 0) return [];
  const step = Math.max(1, Math.round(1 / share));
  return items.filter((_, index) => index % step === 0);
}

export function renderGeneratedScenarios(scenarios: readonly ConversationScenario[]): string {
  const sorted = [...scenarios].sort((left, right) => left.id.localeCompare(right.id));
  return [
    '// Generated by `pnpm scenario:batch approve`; do not edit by hand.',
    '// Reviewed AI-generated roleplay scenarios (prompt scenario.generate).',
    "import type { ConversationScenario } from './scenarios.js';",
    '',
    `export const GENERATED_SCENARIOS: readonly ConversationScenario[] = ${JSON.stringify(sorted, null, 2)};`,
    '',
  ].join('\n');
}
