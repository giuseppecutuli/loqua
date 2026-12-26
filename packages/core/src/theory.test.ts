import { describe, expect, it } from 'vitest';

import { lessonForTopic, lessonsForErrors, type TheoryLesson } from './theory.js';

const lesson = (id: string, topics: string[]): TheoryLesson => ({
  id,
  topics,
  level: 'A1',
  area: 'grammar',
  title: id,
  rule: 'rule',
  points: ['point'],
  examples: [{ text: 'a', translation: 'b' }],
  mistakes: [{ wrong: 'a', right: 'b', why: 'c' }],
});

const lessons = [lesson('past', ['past_simple', 'past_form']), lesson('articles', ['zero'])];

describe('theory lessons', () => {
  it('finds the lesson of a topic, and none for a topic without theory', () => {
    expect(lessonForTopic(lessons, 'past_form')?.id).toBe('past');
    expect(lessonForTopic(lessons, 'food')).toBeNull();
  });

  it('follows the open difficulties, once each', () => {
    const errors = [
      { topic: 'zero', stage: 'open' },
      { topic: 'food', stage: 'open' },
      { topic: 'past_form', stage: 'practising' },
      { topic: 'past_simple', stage: 'open' },
    ] as const;
    expect(lessonsForErrors(lessons, errors).map(({ id }) => id)).toEqual(['articles', 'past']);
    expect(lessonsForErrors(lessons, [{ topic: 'zero', stage: 'overcome' }])).toEqual([]);
  });
});
