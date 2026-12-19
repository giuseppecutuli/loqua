import { describe, expect, it } from 'vitest';

import {
  PRODUCTION_PASS_SCORE,
  checkProductionLength,
  countWords,
  isProductionMode,
  scoreProduction,
} from '../src/index.js';

describe('production answer modes', () => {
  it('recognises write and speak as AI-scored modes', () => {
    expect(isProductionMode('write')).toBe(true);
    expect(isProductionMode('speak')).toBe(true);
    expect(isProductionMode('text')).toBe(false);
    expect(isProductionMode('mcq')).toBe(false);
    expect(isProductionMode(undefined)).toBe(false);
  });
});

describe('checkProductionLength', () => {
  it('counts words ignoring extra whitespace', () => {
    expect(countWords('  I   live in  Rome. ')).toBe(4);
    expect(countWords('')).toBe(0);
  });

  it('rejects answers that are too short for the level', () => {
    expect(checkProductionLength('Yes.', 'B1')).toEqual({
      ok: false,
      reason: 'too_short',
      min: 5,
      max: 90,
    });
  });

  it('accepts a short answer at A1 and rejects an essay', () => {
    expect(checkProductionLength('My name is Anna.', 'A1')).toEqual({ ok: true, min: 3, max: 40 });
    const essay = Array.from({ length: 41 }, () => 'word').join(' ');
    expect(checkProductionLength(essay, 'A1')).toMatchObject({ ok: false, reason: 'too_long' });
  });

  it('allows longer answers as the level rises', () => {
    const text = Array.from({ length: 100 }, () => 'word').join(' ');
    expect(checkProductionLength(text, 'B1').ok).toBe(false);
    expect(checkProductionLength(text, 'B2').ok).toBe(true);
  });
});

describe('scoreProduction', () => {
  it('gives full marks to an on-task answer with no errors', () => {
    expect(scoreProduction({ taskAchieved: true, corrections: [] })).toEqual({
      score: 1,
      correct: true,
    });
  });

  it('still passes with one minor and one medium slip', () => {
    const result = scoreProduction({
      taskAchieved: true,
      corrections: [{ severity: 'low' }, { severity: 'medium' }],
    });
    expect(result.score).toBe(0.8);
    expect(result.correct).toBe(true);
  });

  it('fails an on-task answer with a serious error', () => {
    const result = scoreProduction({
      taskAchieved: true,
      corrections: [{ severity: 'high' }, { severity: 'low' }],
    });
    expect(result.score).toBe(0.65);
    expect(result.score).toBeLessThan(PRODUCTION_PASS_SCORE);
    expect(result.correct).toBe(false);
  });

  it('never passes an off-task answer, even when it is error-free', () => {
    expect(scoreProduction({ taskAchieved: false, corrections: [] })).toEqual({
      score: 0.4,
      correct: false,
    });
  });

  it('does not go below zero', () => {
    const many = Array.from({ length: 8 }, () => ({ severity: 'high' as const }));
    expect(scoreProduction({ taskAchieved: true, corrections: many }).score).toBe(0);
  });
});
