import { describe, expect, it } from 'vitest';

import { splitPassage } from '../src/index.js';

describe('splitPassage', () => {
  it('separates a text, line breaks included, from its question', () => {
    expect(splitPassage('Passage: Tom left.\nAnn stayed.\n\nQuestion: Who left?')).toEqual({
      passage: 'Tom left.\nAnn stayed.',
      question: 'Who left?',
    });
  });

  it('reads the older format with an instruction line', () => {
    expect(
      splitPassage('Read the passage and answer the question.\n\nTom left.\n\nWho left?'),
    ).toEqual({
      passage: 'Tom left.',
      question: 'Who left?',
    });
  });

  it('leaves any other prompt alone', () => {
    expect(splitPassage('I ___ tired.')).toEqual({ passage: null, question: 'I ___ tired.' });
  });
});
