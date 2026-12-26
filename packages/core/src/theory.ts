import { z } from 'zod';

import type { ErrorTopic } from './error-topics.js';
import { cefrLevelSchema } from './schemas.js';

export const THEORY_AREAS = ['grammar', 'words', 'conversation', 'skills'] as const;

export type TheoryArea = (typeof THEORY_AREAS)[number];

const text = z.string().trim().min(1);

/** A short explanation in the learner's language, with examples in the language they learn. */
export const theoryLessonSchema = z.object({
  id: text,
  level: cefrLevelSchema,
  area: z.enum(THEORY_AREAS),
  title: text,
  /** The concepts and rules it explains: what exercises train and corrections cite. */
  topics: z.array(text).min(1),
  rule: text,
  points: z.array(text).min(1),
  examples: z.array(z.object({ text, translation: text })).min(1),
  mistakes: z.array(z.object({ wrong: text, right: text, why: text })).min(1),
  /** What the learner's own language does differently. */
  comparison: text.optional(),
});

export type TheoryLesson = z.infer<typeof theoryLessonSchema>;

export const theorySchema = z.object({ lessons: z.array(theoryLessonSchema) });

/** Vocabulary topics have nothing to explain: null, and no link is offered. */
export function lessonForTopic(
  lessons: readonly TheoryLesson[],
  topic: string,
): TheoryLesson | null {
  return lessons.find((lesson) => lesson.topics.includes(topic)) ?? null;
}

/** What explains the learner's open difficulties, in their order and without repetitions. */
export function lessonsForErrors(
  lessons: readonly TheoryLesson[],
  errors: readonly Pick<ErrorTopic, 'topic' | 'stage'>[],
): readonly TheoryLesson[] {
  const found = errors
    .filter((error) => error.stage !== 'overcome')
    .map((error) => lessonForTopic(lessons, error.topic))
    .filter((lesson) => lesson !== null);
  return [...new Set(found)];
}
