import { buildWordExercise, lookUpWord, tokenizeText, type Glossary } from '@loqua/core';
import { describe, expect, it } from 'vitest';

import GLOSSARY_JSON from '../glossary/en-it.json';
import {
  ALL_CONVERSATION_SCENARIOS,
  FOUNDATION_ITEMS,
  isPractisableWord,
  wordPath,
} from '../src/index.js';
import TRANSLATIONS_JSON from '../translations/en-it.json';

const glossary: Glossary = GLOSSARY_JSON;
const translations: Readonly<Record<string, string>> = TRANSLATIONS_JSON;

/** Share of running words with an entry; the rest are names of people and places. */
const MIN_COVERAGE = 0.97;

function coverage(texts: readonly string[]): number {
  const words = texts.flatMap((text) => tokenizeText(text).filter((token) => token.isWord));
  const known = new Map<string, boolean>();
  const found = words.filter(({ text }) => {
    const hit = known.get(text) ?? lookUpWord(glossary, text, 'en').length > 0;
    known.set(text, hit);
    return hit;
  });
  return found.length / words.length;
}

function count(text: string, pattern: RegExp): number {
  return text.match(pattern)?.length ?? 0;
}

describe('English-Italian glossary', () => {
  it('has complete senses that do not repeat', () => {
    for (const [word, senses] of Object.entries(glossary.entries)) {
      expect(word, word).toBe(word.toLowerCase());
      expect(senses.length, word).toBeGreaterThan(0);
      expect(new Set(senses.map((sense) => sense.definition)).size, word).toBe(senses.length);
      for (const sense of senses) {
        expect(
          Object.values(sense).every((value) => value.trim().length > 0),
          word,
        ).toBe(true);
      }
    }
  });

  it('points every irregular form to an entry', () => {
    const dangling = Object.entries(glossary.forms).filter(
      ([, base]) => !Object.hasOwn(glossary.entries, base),
    );
    expect(dangling).toEqual([]);
  });

  it('covers the words learners meet in exercises and conversations', () => {
    expect(
      coverage(FOUNDATION_ITEMS.flatMap((item) => [item.prompt, item.explanation])),
    ).toBeGreaterThan(MIN_COVERAGE);
    expect(
      coverage(
        ALL_CONVERSATION_SCENARIOS.flatMap((scenario) => [
          scenario.openingLine,
          ...scenario.targetPhrases,
        ]),
      ),
    ).toBeGreaterThan(MIN_COVERAGE);
  });
});

describe('Italian translations of the exercises', () => {
  it('covers every active item and no other', () => {
    expect(new Set(Object.keys(translations))).toEqual(
      new Set(FOUNDATION_ITEMS.map((item) => item.id)),
    );
  });

  it('keeps the gaps to fill', () => {
    const changed = FOUNDATION_ITEMS.filter(
      (item) => count(item.prompt, /_{3,}/g) !== count(translations[item.id] ?? '', /_{3,}/g),
    );
    expect(changed.map((item) => item.id)).toEqual([]);
  });
});

describe('essential words', () => {
  const list = [...wordPath('en')];

  it('has 3,000 different words, each with a dictionary entry', () => {
    expect(list).toHaveLength(3_000);
    expect(new Set(list).size).toBe(list.length);
    expect(list.filter((word) => !Object.hasOwn(glossary.entries, word))).toEqual([]);
  });

  it('allows practising exactly the words of the dictionary', () => {
    const missing = Object.keys(glossary.entries).filter((word) => !isPractisableWord('en', word));
    expect(missing).toEqual([]);
    expect(isPractisableWord('en', 'zzzz')).toBe(false);
    expect(isPractisableWord('xx', 'go')).toBe(false);
  });

  it('gives every word four fair choices at every stage', () => {
    const broken = list.flatMap((word) =>
      [1, 3].flatMap((reps) => {
        const exercise = buildWordExercise({
          glossary,
          targetLang: 'en',
          path: list,
          planned: { word, stage: 'review', reps },
          round: 0,
          seed: 'test',
        });
        if (!exercise) return [word];
        const choices = new Set(exercise.options.map((option) => option.word));
        return exercise.kind === 'recall' || (choices.size === 4 && choices.has(word))
          ? []
          : [`${word}:${exercise.kind}`];
      }),
    );
    expect(broken).toEqual([]);
  }, 30_000);
});
