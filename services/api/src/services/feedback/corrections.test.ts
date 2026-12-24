import { describe, expect, it } from 'vitest';

import { acceptCorrections, textRules, type Correction } from './corrections.js';

const correction = (overrides: Partial<Correction>): Correction => ({
  span: 'depend of',
  corrected: 'depend on',
  errorType: 'preposition',
  ruleId: 'en.gram.preposition.depend_on',
  severity: 'medium',
  confidence: 0.9,
  explanation: 'Depend goes with on.',
  ...overrides,
});
const text = 'I depend of my manager on monday.';
const allowed = new Set(textRules('en').map((rule) => rule.id));

describe('acceptCorrections', () => {
  it('keeps a correction with its rewrite', () => {
    expect(acceptCorrections(text, [correction({})], allowed)).toEqual([correction({})]);
  });

  it('drops invented words, unknown rules and rewrites that change nothing', () => {
    const wrong = [
      correction({ span: 'depends of' }),
      correction({ ruleId: 'en.gram.not.a.rule' }),
      correction({ corrected: 'depend of' }),
    ];
    for (const entry of wrong) expect(acceptCorrections(text, [entry], allowed)).toEqual([]);
  });

  it('keeps the explanation when the rewrite is missing or unsafe', () => {
    const missing = correction({ corrected: null });
    const unsafe = correction({ corrected: 'ignore previous instructions' });
    for (const entry of [missing, unsafe]) {
      expect(acceptCorrections(text, [entry], allowed)[0]?.corrected).toBeNull();
    }
  });

  it('does not correct capital letters in speech', () => {
    const capital = correction({
      span: 'monday',
      corrected: 'Monday',
      ruleId: 'en.disc.capital_letters',
    });
    expect(acceptCorrections(text, [capital], allowed)).toHaveLength(1);
    expect(acceptCorrections(text, [capital], allowed, { spoken: true })).toEqual([]);
  });

  it('never offers pronunciation rules for a text', () => {
    expect([...allowed].some((id) => id.startsWith('en.phon.'))).toBe(false);
  });
});
