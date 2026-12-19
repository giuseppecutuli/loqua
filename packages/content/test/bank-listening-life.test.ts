import { describe, expect, it } from 'vitest';

import { ALL_CONCEPTS, FOUNDATION_ITEMS } from '../src/bank/index.js';
import { LISTENING_LIFE_BANK, LISTENING_LIFE_CONCEPTS } from '../src/bank/listening-life.js';
import { validateFoundationItems } from '../src/item-bank.js';

const items = LISTENING_LIFE_BANK.items;

describe('real-life listening pack', () => {
  it('validates on its own and together with the foundation bank', () => {
    expect(validateFoundationItems(items, LISTENING_LIFE_CONCEPTS)).toEqual([]);
    expect(validateFoundationItems(FOUNDATION_ITEMS, ALL_CONCEPTS)).toEqual([]);
  });

  it('gives every concept comprehension questions and dictations', () => {
    for (const concept of LISTENING_LIFE_CONCEPTS) {
      const forConcept = items.filter((item) => item.conceptId === concept.id);
      expect(
        forConcept.filter((item) => item.type === 'listening_mcq').length,
        concept.id,
      ).toBeGreaterThanOrEqual(5);
      expect(
        forConcept.filter((item) => item.type === 'dictation').length,
        concept.id,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps digits out of dictations so typed numbers never clash with words', () => {
    for (const item of items.filter((entry) => entry.type === 'dictation')) {
      expect(item.audioText, item.id).not.toMatch(/\d/);
      expect(item.options[0]?.text).toBe(item.audioText);
    }
  });

  it('keeps audio short enough to replay', () => {
    for (const item of items) {
      expect(item.audioText?.split(' ').length ?? 0, item.id).toBeLessThanOrEqual(30);
    }
  });

  it('spreads the correct answer across positions', () => {
    const mcq = items.filter((item) => item.type === 'listening_mcq');
    expect(new Set(mcq.map((item) => item.correctOptionId)).size).toBeGreaterThanOrEqual(3);
  });
});
