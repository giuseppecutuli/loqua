import { describe, expect, it } from 'vitest';

import { FOUNDATION_ITEMS } from '../src/bank/index.js';
import { RULES } from '../src/rule-bank.js';
import {
  conceptsForRule,
  conceptsForTopic,
  errorTopic,
  ruleForConcept,
} from '../src/rule-concepts.js';

describe('rules and the concepts that train them', () => {
  it('gives every rule enough exercises to practise it', () => {
    const counts = new Map<string, number>();
    for (const item of FOUNDATION_ITEMS) {
      counts.set(item.conceptId, (counts.get(item.conceptId) ?? 0) + 1);
    }
    const uncovered = RULES.filter(
      (rule) =>
        conceptsForRule(rule.id).reduce((sum, id) => sum + (counts.get(id) ?? 0), 0) < 8,
    ).map((rule) => rule.id);
    expect(uncovered).toEqual([]);
  });

  it('files the same difficulty under one topic', () => {
    const correction = { ruleId: 'en.gram.tense.present_perfect', errorType: 'tense' };
    const exercise = { ruleId: null, errorType: 'en.gram.tense.present_perfect_form' };
    expect(errorTopic(correction)).toBe(errorTopic(exercise));
    expect(errorTopic({ ruleId: null, errorType: 'en.vocab.topic.city' })).toBe(
      'en.vocab.topic.city',
    );
  });

  it('never assigns a concept to two rules', () => {
    for (const rule of RULES) {
      for (const conceptId of conceptsForRule(rule.id)) {
        expect(ruleForConcept(conceptId), conceptId).toBe(rule.id);
      }
    }
  });

  it('practises topics without a rule through their own concept', () => {
    expect(conceptsForTopic('en.vocab.topic.city')).toEqual(['en.vocab.topic.city']);
  });
});
