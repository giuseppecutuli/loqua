import { describe, expect, it } from 'vitest';

import { baseForms, lookUpWord, testedWords, tokenizeText, type Glossary } from './glossary.js';

const sense = { pos: 'verb', translation: 'it', definition: 'def', example: 'ex' };
const entries = Object.fromEntries(
  [
    'go',
    'stop',
    'make',
    'carry',
    'lie',
    'big',
    'happy',
    'hop',
    'hope',
    'us',
    'use',
    'bus',
    'dog',
    'this',
    "don't",
  ].map((word) => [word, [sense]]),
);
const glossary: Glossary = { entries, forms: { went: 'go' } };

describe('tokenizeText', () => {
  it('separates words from punctuation and gives the text back', () => {
    const text = '"I don’t know," she said: ___ 3 cafés!';
    const tokens = tokenizeText(text);
    expect(tokens.map((token) => token.text).join('')).toBe(text);
    expect(tokens.filter((token) => token.isWord).map((token) => token.text)).toEqual([
      'I',
      'don’t',
      'know',
      'she',
      'said',
      'cafés',
    ]);
  });
});

describe('lookUpWord', () => {
  it.each([
    ['Goes', 'go'],
    ['went', 'go'],
    ['stopped', 'stop'],
    ['hoping', 'hope'],
    ['hopping', 'hop'],
    ['uses', 'use'],
    ['making', 'make'],
    ['carries', 'carry'],
    ['carried', 'carry'],
    ['lying', 'lie'],
    ['biggest', 'big'],
    ['happily', 'happy'],
    ['buses', 'bus'],
    ['dog’s', 'dog'],
    ['this', 'this'],
    ['Don’t', "don't"],
  ])('finds %s under %s', (form, word) => {
    expect(lookUpWord(glossary, form, 'en').map((entry) => entry.word)).toEqual([word]);
  });

  it('finds nothing for unknown words and for names that exist on every object', () => {
    expect(lookUpWord(glossary, 'zebra', 'en')).toEqual([]);
    expect(lookUpWord(glossary, 'constructor', 'en')).toEqual([]);
  });

  it('shows both words when one form belongs to two', () => {
    const both: Glossary = {
      entries: { see: [sense], saw: [sense], leaf: [sense], leave: [sense] },
      forms: { saw: 'see', leaves: 'leaf' },
    };
    const words = (form: string) => lookUpWord(both, form, 'en').map((entry) => entry.word);
    expect(words('saw')).toEqual(['see', 'saw']);
    expect(words('leaves')).toEqual(['leaf', 'leave']);
  });

  it('applies the endings of the target language only', () => {
    expect(baseForms('dogs', 'fr')).toEqual(['dogs']);
  });
});

describe('testedWords', () => {
  const options = [
    { id: 'a', text: 'repair' },
    { id: 'b', text: 'Refill' },
  ];

  it('withholds the options of a vocabulary gap and the word to use', () => {
    const gap = { type: 'cloze', skill: 'vocabulary', prompt: 'Ask someone to ___ it.' } as const;
    expect(testedWords({ ...gap, options })).toEqual(['repair', 'refill']);
    const usage = {
      type: 'reuse_lexicon',
      skill: 'vocabulary',
      prompt: "Which sentence uses 'sensitive' correctly?",
    } as const;
    expect(testedWords({ ...usage, options })).toEqual(['sensitive']);
  });

  it('withholds nothing when the exercise tests something else', () => {
    const item = { type: 'cloze', skill: 'grammar', prompt: 'She ___ late.' } as const;
    expect(testedWords({ ...item, options })).toEqual([]);
  });
});
