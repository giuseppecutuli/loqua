import { describe, expect, it } from 'vitest';

import { ALL_CONCEPTS, FOUNDATION_ITEMS } from '../src/bank/index.js';
import { PLAIN_SPEECH_BANK, PLAIN_SPEECH_CONCEPTS } from '../src/bank/plain-speech.js';
import { validateFoundationItems } from '../src/item-bank.js';

const items = PLAIN_SPEECH_BANK.items;

function words(text: string): number {
  return text.trim().split(/\s+/).length;
}

describe('plain-speech pack', () => {
  it('validates on its own and together with the foundation bank', () => {
    expect(validateFoundationItems(items, PLAIN_SPEECH_CONCEPTS)).toEqual([]);
    expect(validateFoundationItems(FOUNDATION_ITEMS, ALL_CONCEPTS)).toEqual([]);
  });

  it('always makes the simpler answer shorter than the sentence it replaces', () => {
    const concise = items.filter(
      (item) => item.conceptId === 'en.prag.plain.concise' && /"([^"]+)"/.test(item.prompt),
    );
    expect(concise.length).toBeGreaterThanOrEqual(15);
    for (const item of concise) {
      const original = /"([^"]+)"/.exec(item.prompt)?.[1] ?? '';
      const correct = item.options.find((option) => option.id === item.correctOptionId)?.text ?? '';
      expect(words(correct), item.id).toBeLessThan(words(original));
      if (item.type === 'reading_mcq') {
        for (const option of item.options) {
          if (option.id !== item.correctOptionId) {
            expect(words(option.text), item.id).toBeGreaterThanOrEqual(words(correct));
          }
        }
      }
    }
  });

  it('covers every concept with at least six items', () => {
    for (const concept of PLAIN_SPEECH_CONCEPTS) {
      expect(
        items.filter((item) => item.conceptId === concept.id).length,
        concept.id,
      ).toBeGreaterThanOrEqual(6);
    }
  });
});
