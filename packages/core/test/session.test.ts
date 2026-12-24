import { describe, expect, it } from 'vitest';

import {
  SESSION_DEFAULT_SIZE,
  buildDailySession,
  sessionSizeFor,
  type SessionCandidate,
} from '../src/session.js';

import type { SkillDomain } from '../src/skills.js';

const now = new Date('2026-11-02T10:00:00.000Z');

function makeCandidate(index: number, overrides: Partial<SessionCandidate> = {}): SessionCandidate {
  const skill: SkillDomain = overrides.skill ?? 'grammar';
  return {
    itemId: `item-${String(index).padStart(3, '0')}`,
    skillId: `skill-${skill}`,
    skill,
    conceptId: `concept-${index}`,
    difficultyB: 0,
    sourceType: 'foundation',
    ...overrides,
  };
}

function reviewCandidates(count: number): SessionCandidate[] {
  return Array.from({ length: count }, (_, index) =>
    makeCandidate(index, {
      sourceType: 'review',
      dueAt: new Date(now.getTime() - (index + 1) * 60_000).toISOString(),
    }),
  );
}

function inputCandidates(count: number): SessionCandidate[] {
  return Array.from({ length: count }, (_, index) =>
    makeCandidate(100 + index, { skill: index % 2 === 0 ? 'grammar' : 'vocabulary' }),
  );
}

function productionCandidates(count: number): SessionCandidate[] {
  return Array.from({ length: count }, (_, index) =>
    makeCandidate(200 + index, { skill: index % 2 === 0 ? 'writing' : 'speaking' }),
  );
}

describe('daily session selection', () => {
  it('fills the 40/30/30 blueprint when every bucket has candidates', () => {
    const session = buildDailySession({
      candidates: [...reviewCandidates(6), ...inputCandidates(6), ...productionCandidates(5)],
      knownConceptIds: [],
      now,
    });

    expect(session.size).toBe(SESSION_DEFAULT_SIZE);
    expect(session.counts.review).toBe(5);
    expect(session.counts.input).toBe(4);
    expect(session.counts.production).toBe(3);
    expect(session.counts.total).toBe(12);
    expect(session.counts.fallback).toBe(0);
    expect(session.counts.requested).toEqual({ review: 5, input: 4, production: 3 });
    expect(session.rationaleCodes).toEqual(
      expect.arrayContaining(['due_review', 'new_concept', 'production_practice']),
    );
    expect(session.items).toHaveLength(12);
  });

  it('is deterministic regardless of candidate input order', () => {
    const candidates = [...reviewCandidates(6), ...inputCandidates(6), ...productionCandidates(5)];
    const forward = buildDailySession({ candidates, knownConceptIds: [], now });
    const reversed = buildDailySession({
      candidates: candidates.slice().reverse(),
      knownConceptIds: [],
      now,
    });

    expect(reversed.items.map((item) => item.itemId)).toEqual(
      forward.items.map((item) => item.itemId),
    );
    expect(reversed.blocks.map((block) => block.count)).toEqual(
      forward.blocks.map((block) => block.count),
    );
  });

  it('never brings new questions on known concepts and never duplicates item IDs', () => {
    const candidates = reviewCandidates(8).concat(inputCandidates(8));
    const knownConceptIds = candidates.slice(0, 4).map((candidate) => candidate.conceptId);
    const session = buildDailySession({ candidates, knownConceptIds, now });

    for (const item of session.items) {
      if (item.sourceType !== 'review') expect(knownConceptIds).not.toContain(item.conceptId);
    }
    const itemIds = session.items.map((item) => item.itemId);
    expect(new Set(itemIds).size).toBe(itemIds.length);
  });

  it('caps each concept at two items', () => {
    const repeated = Array.from({ length: 10 }, (_, index) =>
      makeCandidate(300 + index, { conceptId: 'concept-repeated', difficultyB: index / 10 }),
    );
    const session = buildDailySession({ candidates: repeated, knownConceptIds: [], now });

    expect(session.counts.total).toBe(2);
    expect(session.items).toHaveLength(2);
    expect(new Set(session.items.map((item) => item.itemId)).size).toBe(2);
  });

  it('keeps 20 simulated sessions internally consistent', () => {
    for (let run = 0; run < 20; run += 1) {
      const candidates = [
        ...reviewCandidates(3 + (run % 6)),
        ...inputCandidates(4 + (run % 5)),
        ...productionCandidates(2 + (run % 4)),
      ];
      const known = candidates
        .filter((_, index) => index % 7 === 0)
        .map((candidate) => candidate.conceptId);
      const session = buildDailySession({
        candidates,
        knownConceptIds: known,
        weakSkillIds: run % 2 === 0 ? ['skill-grammar'] : [],
        now,
        size: 6 + (run % 11),
      });
      const ids = session.items.map((item) => item.itemId);
      expect(new Set(ids).size).toBe(ids.length);
      expect(new Set(session.items.map((item) => item.conceptId)).size).toBeLessThanOrEqual(
        session.counts.total,
      );
      expect(session.items.length).toBeLessThanOrEqual(session.size);
      expect(session.blocks.reduce((sum, block) => sum + block.count, 0)).toBe(
        session.items.length,
      );
      for (const item of session.items) {
        if (item.sourceType !== 'review') expect(known).not.toContain(item.conceptId);
        expect(candidates.some((candidate) => candidate.itemId === item.itemId)).toBe(true);
      }
    }
  });

  it('falls back deterministically when a bucket is empty', () => {
    const session = buildDailySession({
      candidates: [...inputCandidates(15), ...productionCandidates(6)],
      knownConceptIds: [],
      now,
    });

    expect(session.counts.review).toBe(0);
    expect(session.counts.total).toBe(12);
    expect(session.counts.fallback).toBeGreaterThan(0);
    expect(session.rationaleCodes).toContain('fallback_foundation');
  });

  it('marks weak-skill items with the weak_skill rationale', () => {
    const session = buildDailySession({
      candidates: [...reviewCandidates(6), ...inputCandidates(6), ...productionCandidates(5)],
      knownConceptIds: [],
      now,
      weakSkillIds: ['skill-grammar'],
    });

    const grammarItems = session.items.filter((item) => item.skillId === 'skill-grammar');
    expect(grammarItems.length).toBeGreaterThan(0);
    expect(grammarItems.every((item) => item.rationale === 'weak_skill')).toBe(true);
  });

  it('skips review candidates that are not due yet', () => {
    const notDue = makeCandidate(400, {
      sourceType: 'review',
      dueAt: new Date(now.getTime() + 60_000).toISOString(),
    });
    const session = buildDailySession({
      candidates: [notDue, ...inputCandidates(3)],
      knownConceptIds: [],
      now,
    });

    expect(session.items.some((item) => item.itemId === notDue.itemId)).toBe(false);
  });

  it('keeps due reviews of known concepts, but no new questions on them', () => {
    const review = makeCandidate(1, {
      sourceType: 'review',
      dueAt: new Date(now.getTime() - 60_000).toISOString(),
      conceptId: 'known',
    });
    const fresh = makeCandidate(2, { conceptId: 'known' });
    const session = buildDailySession({
      candidates: [review, fresh, ...inputCandidates(3)],
      knownConceptIds: ['known'],
      now,
    });
    const ids = session.items.map((item) => item.itemId);
    expect(ids).toContain(review.itemId);
    expect(ids).not.toContain(fresh.itemId);
  });

  it('fills the lesson with reviews when too many are waiting, then with new questions', () => {
    const many = buildDailySession({
      candidates: [...reviewCandidates(20), ...inputCandidates(6)],
      knownConceptIds: [],
      now,
      reviewsFirst: true,
    });
    expect(many.counts.review).toBe(SESSION_DEFAULT_SIZE);

    const sameTopic = reviewCandidates(20).map((card) => ({ ...card, conceptId: 'one' }));
    const mixed = buildDailySession({
      candidates: [...sameTopic, ...inputCandidates(12)],
      knownConceptIds: ['one'],
      now,
      reviewsFirst: true,
    });
    expect(mixed.counts.review).toBeGreaterThan(0);
    expect(mixed.items).toHaveLength(SESSION_DEFAULT_SIZE);
  });

  it('returns an empty session for size zero', () => {
    const session = buildDailySession({
      candidates: inputCandidates(3),
      knownConceptIds: [],
      now,
      size: 0,
    });

    expect(session.counts.total).toBe(0);
    expect(session.items).toEqual([]);
  });
});

describe('adaptive selection with a learner model', () => {
  const learner = (
    overrides: Partial<NonNullable<Parameters<typeof buildDailySession>[0]['learner']>> = {},
  ) => ({
    skillThetas: { 'skill-grammar': 0, 'skill-vocabulary': 0 },
    defaultTheta: 0,
    conceptMastery: {},
    seenItemIds: [],
    rotationSeed: 'user-1:2026-11-02',
    ...overrides,
  });
  const levels = [-2, -1, 0, 0.4, 1, 2];
  const ladder = (prefix: number) =>
    levels.flatMap((difficultyB, level) =>
      Array.from({ length: 4 }, (_, copy) =>
        makeCandidate(prefix + level * 10 + copy, { difficultyB }),
      ),
    );

  it('picks new items around the learner level, not the easiest ones', () => {
    const session = buildDailySession({
      candidates: ladder(300),
      knownConceptIds: [],
      now,
      size: 6,
      learner: learner(),
    });
    expect(session.items).toHaveLength(6);
    for (const item of session.items) {
      expect(item.difficultyB).toBeGreaterThanOrEqual(-1);
      expect(item.difficultyB).toBeLessThanOrEqual(1);
    }
  });

  it('brings back an easier concept the learner keeps getting wrong', () => {
    const gap = makeCandidate(900, { difficultyB: -1, conceptId: 'concept-gap' });
    const session = buildDailySession({
      candidates: [...ladder(300), gap],
      knownConceptIds: [],
      now,
      size: 6,
      learner: learner({ conceptMastery: { 'concept-gap': { mastery: 0.3, evidence: 3 } } }),
    });
    const picked = session.items.find((item) => item.itemId === gap.itemId);
    expect(picked?.rationale).toBe('weak_skill');
  });

  it('does not repeat items already seen while unseen ones fit', () => {
    const candidates = ladder(300);
    const first = buildDailySession({
      candidates,
      knownConceptIds: [],
      now,
      size: 6,
      learner: learner(),
    });
    const second = buildDailySession({
      candidates,
      knownConceptIds: [],
      now,
      size: 6,
      learner: learner({ seenItemIds: first.items.map((item) => item.itemId) }),
    });
    const repeated = second.items.filter((item) =>
      first.items.some((entry) => entry.itemId === item.itemId),
    );
    expect(repeated).toHaveLength(0);
  });

  it('rotates equally suitable items from day to day, deterministically', () => {
    const candidates = Array.from({ length: 40 }, (_, index) => makeCandidate(400 + index));
    const pick = (seed: string) =>
      buildDailySession({
        candidates,
        knownConceptIds: [],
        now,
        size: 6,
        learner: learner({ rotationSeed: seed }),
      }).items.map((item) => item.itemId);
    expect(pick('user-1:2026-11-02')).toEqual(pick('user-1:2026-11-02'));
    expect(pick('user-1:2026-11-02')).not.toEqual(pick('user-1:2026-11-03'));
  });

  it('falls back to seen or off-level items rather than an empty session', () => {
    const candidates = [
      makeCandidate(500, { difficultyB: -2 }),
      makeCandidate(501, { difficultyB: 0 }),
    ];
    const session = buildDailySession({
      candidates,
      knownConceptIds: [],
      now,
      size: 2,
      learner: learner({ seenItemIds: ['item-501'] }),
    });
    expect(session.items.map((item) => item.itemId).sort()).toEqual(['item-500', 'item-501']);
    expect(session.counts.fallback).toBe(2);
  });

  it('follows the focus of the day for half of the lesson and stays varied', () => {
    const skills = ['grammar', 'vocabulary', 'reading', 'writing'] as const;
    const candidates = Array.from({ length: 80 }, (_, index) =>
      makeCandidate(700 + index, { skill: skills[index % 4] ?? 'grammar' }),
    );
    const planned = candidates.find((candidate) => candidate.skill === 'reading');
    const session = buildDailySession({
      candidates,
      knownConceptIds: [],
      now,
      size: 12,
      learner: learner(),
      focus: { skill: 'reading', conceptIds: planned ? [planned.conceptId] : [] },
    });
    expect(session.items).toHaveLength(12);
    const reading = session.items.filter((item) => item.skill === 'reading');
    expect(reading.length).toBeGreaterThanOrEqual(6);
    expect(reading.length).toBeLessThan(12);
    expect(session.items.some((item) => item.block === 'production')).toBe(true);
    expect(session.items.map((item) => item.conceptId)).toContain(planned?.conceptId);
  });

  it('keeps the places of due reviews, at the start, when there is a focus', () => {
    const reviews = Array.from({ length: 10 }, (_, index) =>
      makeCandidate(800 + index, {
        sourceType: 'review',
        dueAt: '2026-01-01T00:00:00.000Z',
        skill: 'vocabulary',
      }),
    );
    const fresh = Array.from({ length: 30 }, (_, index) =>
      makeCandidate(850 + index, { skill: 'grammar' }),
    );
    const session = buildDailySession({
      candidates: [...reviews, ...fresh],
      knownConceptIds: [],
      now,
      size: 12,
      learner: learner(),
      focus: { skill: 'grammar', conceptIds: [] },
    });
    expect(session.counts.review).toBeGreaterThanOrEqual(session.counts.requested.review);
    expect(session.items[0]?.block).toBe('review');
    expect(session.items).toHaveLength(12);
  });

  it('sizes the lesson on the minutes chosen', () => {
    expect([5, 10, 20, 60].map(sessionSizeFor)).toEqual([3, 6, 12, 16]);
  });

  it('uses the skill theta of each item', () => {
    const easySkill = makeCandidate(600, { difficultyB: -1, skill: 'vocabulary' });
    const hardSkill = makeCandidate(601, { difficultyB: -1, skill: 'grammar' });
    const session = buildDailySession({
      candidates: [easySkill, hardSkill],
      knownConceptIds: [],
      now,
      size: 1,
      learner: learner({ skillThetas: { 'skill-grammar': 1.2, 'skill-vocabulary': -1 } }),
    });
    expect(session.items[0]?.itemId).toBe(easySkill.itemId);
  });
});

describe('level checks and prerequisites', () => {
  const learner = {
    skillThetas: {},
    defaultTheta: 0,
    conceptMastery: {},
    seenItemIds: [],
    rotationSeed: 'seed',
  };
  const question = (index: number, skill: 'grammar' | 'listening', conceptId = `c-${index}`) => ({
    itemId: `item-${index}`,
    skillId: `skill-${skill}`,
    skill,
    conceptId,
    difficultyB: 0,
    sourceType: 'foundation' as const,
  });
  const base = { knownConceptIds: [], now: new Date('2026-11-01T10:00:00.000Z'), learner };

  it('gives one question to a skill whose level is uncertain', () => {
    const session = buildDailySession({
      ...base,
      candidates: [
        ...Array.from({ length: 10 }, (_, index) => question(index, 'grammar')),
        question(20, 'listening'),
        question(21, 'listening'),
      ],
      size: 6,
      focus: { skill: 'grammar', conceptIds: [] },
      checkSkillIds: ['skill-listening'],
    });
    const checks = session.items.filter((item) => item.rationale === 'level_check');
    expect(checks.map((item) => item.skill)).toEqual(['listening']);
    expect(session.items).toHaveLength(6);
  });

  it('leaves concepts without their prerequisites for last', () => {
    const candidates = [question(1, 'grammar', 'locked'), question(2, 'grammar', 'open')];
    const lesson = (size: number) =>
      buildDailySession({ ...base, candidates, size, lockedConceptIds: ['locked'] }).items.map(
        (item) => item.conceptId,
      );
    expect(lesson(1)).toEqual(['open']);
    expect(lesson(2)).toEqual(['open', 'locked']);
  });
});
