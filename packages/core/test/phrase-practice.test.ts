import { describe, expect, it } from 'vitest';

import { buildPhraseGap, planPhrases } from '../src/phrase-practice.js';

const now = new Date('2026-12-24T10:00:00.000Z');
const phrase = (id: string, text: string, createdAt = '2026-12-01T10:00:00.000Z') => ({
  id,
  text,
  createdAt,
});

describe('phrase practice', () => {
  it('hides one word, the same for the same review and another one later', () => {
    const text = 'Could you give me a hand?';
    const first = buildPhraseGap(text, 'p1', 0);
    expect(first).toEqual(buildPhraseGap(text, 'p1', 0));
    expect(first?.sentence.replace('___', first.answer)).toBe(text);
    expect(buildPhraseGap(text, 'p1', 1)?.answer).not.toBe(first?.answer);
  });

  it('never hides a word that is also visible elsewhere', () => {
    for (let reps = 0; reps < 5; reps += 1) {
      expect(buildPhraseGap('Better late than never, better now', 'p', reps)?.answer).not.toMatch(
        /better/i,
      );
    }
    expect(buildPhraseGap('?!', 'p', 0)).toBeNull();
  });

  it('serves due phrases first, then new ones, and leaves out the others', () => {
    const card = { reps: 2, suspended: false, reviewedToday: false };
    const plan = planPhrases({
      phrases: [
        phrase('new', 'Long time no see'),
        phrase('due', 'I am on my way'),
        phrase('later', 'Take your time'),
        phrase('done', 'It is up to you'),
      ],
      cards: [
        { ...card, phraseId: 'due', dueAt: '2026-12-23T10:00:00.000Z' },
        { ...card, phraseId: 'later', dueAt: '2026-12-30T10:00:00.000Z' },
        { ...card, phraseId: 'done', dueAt: '2026-12-24T09:00:00.000Z', reviewedToday: true },
      ],
      now,
    });
    expect(plan.map((entry) => entry.id)).toEqual(['due', 'new']);
  });
});
