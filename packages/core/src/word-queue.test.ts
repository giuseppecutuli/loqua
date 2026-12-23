import { describe, expect, it } from 'vitest';

import { advanceWordQueue, buildWordQueue, type WordStep } from './word-queue.js';
import type { WordStage } from './words.js';

const planned = (word: string, stage: WordStage) => ({ word, stage, reps: 0 });
const show = (queue: readonly WordStep[]) =>
  queue.map((step) => `${step.planned.word}${step.kind === 'meet' ? '?' : step.round}`).join(' ');

describe('word queue', () => {
  it('asks due words first, then meets new words in groups and asks them twice', () => {
    const words = [
      ...['a', 'b', 'c', 'd'].map((word) => planned(word, 'new')),
      planned('old', 'review'),
    ];
    expect(show(buildWordQueue(words))).toBe('old0 a? b? c? a0 b0 c0 a1 b1 c1 d? d0 d1');
  });

  it('brings a wrong word back after a few others, as often as needed', () => {
    const queue = buildWordQueue(['a', 'b', 'c', 'd', 'e'].map((w) => planned(w, 'review')));
    expect(show(advanceWordQueue(queue, 'correct'))).toBe('b0 c0 d0 e0');
    expect(show(advanceWordQueue(queue, 'wrong'))).toBe('b0 c0 d0 a1 e0');
    const last = advanceWordQueue(queue.slice(0, 1), 'wrong');
    expect(show(last)).toBe('a1');
    expect(show(advanceWordQueue(last, 'wrong'))).toBe('a2');
    expect(advanceWordQueue(advanceWordQueue(last, 'correct'), 'correct')).toEqual([]);
  });

  it('does not add a retry while the new word has a question left', () => {
    const queue = buildWordQueue([planned('a', 'new')]);
    const asked = advanceWordQueue(queue, 'met');
    expect(show(advanceWordQueue(asked, 'wrong'))).toBe('a1');
  });

  it('drops every question of a word already known', () => {
    const queue = buildWordQueue([planned('a', 'new'), planned('b', 'new')]);
    expect(show(advanceWordQueue(queue, 'known'))).toBe('b? b0 b1');
  });
});
