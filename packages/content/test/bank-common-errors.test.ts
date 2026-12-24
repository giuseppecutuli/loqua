import { normalizeAnswerText } from '@loqua/core/srs';
import { describe, expect, it } from 'vitest';

import { COMMON_ERROR_CONCEPTS, COMMON_ERRORS_BANK } from '../src/bank/common-errors.js';
import { ALL_CONCEPTS, FOUNDATION_ITEMS } from '../src/bank/index.js';
import { validateFoundationItems } from '../src/item-bank.js';
import { getRule } from '../src/rule-bank.js';

const items = COMMON_ERRORS_BANK.items;

describe('common-errors pack', () => {
  it('validates on its own and together with the foundation bank', () => {
    expect(validateFoundationItems(items, COMMON_ERROR_CONCEPTS)).toEqual([]);
    expect(validateFoundationItems(FOUNDATION_ITEMS, ALL_CONCEPTS)).toEqual([]);
  });

  it('uses rule ids as concept ids so conversation reports can drill them', () => {
    for (const concept of COMMON_ERROR_CONCEPTS) {
      const rule = getRule(concept.id);
      expect(rule, concept.id).toBeDefined();
      expect(concept.level).toBe(rule?.level);
    }
  });

  it('has at least five practice items and both recognition and production per rule', () => {
    for (const concept of COMMON_ERROR_CONCEPTS) {
      const forConcept = items.filter((item) => item.conceptId === concept.id);
      expect(forConcept.length, concept.id).toBeGreaterThanOrEqual(5);
      expect(
        forConcept.some((item) => (item.answerMode ?? 'mcq') === 'mcq'),
        concept.id,
      ).toBe(true);
      expect(
        forConcept.some((item) => item.answerMode === 'text'),
        concept.id,
      ).toBe(true);
    }
  });

  it('never repeats the mistake shown in a rewrite prompt among its accepted answers', () => {
    for (const item of items.filter((entry) => entry.type === 'transformation')) {
      const shown = /"([^"]+)"/.exec(item.prompt)?.[1];
      if (!shown) continue;
      for (const option of item.options) {
        expect(normalizeAnswerText(option.text), item.id).not.toBe(normalizeAnswerText(shown));
      }
    }
  });

  it('keeps word banks equal to the answer words', () => {
    for (const item of items.filter((entry) => entry.answerMode === 'order')) {
      const answer = item.options[0]?.text.replace(/[.?!]$/, '').split(' ') ?? [];
      expect([...(item.wordBank ?? [])].sort(), item.id).toEqual([...answer].sort());
      expect(item.wordBank?.join(' '), item.id).not.toBe(answer.join(' '));
    }
  });
});
