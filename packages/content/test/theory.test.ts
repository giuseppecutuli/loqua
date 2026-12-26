import { GAP, describeExercise, lessonForTopic, taskBrief, theorySchema } from '@loqua/core';
import { describe, expect, it } from 'vitest';

import { ALL_CONCEPTS, FOUNDATION_ITEMS, RULES } from '../src/index.js';
import { GRAMMAR_BASICS_CONCEPTS } from '../src/bank/grammar-basics.js';
import { GRAMMAR_CHOICES_CONCEPTS } from '../src/bank/grammar-choices.js';
import theory from '../theory/en-it.json' with { type: 'json' };
import translations from '../translations/en-it.json' with { type: 'json' };

const { lessons } = theorySchema.parse(theory);
const known = new Set([...ALL_CONCEPTS, ...RULES].map(({ id }) => id));

describe('theory en-it', () => {
  it('explains only topics that exist, each in one lesson', () => {
    const topics = lessons.flatMap((lesson) => lesson.topics);
    expect(topics.filter((topic) => !known.has(topic))).toEqual([]);
    expect(new Set(topics).size).toBe(topics.length);
    expect(new Set(lessons.map(({ id }) => id)).size).toBe(lessons.length);
  });

  it('covers every rule a correction can cite and every concept but the vocabulary topics', () => {
    const missing = [...known].filter((topic) => !lessonForTopic(lessons, topic));
    expect(
      missing.filter(
        (id) => !/^en\.vocab\.(daily_routine|family|food|travel|work|daily\.|topic\.)/.test(id),
      ),
    ).toEqual([]);
  });
});

describe('grammar topics added with the theory', () => {
  const topics = [...GRAMMAR_BASICS_CONCEPTS, ...GRAMMAR_CHOICES_CONCEPTS];

  it.each(topics.map(({ id }) => id))('%s has its lesson and enough to practise', (id) => {
    expect(lessonForTopic(lessons, id)?.topics).toEqual([id]);
    const items = FOUNDATION_ITEMS.filter((item) => item.conceptId === id);
    expect(items.length).toBeGreaterThanOrEqual(8);
    expect(items.some((item) => item.answerMode === 'text')).toBe(true);
    expect(items.some((item) => !item.answerMode)).toBe(true);
  });
});

describe('every exercise on screen', () => {
  const tasks = FOUNDATION_ITEMS.map((item) => ({ item, task: describeExercise(item) }));

  it('shows something to work on', () => {
    const empty = tasks.filter(
      ({ task }) =>
        !task.sentence &&
        !task.question &&
        !['order_words', 'dictation', 'listen'].includes(task.kind),
    );
    expect(empty.map(({ item }) => item.id)).toEqual([]);
  });

  it('has one gap to fill, never inside an option', () => {
    const gaps = tasks.filter(({ task }) => ['choose_word', 'type_word'].includes(task.kind));
    const wrong = gaps.filter(
      ({ item, task }) =>
        task.sentence?.split(GAP).length !== 2 ||
        item.options.some((option) => option.text.includes(GAP)),
    );
    expect(wrong.map(({ item }) => item.id)).toEqual([]);
  });

  it('keeps the text to read apart from its question', () => {
    const together = tasks.filter(({ task }) =>
      /^(Read the|Passage:|Text:)/.test(task.question ?? ''),
    );
    expect(together.map(({ item }) => item.id)).toEqual([]);
  });

  it('explains a request to rewrite, say or write in the learner’s language', () => {
    const texts: Readonly<Record<string, string>> = translations;
    const unexplained = tasks.filter(
      ({ item, task }) =>
        ['rewrite', 'speak', 'write'].includes(task.kind) &&
        !taskBrief(task, texts[item.id] ?? null),
    );
    expect(unexplained.map(({ item }) => item.id)).toEqual([]);
  });
});
