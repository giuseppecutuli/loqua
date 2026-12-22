import { describe, expect, it } from 'vitest';

import { applyRevisions, type FoundationItem } from '../src/index.js';

const item: FoundationItem = {
  id: 'x.1',
  conceptId: 'c',
  skill: 'grammar',
  cefrLevel: 'A2',
  type: 'cloze',
  prompt: 'I ___ to Rome last year.',
  options: [
    { id: 'a', text: 'go' },
    { id: 'b', text: 'have been' },
    { id: 'c', text: 'was' },
  ],
  correctOptionId: 'b',
  explanation: 'Old.',
  difficultyB: 0,
  topic: 'travel',
  tags: ['practice'],
};

describe('item revisions', () => {
  it('leaves other items alone and drops retired ones', () => {
    expect(applyRevisions([item], {})).toEqual([item]);
    expect(applyRevisions([item], { 'x.1': { retire: true } })).toEqual([]);
  });

  it('replaces the key and the wrong options without moving the correct one', () => {
    const [revised] = applyRevisions([item], {
      'x.1': { correct: 'went', others: ['go', 'gone'], explanation: 'New.' },
    });
    expect(revised?.options).toEqual([
      { id: 'a', text: 'go' },
      { id: 'b', text: 'went' },
      { id: 'c', text: 'gone' },
    ]);
    expect(revised?.correctOptionId).toBe('b');
    expect(revised?.explanation).toBe('New.');
  });

  it('gives a typed item more accepted answers, and only the new ones after a rewrite', () => {
    const typed: FoundationItem = {
      ...item,
      answerMode: 'text',
      options: [
        { id: 'a', text: 'I went.' },
        { id: 'b', text: 'I did go.' },
      ],
      correctOptionId: 'a',
    };
    const texts = (revision: Parameters<typeof applyRevisions>[1][string]) =>
      applyRevisions([typed], { 'x.1': revision })[0]?.options.map((option) => option.text);
    expect(texts({ typed: ['I travelled.'] })).toEqual(['I went.', 'I did go.', 'I travelled.']);
    expect(texts({ correct: 'I flew.', typed: ['I have flown.'] })).toEqual([
      'I flew.',
      'I have flown.',
    ]);
    expect(applyRevisions([typed], { 'x.1': { typed: ['x'] } })[0]?.choices).toBeUndefined();
  });

  it('turns a gap into typing and keeps the old options as the last hint', () => {
    const [revised] = applyRevisions([item], {
      'x.1': { correct: 'went', typed: ['went', 'travelled'], clue: 'Finished time.' },
    });
    expect(revised).toMatchObject({
      answerMode: 'text',
      correctOptionId: 'a',
      options: [
        { id: 'a', text: 'went' },
        { id: 'b', text: 'travelled' },
      ],
      choices: ['go', 'went', 'was'],
      clue: 'Finished time.',
    });
  });
});
