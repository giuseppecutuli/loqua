import { z } from 'zod';

import { dayKey } from './gamification.js';

export const ERROR_STAGES = ['open', 'practising', 'overcome'] as const;
export type ErrorStage = (typeof ERROR_STAGES)[number];

/** Right answers on this many different days after the last mistake close a topic. */
export const ERROR_OVERCOME_DAYS = 2;
/** Older mistakes no longer describe the learner. */
export const ERROR_TOPIC_DAYS = 90;

export const errorTopicSchema = z.object({
  topic: z.string().min(1),
  title: z.string().min(1).nullable(),
  stage: z.enum(ERROR_STAGES),
  count: z.number().int().positive(),
  lastErrorAt: z.iso.datetime({ offset: false }),
  correctDays: z.number().int().nonnegative(),
  neededDays: z.number().int().positive(),
});

export type ErrorTopic = z.infer<typeof errorTopicSchema>;

export interface TopicEvent {
  readonly topic: string;
  readonly createdAt: string;
}

export interface ErrorTopicsInput {
  readonly errors: readonly TopicEvent[];
  /** Right answers in exercises and right uses in conversations. */
  readonly successes: readonly TopicEvent[];
  readonly timeZone: string;
}

const STAGE_ORDER: Readonly<Record<ErrorStage, number>> = { open: 0, practising: 1, overcome: 2 };

function groupByTopic(events: readonly TopicEvent[]): ReadonlyMap<string, readonly string[]> {
  const groups = new Map<string, string[]>();
  for (const event of events) {
    const group = groups.get(event.topic);
    if (group) group.push(event.createdAt);
    else groups.set(event.topic, [event.createdAt]);
  }
  return groups;
}

/**
 * Where the learner stands on each difficulty. It is computed from the history every time, so a
 * new mistake reopens a topic by itself. Active topics come first, the most frequent on top.
 */
export function buildErrorTopics(input: ErrorTopicsInput): readonly Omit<ErrorTopic, 'title'>[] {
  const successes = groupByTopic(input.successes);
  return [...groupByTopic(input.errors)]
    .map(([topic, dates]) => {
      const lastErrorAt = dates.reduce((last, date) => (date > last ? date : last));
      const correctDays = new Set(
        (successes.get(topic) ?? [])
          .filter((date) => date > lastErrorAt)
          .map((date) => dayKey(new Date(date), input.timeZone)),
      ).size;
      const stage: ErrorStage =
        correctDays >= ERROR_OVERCOME_DAYS ? 'overcome' : correctDays > 0 ? 'practising' : 'open';
      return {
        topic,
        stage,
        count: dates.length,
        lastErrorAt,
        correctDays,
        neededDays: ERROR_OVERCOME_DAYS,
      };
    })
    .sort(
      (left, right) =>
        Number(left.stage === 'overcome') - Number(right.stage === 'overcome') ||
        right.count - left.count ||
        STAGE_ORDER[left.stage] - STAGE_ORDER[right.stage] ||
        right.lastErrorAt.localeCompare(left.lastErrorAt) ||
        left.topic.localeCompare(right.topic),
    );
}
