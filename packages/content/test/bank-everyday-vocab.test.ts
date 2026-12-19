import { describe, expect, it } from 'vitest';

import { EVERYDAY_VOCAB_BANK, EVERYDAY_VOCAB_CONCEPTS } from '../src/bank/everyday-vocab.js';
import { ALL_CONCEPTS, FOUNDATION_ITEMS } from '../src/bank/index.js';
import { validateFoundationItems } from '../src/item-bank.js';

const items = EVERYDAY_VOCAB_BANK.items;

describe('everyday vocabulary pack', () => {
  it('validates on its own and together with the foundation bank', () => {
    expect(validateFoundationItems(items, EVERYDAY_VOCAB_CONCEPTS)).toEqual([]);
    expect(validateFoundationItems(FOUNDATION_ITEMS, ALL_CONCEPTS)).toEqual([]);
  });

  it('has eight items per topic, each with a blank and a translation hint', () => {
    for (const concept of EVERYDAY_VOCAB_CONCEPTS) {
      const forConcept = items.filter((item) => item.conceptId === concept.id);
      expect(forConcept, concept.id).toHaveLength(8);
      for (const item of forConcept) {
        expect(item.prompt, item.id).toContain('___');
        expect(item.explanation.length, item.id).toBeGreaterThan(5);
      }
    }
  });

  it('never repeats an option inside an item', () => {
    for (const item of items) {
      const texts = item.options.map((option) => option.text.toLowerCase());
      expect(new Set(texts).size, item.id).toBe(texts.length);
    }
  });
});
