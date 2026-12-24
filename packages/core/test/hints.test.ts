import { describe, expect, it } from 'vitest';

import { answerHints, hintSteps } from '../src/index.js';
import { isTypedAnswerCorrect } from '../src/srs.js';

const base = {
  type: 'cloze' as const,
  options: [{ id: 'a', text: 'went' }],
  correctOptionId: 'a',
};

describe('answer hints', () => {
  it('goes from clue to first letter to choices for a typed gap', () => {
    const hints = answerHints({
      ...base,
      answerMode: 'text',
      clue: 'The action is finished.',
      choices: ['went', 'go', 'gone'],
    });
    expect(hints).toEqual({
      clue: 'The action is finished.',
      opening: 'w…',
      words: 1,
      choices: ['go', 'gone', 'went'],
    });
    expect(hintSteps(hints)).toEqual(['clue', 'opening', 'choices']);
  });

  it('shows only the start of a full sentence', () => {
    const hints = answerHints({
      ...base,
      answerMode: 'text',
      options: [{ id: 'a', text: 'People in my gym are very friendly.' }],
    });
    expect(hints?.opening).toBe('People in …');
    expect(hintSteps(hints)).toEqual(['opening']);
  });

  it('never reveals the answer of a multiple-choice item', () => {
    expect(answerHints({ ...base, clue: 'Look at the time.' })).toEqual({
      clue: 'Look at the time.',
      opening: null,
      words: null,
      choices: [],
    });
    expect(answerHints(base)).toBeNull();
  });
});

describe('typed gap answers', () => {
  const item = {
    options: [
      { id: 'a', text: 'wrote' },
      { id: 'b', text: 'did write' },
    ],
    choices: ['wrote', 'write', 'written'],
  };

  it('accepts every listed answer, ignoring case and final punctuation', () => {
    expect(isTypedAnswerCorrect(item, ' Wrote. ')).toBe(true);
    expect(isTypedAnswerCorrect(item, 'did write')).toBe(true);
  });

  it('does not forgive a wrong form as a typo', () => {
    expect(isTypedAnswerCorrect(item, 'write')).toBe(false);
    expect(isTypedAnswerCorrect(item, 'wrota')).toBe(false);
  });
});
