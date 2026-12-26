import type { SkillDomain } from './skills.js';

export const SESSION_DEFAULT_SIZE = 12;
const SESSION_MIN_SIZE = 3;
const SESSION_MAX_SIZE = 16;
/** Reading the question, answering and going through the feedback takes well over a minute. */
const SESSION_ITEMS_PER_MINUTE = 0.6;

/** Questions in a lesson for the minutes a day the learner chose. */
export function sessionSizeFor(dailyMinutes: number): number {
  const size = Math.round(dailyMinutes * SESSION_ITEMS_PER_MINUTE);
  return Math.min(SESSION_MAX_SIZE, Math.max(SESSION_MIN_SIZE, size));
}

export const SESSION_REVIEW_RATIO = 0.4;
export const SESSION_INPUT_RATIO = 0.3;
export const SESSION_PRODUCTION_RATIO = 0.3;
export const SESSION_MAX_ITEMS_PER_CONCEPT = 2;

export const PRODUCTION_SKILLS: readonly SkillDomain[] = ['speaking', 'writing'];

export const SESSION_BLOCK_KINDS = ['review', 'input', 'production'] as const;

export type SessionBlockKind = (typeof SESSION_BLOCK_KINDS)[number];

export const SESSION_RATIONALE_CODES = [
  'due_review',
  'weak_skill',
  'new_concept',
  'production_practice',
  'fallback_foundation',
  'error_drill',
  'topic_practice',
  'exam',
  'level_check',
] as const;

export type SessionRationaleCode = (typeof SESSION_RATIONALE_CODES)[number];

export interface SessionCandidate {
  readonly itemId: string;
  readonly skillId: string;
  readonly skill: SkillDomain;
  readonly conceptId: string;
  readonly difficultyB: number;
  readonly sourceType: 'review' | 'foundation';
  readonly dueAt?: string;
}

export interface SessionConceptEvidence {
  readonly mastery: number;
  readonly evidence: number;
}

export interface SessionLearnerModel {
  // Ability per skill id on the item difficulty scale (A2 ~ -1, B1 ~ 0, B2 ~ 1).
  readonly skillThetas: Readonly<Record<string, number>>;
  readonly defaultTheta: number;
  readonly conceptMastery: Readonly<Record<string, SessionConceptEvidence>>;
  // Items already attempted: they return through spaced review, not as new items.
  readonly seenItemIds: readonly string[];
  // Changes daily (e.g. user id + date) so equally suitable items rotate.
  readonly rotationSeed: string;
}

/** What the plan announces for today. */
export interface SessionFocus {
  readonly skill: SkillDomain;
  readonly conceptIds: readonly string[];
}

/** New questions on today's skill fill up to this share; the rest keeps the lesson varied. */
export const SESSION_FOCUS_RATIO = 0.5;
/** Questions that check an uncertain level: at most two, and never most of a short lesson. */
export const SESSION_MAX_CHECKS = 2;
const SESSION_QUESTIONS_PER_CHECK = 4;

export interface DailySessionInput {
  readonly candidates: readonly SessionCandidate[];
  readonly knownConceptIds: readonly string[];
  readonly now: Date;
  readonly size?: number;
  readonly weakSkillIds?: readonly string[];
  readonly learner?: SessionLearnerModel;
  readonly focus?: SessionFocus;
  /** Skills whose level is uncertain, the most uncertain first: one question each. */
  readonly checkSkillIds?: readonly string[];
  /** Concepts with missing prerequisites: only to fill a lesson that would stay short. */
  readonly lockedConceptIds?: readonly string[];
  /** Too many reviews are waiting: they fill the lesson, new questions only take what is left. */
  readonly reviewsFirst?: boolean;
}

// New items aim slightly above the learner (i+1); concepts studied but still below this mastery
// are remediated even when easier than the learner's level.
export const SESSION_TARGET_STRETCH = 0.3;
export const SESSION_GAP_MASTERY = 0.5;
const SESSION_TOO_EASY = -1.25;
const SESSION_TOO_HARD = 1.5;
const FIT_BUCKET = 0.5;

export interface SessionItem {
  readonly itemId: string;
  readonly skillId: string;
  readonly skill: SkillDomain;
  readonly conceptId: string;
  readonly difficultyB: number;
  readonly sourceType: 'review' | 'foundation';
  readonly block: SessionBlockKind;
  readonly rationale: SessionRationaleCode;
}

export interface SessionBlock {
  readonly kind: SessionBlockKind;
  readonly items: readonly SessionItem[];
  readonly count: number;
}

export interface SessionCounts {
  readonly review: number;
  readonly input: number;
  readonly production: number;
  readonly total: number;
  readonly fallback: number;
  readonly requested: Readonly<Record<SessionBlockKind, number>>;
}

export interface DailySession {
  readonly size: number;
  readonly blocks: readonly SessionBlock[];
  readonly items: readonly SessionItem[];
  readonly counts: SessionCounts;
  readonly rationaleCodes: readonly SessionRationaleCode[];
}

interface BucketedCandidate extends SessionCandidate {
  readonly block: SessionBlockKind;
  // 0 remediation, 1 in level window, 2 only as fallback (seen, too easy or too hard).
  readonly tier: number;
  readonly fit: number;
  readonly rotation: number;
  readonly remediation: boolean;
}

function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function adaptiveFields(
  candidate: SessionCandidate,
  learner: SessionLearnerModel | undefined,
  seen: ReadonlySet<string>,
): Pick<BucketedCandidate, 'tier' | 'fit' | 'rotation' | 'remediation'> {
  if (!learner || candidate.sourceType === 'review') {
    return { tier: 1, fit: 0, rotation: 0, remediation: false };
  }
  const theta = learner.skillThetas[candidate.skillId] ?? learner.defaultTheta;
  const gap = candidate.difficultyB - theta;
  const concept = learner.conceptMastery[candidate.conceptId];
  const remediation =
    concept !== undefined && concept.evidence > 0 && concept.mastery < SESSION_GAP_MASTERY;
  const rotation = hashString(`${learner.rotationSeed}|${candidate.itemId}`);
  const offLevel = gap < SESSION_TOO_EASY || gap > SESSION_TOO_HARD;
  const tier = seen.has(candidate.itemId) ? 2 : remediation ? 0 : offLevel ? 2 : 1;
  const target = remediation ? -SESSION_TARGET_STRETCH : SESSION_TARGET_STRETCH;
  const fit = Math.round(Math.abs(gap - target) / FIT_BUCKET);
  return { tier, fit, rotation, remediation: remediation && !seen.has(candidate.itemId) };
}

function allocateQuotas(size: number): Record<SessionBlockKind, number> {
  const ratios: ReadonlyArray<readonly [SessionBlockKind, number]> = [
    ['review', SESSION_REVIEW_RATIO],
    ['input', SESSION_INPUT_RATIO],
    ['production', SESSION_PRODUCTION_RATIO],
  ];
  const quotas: Record<SessionBlockKind, number> = { review: 0, input: 0, production: 0 };
  let assigned = 0;
  const remainders = ratios.map(([kind, ratio], index) => {
    const exact = size * ratio;
    const base = Math.floor(exact);
    quotas[kind] = base;
    assigned += base;
    return { kind, remainder: exact - base, index };
  });
  remainders.sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  let left = size - assigned;
  for (const entry of remainders) {
    if (left <= 0) break;
    quotas[entry.kind] += 1;
    left -= 1;
  }
  return quotas;
}

function isDue(candidate: SessionCandidate, nowMs: number): boolean {
  if (candidate.sourceType !== 'review') return true;
  if (candidate.dueAt === undefined) return true;
  const dueAt = Date.parse(candidate.dueAt);
  return Number.isFinite(dueAt) && dueAt <= nowMs;
}

function naturalBlock(candidate: SessionCandidate): SessionBlockKind {
  if (candidate.sourceType === 'review') return 'review';
  return PRODUCTION_SKILLS.includes(candidate.skill) ? 'production' : 'input';
}

function compareCandidates(first: SessionCandidate, second: SessionCandidate): number {
  if (first.itemId !== second.itemId) return first.itemId.localeCompare(second.itemId);
  if (first.sourceType !== second.sourceType) {
    return first.sourceType === 'review' ? -1 : 1;
  }
  if (first.skillId !== second.skillId) return first.skillId.localeCompare(second.skillId);
  if (first.conceptId !== second.conceptId) return first.conceptId.localeCompare(second.conceptId);
  return first.difficultyB - second.difficultyB;
}

function dedupeCandidates(candidates: readonly SessionCandidate[]): readonly SessionCandidate[] {
  const byItemId = new Map<string, SessionCandidate>();
  for (const candidate of candidates) {
    const existing = byItemId.get(candidate.itemId);
    if (!existing || compareCandidates(candidate, existing) < 0) {
      byItemId.set(candidate.itemId, candidate);
    }
  }
  return [...byItemId.values()].sort(compareCandidates);
}

function dueAtMs(candidate: SessionCandidate): number {
  if (candidate.dueAt === undefined) return Number.NEGATIVE_INFINITY;
  const parsed = Date.parse(candidate.dueAt);
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

function orderBucket(
  candidates: readonly BucketedCandidate[],
  adaptive: boolean,
): readonly BucketedCandidate[] {
  return candidates.slice().sort((first, second) => {
    if (first.block === 'review' && second.block === 'review') {
      const dueDiff = dueAtMs(first) - dueAtMs(second);
      if (dueDiff !== 0) return dueDiff;
    }
    if (adaptive) {
      if (first.tier !== second.tier) return first.tier - second.tier;
      if (first.fit !== second.fit) return first.fit - second.fit;
      if (first.rotation !== second.rotation) return first.rotation - second.rotation;
    } else if (first.difficultyB !== second.difficultyB) {
      return first.difficultyB - second.difficultyB;
    }
    return first.itemId.localeCompare(second.itemId);
  });
}

function rationaleFor(
  candidate: BucketedCandidate,
  weakSkillIds: ReadonlySet<string>,
  fallback: boolean,
): SessionRationaleCode {
  if (weakSkillIds.has(candidate.skillId) || candidate.remediation) return 'weak_skill';
  if (candidate.block === 'review') return 'due_review';
  if (candidate.block === 'production') return 'production_practice';
  return fallback ? 'fallback_foundation' : 'new_concept';
}

export function buildDailySession(input: DailySessionInput): DailySession {
  const size = input.size ?? SESSION_DEFAULT_SIZE;
  if (!Number.isInteger(size) || size < 0) {
    throw new RangeError('session size must be a non-negative integer');
  }

  const nowMs = input.now.getTime();
  const knownConcepts = new Set(input.knownConceptIds);
  const lockedConcepts = new Set(input.lockedConceptIds ?? []);
  const weakSkillIds = new Set(input.weakSkillIds ?? []);
  const quotas: Record<SessionBlockKind, number> = input.reviewsFirst
    ? { review: size, input: 0, production: 0 }
    : allocateQuotas(size);
  const seen = new Set(input.learner?.seenItemIds ?? []);
  const adaptive = input.learner !== undefined;
  const buckets: Record<SessionBlockKind, BucketedCandidate[]> = {
    review: [],
    input: [],
    production: [],
  };

  for (const candidate of dedupeCandidates(input.candidates)) {
    // Known concepts bring no new questions, but what was learnt must still come back in time.
    if (candidate.sourceType !== 'review' && knownConcepts.has(candidate.conceptId)) continue;
    if (!isDue(candidate, nowMs)) continue;
    const block = naturalBlock(candidate);
    const fields = adaptiveFields(candidate, input.learner, seen);
    const locked = candidate.sourceType !== 'review' && lockedConcepts.has(candidate.conceptId);
    buckets[block].push({ ...candidate, block, ...fields, tier: locked ? 2 : fields.tier });
  }

  const ordered: Record<SessionBlockKind, readonly BucketedCandidate[]> = {
    review: orderBucket(buckets.review, adaptive),
    input: orderBucket(buckets.input, adaptive),
    production: orderBucket(buckets.production, adaptive),
  };

  const selected: SessionItem[] = [];
  const usedItemIds = new Set<string>();
  const conceptCounts = new Map<string, number>();
  let fallbackCount = 0;

  const canSelect = (candidate: BucketedCandidate): boolean => {
    if (usedItemIds.has(candidate.itemId)) return false;
    return (conceptCounts.get(candidate.conceptId) ?? 0) < SESSION_MAX_ITEMS_PER_CONCEPT;
  };

  const select = (
    candidate: BucketedCandidate,
    fallback: boolean,
    rationale = rationaleFor(candidate, weakSkillIds, fallback),
  ): void => {
    usedItemIds.add(candidate.itemId);
    conceptCounts.set(candidate.conceptId, (conceptCounts.get(candidate.conceptId) ?? 0) + 1);
    if (fallback) fallbackCount += 1;
    selected.push({
      itemId: candidate.itemId,
      skillId: candidate.skillId,
      skill: candidate.skill,
      conceptId: candidate.conceptId,
      difficultyB: candidate.difficultyB,
      sourceType: candidate.sourceType,
      block: candidate.block,
      rationale,
    });
  };

  if (!input.reviewsFirst) {
    const checks = Math.min(SESSION_MAX_CHECKS, Math.floor(size / SESSION_QUESTIONS_PER_CHECK));
    for (const skillId of (input.checkSkillIds ?? []).slice(0, checks)) {
      const check = [...ordered.input, ...ordered.production].find(
        (candidate) =>
          candidate.skillId === skillId &&
          candidate.tier === 1 &&
          selected.length < size &&
          canSelect(candidate),
      );
      if (check) select(check, false, 'level_check');
    }
  }

  const { focus } = input;
  if (focus && !input.reviewsFirst) {
    const matching = [...ordered.input, ...ordered.production].filter(
      (candidate) => candidate.skill === focus.skill && candidate.tier <= 1,
    );
    const planned = new Set(focus.conceptIds);
    const inPlan = matching.filter((candidate) => planned.has(candidate.conceptId));
    const others = matching.filter((candidate) => !planned.has(candidate.conceptId));
    const limit = Math.ceil(size * SESSION_FOCUS_RATIO);
    for (const candidate of [...inPlan, ...others]) {
      if (selected.length >= limit) break;
      if (canSelect(candidate)) select(candidate, false);
    }
  }
  const focusCount = selected.length;
  const reviewCount = Math.min(quotas.review, ordered.review.length);

  for (const kind of SESSION_BLOCK_KINDS) {
    // Reviews always keep their places; the focus takes those of the new questions.
    const quota =
      kind === 'review' ? quotas.review : Math.min(quotas[kind], size - focusCount - reviewCount);
    let taken = selected.filter((item) => item.block === kind).length;
    for (const candidate of ordered[kind]) {
      if (taken >= quota || selected.length >= size) break;
      if (candidate.tier > 1) continue;
      if (!canSelect(candidate)) continue;
      select(candidate, false);
      taken += 1;
    }
  }

  if (selected.length < size) {
    for (const kind of SESSION_BLOCK_KINDS) {
      for (const candidate of ordered[kind]) {
        if (selected.length >= size) break;
        if (!canSelect(candidate)) continue;
        select(candidate, true);
      }
    }
  }

  // Reviews open the lesson, also when the focus was chosen first.
  selected.sort(
    (first, second) => Number(second.block === 'review') - Number(first.block === 'review'),
  );

  const blocks: SessionBlock[] = SESSION_BLOCK_KINDS.map((kind) => {
    const items = selected.filter((item) => item.block === kind);
    return { kind, items, count: items.length };
  });
  const rationales = new Set(selected.map((item) => item.rationale));
  const rationaleCodes = SESSION_RATIONALE_CODES.filter((code) => rationales.has(code));

  return {
    size,
    blocks,
    items: selected,
    counts: {
      review: blocks[0]?.count ?? 0,
      input: blocks[1]?.count ?? 0,
      production: blocks[2]?.count ?? 0,
      total: selected.length,
      fallback: fallbackCount,
      requested: quotas,
    },
    rationaleCodes,
  };
}
