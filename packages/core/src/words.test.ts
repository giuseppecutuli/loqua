import { describe, expect, it } from 'vitest';

import type { Glossary } from './glossary.js';
import {
  buildWordExercise,
  canonicalWordAnswer,
  isWordAnswerCorrect,
  MAX_WORD_REVIEWS,
  newWordsPerDay,
  planWords,
  type WordCardState,
} from './words.js';

const now = new Date('2026-12-23T10:00:00.000Z');
const path = Array.from({ length: 100 }, (_, index) => `w${index}`);

function card(word: string, overrides: Partial<WordCardState> = {}): WordCardState {
  return {
    word,
    state: 'review',
    reps: 3,
    dueAt: '2026-12-23T09:00:00.000Z',
    suspended: false,
    startedToday: false,
    reviewedToday: false,
    ...overrides,
  };
}

const base = { path, cards: [], saved: [], level: 'A1', dailyMinutes: 15, now } as const;

describe('planWords', () => {
  it('scales new words with the daily minutes, within limits', () => {
    expect([1, 15, 30, 90].map(newWordsPerDay)).toEqual([3, 5, 10, 12]);
  });

  it('starts from the most frequent words, or further on for higher levels', () => {
    const first = (level: 'A1' | 'B1') => planWords({ ...base, level }).words[0]?.word;
    expect(first('A1')).toBe('w0');
    expect(first('B1')).toBe('w45');
  });

  it('comes back to the easier words once the rest of the path is done', () => {
    const cards = path.slice(45).map((word) => card(word, { dueAt: '2027-01-01T00:00:00.000Z' }));
    const plan = planWords({ ...base, level: 'B1', cards });
    expect(plan.words.map((entry) => entry.word)).toEqual(['w0', 'w1', 'w2', 'w3', 'w4']);
    expect(plan).toMatchObject({ learned: 55, started: 55, total: 100 });
  });

  it('puts due words first, oldest first, then saved words, then the path', () => {
    const cards = [
      card('w0'),
      card('w1', { dueAt: '2026-12-22T09:00:00.000Z', state: 'learning' }),
      card('w2', { dueAt: '2026-12-24T09:00:00.000Z' }),
      card('w3', { suspended: true }),
    ];
    const plan = planWords({ ...base, cards, saved: ['kettle', 'w0'] });
    expect(plan.words.map((entry) => `${entry.word}:${entry.stage}`)).toEqual([
      'w1:learning',
      'w0:review',
      'kettle:new',
      'w4:new',
      'w5:new',
      'w6:new',
      'w7:new',
    ]);
  });

  it('counts the words already started today and limits the reviews', () => {
    const started = path
      .slice(0, 5)
      .map((word) => card(word, { startedToday: true, dueAt: '2026-12-24T00:00:00.000Z' }));
    expect(planWords({ ...base, cards: started }).words).toEqual([]);
    const many = path.slice(0, 50).map((word) => card(word));
    const reviews = planWords({ ...base, cards: many }).words.filter((w) => w.stage !== 'new');
    expect(reviews).toHaveLength(MAX_WORD_REVIEWS);
  });
});

const noun = (translation: string, example: string) => [
  { pos: 'noun', translation, definition: `definition of ${translation}`, example },
];
const glossary: Glossary = {
  entries: {
    dog: noun('cane', 'My dog is asleep.'),
    hound: noun('cane, segugio', 'A hound can run.'),
    cat: noun('gatto', 'The cat is out.'),
    bird: noun('uccello', 'A bird sings.'),
    fish: [{ ...noun('pesce', 'I had fish.')[0]!, definition: 'fish that swims' }],
    colour: noun('colore', 'Red is a nice colour.'),
    child: noun('bambino', 'Children play here.'),
    run: [{ pos: 'verb', translation: 'correre', definition: 'to go fast', example: 'I run.' }],
  },
  forms: { color: 'colour' },
};
const words = Object.keys(glossary.entries);

function build(word: string, stage: 'new' | 'learning' | 'review', reps = 0, round = 0) {
  return buildWordExercise({
    glossary,
    targetLang: 'en',
    path: words,
    planned: { word, stage, reps },
    round,
    seed: 'user',
  });
}

describe('buildWordExercise', () => {
  it('asks a new word by meaning, then in a sentence', () => {
    expect(build('dog', 'new')).toMatchObject({ kind: 'meaning', sentence: null });
    expect(build('dog', 'new', 0, 1)).toMatchObject({ kind: 'gap', sentence: 'My ___ is asleep.' });
  });

  it('offers the word once, with options that cannot also be right', () => {
    const options = (build('dog', 'new')?.options ?? []).map((option) => option.word);
    expect(options).toHaveLength(4);
    expect(options.filter((option) => option === 'dog')).toHaveLength(1);
    expect(options).not.toContain('hound');
    expect(options).not.toContain('run');
    expect(build('dog', 'new')?.options.map((option) => option.word)).toEqual(options);
    expect(build('dog', 'new')?.options).toContainEqual({ word: 'dog', translation: 'cane' });
  });

  it('falls back to the meaning when the example does not contain the word as it is', () => {
    expect(build('child', 'learning')).toMatchObject({ kind: 'meaning', sentence: null });
  });

  it('has a settled word typed from memory', () => {
    expect(build('cat', 'review')).toMatchObject({ kind: 'recall', options: [] });
  });

  it('hides the word in its own definition', () => {
    expect(build('run', 'review')?.clue).toBe('to go fast');
    expect(build('fish', 'review')?.clue).toBe('___ that swims');
  });

  it('skips words without an entry', () => {
    expect(build('zebra', 'new')).toBeNull();
    expect(build('constructor', 'new')).toBeNull();
  });
});

describe('word answers', () => {
  it('ignores case and spaces but not spelling', () => {
    expect(isWordAnswerCorrect('dog', ' Dog ')).toBe(true);
    expect(isWordAnswerCorrect('dog', 'dig')).toBe(false);
  });

  it('accepts a spelling variant, not another word', () => {
    expect(canonicalWordAnswer(glossary, 'colour', 'Color', 'en')).toBe('colour');
    expect(canonicalWordAnswer(glossary, 'dog', 'cat', 'en')).toBe('cat');
  });
});
