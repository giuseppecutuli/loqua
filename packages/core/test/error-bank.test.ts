import { describe, expect, it } from 'vitest';

import {
  ERROR_DRILL_THRESHOLD,
  ERROR_WINDOW_DAYS,
  buildErrorPractice,
  selectDrillItem,
  shouldTriggerErrorDrill,
} from '../src/error-bank.js';

describe('error practice', () => {
  const item = (id: string, conceptId: string, difficultyB = 0) => ({
    id,
    skillId: 'skill',
    conceptId,
    difficultyB,
  });

  it('alternates the most frequent topics, new and level-fit questions first', () => {
    const practice = buildErrorPractice({
      errors: [
        { ruleId: null, errorType: 'articles' },
        { ruleId: 'tense', errorType: 'grammar' },
        { ruleId: 'tense', errorType: 'grammar' },
        { ruleId: 'without-questions', errorType: 'x' },
      ],
      candidates: [
        item('t-seen', 'tense'),
        item('t-hard', 'tense', 2),
        item('t-fit', 'tense', 0.1),
        item('a-1', 'articles'),
        item('other', 'plurals'),
      ],
      seenItemIds: new Set(['t-seen']),
      skillThetas: { skill: 0 },
    });
    expect(practice.map((entry) => entry.id)).toEqual(['t-fit', 'a-1', 't-hard', 't-seen']);
  });

  it('is empty without errors', () => {
    expect(
      buildErrorPractice({
        errors: [],
        candidates: [item('a', 'b')],
        seenItemIds: new Set(),
        skillThetas: {},
      }),
    ).toEqual([]);
  });
});

describe('error drills', () => {
  it('triggers on the third occurrence in the window', () => {
    expect(ERROR_WINDOW_DAYS).toBe(14);
    expect(shouldTriggerErrorDrill(0)).toBe(false);
    expect(shouldTriggerErrorDrill(1)).toBe(false);
    expect(shouldTriggerErrorDrill(ERROR_DRILL_THRESHOLD - 1)).toBe(true);
    expect(shouldTriggerErrorDrill(5)).toBe(true);
  });

  it('picks a deterministic same-skill item that is not already used', () => {
    const candidates = [
      { itemId: 'b', skill: 'grammar' as const, conceptId: 'c1' },
      { itemId: 'a', skill: 'grammar' as const, conceptId: 'c1' },
      { itemId: 'c', skill: 'vocabulary' as const, conceptId: 'c2' },
    ];
    expect(selectDrillItem(candidates, new Set(), 'z', 'grammar', 'c1')?.itemId).toBe('a');
    expect(selectDrillItem(candidates, new Set(['a']), 'z', 'grammar', 'c1')?.itemId).toBe('b');
    expect(selectDrillItem(candidates, new Set(['a', 'b']), 'z', 'grammar', 'c1')).toBeNull();
  });

  it('never selects the attempted item or another skill', () => {
    const candidates = [
      { itemId: 'a', skill: 'grammar' as const, conceptId: 'c1' },
      { itemId: 'b', skill: 'vocabulary' as const, conceptId: 'c2' },
    ];
    expect(selectDrillItem(candidates, new Set(), 'a', 'grammar', 'c1')).toBeNull();
    expect(selectDrillItem(candidates, new Set(), 'z', 'reading', 'c1')).toBeNull();
  });
});
