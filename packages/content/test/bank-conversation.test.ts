import { describe, expect, it } from 'vitest';

import { CONVERSATION_BANK, CONVERSATION_CONCEPTS } from '../src/bank/conversation.js';
import { ALL_CONCEPTS, FOUNDATION_ITEMS } from '../src/bank/index.js';
import { validateFoundationItems } from '../src/item-bank.js';

const items = CONVERSATION_BANK.items;

describe('everyday conversation pack', () => {
  it('validates on its own and together with the foundation bank', () => {
    expect(validateFoundationItems(items, CONVERSATION_CONCEPTS)).toEqual([]);
    expect(validateFoundationItems(FOUNDATION_ITEMS, ALL_CONCEPTS)).toEqual([]);
  });

  it('gives every concept at least five practice items', () => {
    for (const concept of CONVERSATION_CONCEPTS) {
      const count = items.filter((item) => item.conceptId === concept.id).length;
      expect(count, concept.id).toBeGreaterThanOrEqual(5);
    }
  });

  it('covers vocabulary, pragmatics and listening from A1 to C1', () => {
    expect(new Set(items.map((item) => item.skill))).toEqual(
      new Set(['vocabulary', 'pragmatics', 'listening']),
    );
    expect(new Set(items.map((item) => item.cefrLevel))).toEqual(
      new Set(['A1', 'A2', 'B1', 'B2', 'C1']),
    );
  });

  it('does not always put the correct answer in the same position', () => {
    const multipleChoice = items.filter((item) => item.options.length > 1);
    const positions = new Set(multipleChoice.map((item) => item.correctOptionId));
    expect(positions.size).toBeGreaterThanOrEqual(4);
  });

  it('only scrambles word-order banks, never shows the answer order', () => {
    for (const item of items.filter((entry) => entry.type === 'word_order')) {
      const answer = item.options[0]?.text.replace(/[.?!]$/, '') ?? '';
      expect(item.wordBank?.join(' '), item.id).not.toBe(answer);
      expect([...(item.wordBank ?? [])].sort(), item.id).toEqual(answer.split(' ').sort());
    }
  });

  it('keeps listening audio and dictation answers aligned', () => {
    for (const item of items.filter((entry) => entry.type === 'dictation')) {
      expect(item.options[0]?.text, item.id).toBe(item.audioText);
    }
  });
});
