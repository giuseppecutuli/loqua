import { buildDailySession, type SessionCandidate, type SessionConceptEvidence } from '@loqua/core';
import { describe, expect, it } from 'vitest';

import { FOUNDATION_ITEMS } from '../src/bank/index.js';

// A B1 learner (theta 0) doing one 30-minute session (6 items) a day for 30 days, with one A2
// concept they keep getting wrong. Uses the real foundation bank.
const DAYS = 30;
const SIZE = 6;
const GAP_CONCEPT = 'en.gram.preposition.for_since';

const candidates: SessionCandidate[] = FOUNDATION_ITEMS.map((item) => ({
  itemId: item.id,
  skillId: `skill-en-${item.skill}`,
  skill: item.skill,
  conceptId: item.conceptId,
  difficultyB: item.difficultyB,
  sourceType: 'foundation',
}));
const difficultyById = new Map(FOUNDATION_ITEMS.map((item) => [item.id, item.difficultyB]));

function simulate() {
  const seen: string[] = [];
  const conceptMastery: Record<string, SessionConceptEvidence> = {
    [GAP_CONCEPT]: { mastery: 0.3, evidence: 4 },
  };
  const days: string[][] = [];
  for (let day = 0; day < DAYS; day += 1) {
    const now = new Date(Date.UTC(2026, 11, 1 + day, 9));
    const session = buildDailySession({
      candidates,
      knownConceptIds: [],
      now,
      size: SIZE,
      learner: {
        skillThetas: {},
        defaultTheta: 0,
        conceptMastery,
        seenItemIds: seen,
        rotationSeed: `user-1:${now.toISOString().slice(0, 10)}`,
      },
    });
    const ids = session.items.map((item) => item.itemId);
    days.push(ids);
    seen.push(...ids);
  }
  return days;
}

describe('30 days of daily sessions on the real bank', () => {
  const days = simulate();
  const all = days.flat();

  it('fills every session', () => {
    for (const ids of days) expect(ids).toHaveLength(SIZE);
  });

  it('never repeats an item as new within a month', () => {
    expect(new Set(all).size).toBe(all.length);
  });

  it('keeps new items around the learner level, with remediation as the only exception', () => {
    const offLevel = all.filter((id) => {
      const item = FOUNDATION_ITEMS.find((entry) => entry.id === id);
      if (!item || item.conceptId === GAP_CONCEPT) return false;
      const b = difficultyById.get(id) ?? 0;
      return b < -1.25 || b > 1.5;
    });
    expect(offLevel).toHaveLength(0);
  });

  it('remediates the weak A2 concept early', () => {
    const firstWeek = days.slice(0, 7).flat();
    expect(
      firstWeek.some(
        (id) => FOUNDATION_ITEMS.find((item) => item.id === id)?.conceptId === GAP_CONCEPT,
      ),
    ).toBe(true);
  });

  it('includes speaking or writing practice every day', () => {
    for (const ids of days) {
      expect(
        ids.some((id) => {
          const skill = FOUNDATION_ITEMS.find((item) => item.id === id)?.skill;
          return skill === 'speaking' || skill === 'writing';
        }),
      ).toBe(true);
    }
  });
});
