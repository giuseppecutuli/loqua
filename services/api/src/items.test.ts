import { FOUNDATION_ITEMS } from '@loqua/content';
import { presentOptions, presentWordBank } from '@loqua/core';
import { toPublicItem } from './items.js';
import { describe, expect, it } from 'vitest';

describe('public items', () => {
  it('gives every multiple-choice item its options', () => {
    for (const item of FOUNDATION_ITEMS) {
      const view = toPublicItem({
        ...item,
        targetLang: 'en',
        skillId: item.skill,
        wordBank: undefined,
        choices: undefined,
        options: [...item.options],
      });
      const choice = (item.answerMode ?? 'mcq') === 'mcq';
      expect(view.options.length, item.id).toBe(choice ? item.options.length : 0);
    }
  });
});

describe('answer position in the shipped bank', () => {
  it('does not leak the correct option through its position', () => {
    const counts = [0, 0, 0, 0];
    let total = 0;
    for (const item of FOUNDATION_ITEMS) {
      if (item.options.length !== 4) continue;
      const position = presentOptions(item.options, item.id).findIndex(
        (option) => option.id === item.correctOptionId,
      );
      counts[position] = (counts[position] ?? 0) + 1;
      total += 1;
    }
    for (const count of counts) {
      expect(count / total).toBeGreaterThan(0.2);
      expect(count / total).toBeLessThan(0.3);
    }
  });

  it('never shows a word-order exercise already solved', () => {
    const items = FOUNDATION_ITEMS.filter((item) => (item.wordBank?.length ?? 0) > 1);
    expect(items.length).toBeGreaterThan(0);
    const plain = (value: string) =>
      value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
    for (const item of items) {
      const answer = item.options.find((option) => option.id === item.correctOptionId)?.text ?? '';
      const shown = presentWordBank(item.wordBank ?? [], answer, item.id);
      expect([...shown].sort()).toEqual([...(item.wordBank ?? [])].sort());
      expect(plain(shown.join(' '))).not.toBe(plain(answer));
    }
  });
});
