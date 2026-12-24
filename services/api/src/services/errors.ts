import { ALL_CONCEPTS, RULES, conceptsForTopic, errorTopic } from '@loqua/content';
import {
  ERROR_TOPIC_DAYS,
  buildErrorTopics,
  conversationReportSchema,
  type ErrorTopic,
} from '@loqua/core';

import type { SessionStore } from '../repos/session.js';

export interface ErrorTopicsDeps {
  readonly sessions: SessionStore;
  readonly now: () => Date;
}

/** Rule and concept ids are internal: the learner sees their titles. */
export const TOPIC_TITLES: ReadonlyMap<string, string> = new Map(
  [...ALL_CONCEPTS, ...RULES].map((entry) => [entry.id, entry.title]),
);

/** The learner's difficulties, active ones first, each with how close it is to being overcome. */
export async function loadErrorTopics(
  deps: ErrorTopicsDeps,
  userId: string,
  timeZone: string,
): Promise<readonly ErrorTopic[]> {
  const since = new Date(deps.now().getTime() - ERROR_TOPIC_DAYS * 86_400_000).toISOString();
  const errors = await deps.sessions.listErrorEventsSince(userId, since);
  if (errors.length === 0) return [];
  const [practice, outcomes] = await Promise.all([
    deps.sessions.listPracticeSince(userId, since),
    deps.sessions.listConversationOutcomesSince(userId, since),
  ]);
  const topics = buildErrorTopics({
    errors: errors.map((event) => ({ topic: errorTopic(event), createdAt: event.createdAt })),
    successes: [
      ...practice
        .filter((entry) => entry.correct)
        .map((entry) => ({
          topic: errorTopic({ ruleId: null, errorType: entry.conceptId }),
          createdAt: entry.createdAt,
        })),
      ...outcomes.flatMap((outcome) => {
        const report = conversationReportSchema.safeParse(outcome.report);
        if (!report.success) return [];
        return report.data.strengths.map((strength) => ({
          topic: strength.ruleId,
          createdAt: outcome.createdAt,
        }));
      }),
    ],
    timeZone,
  });
  return topics.map((topic) => ({ ...topic, title: TOPIC_TITLES.get(topic.topic) ?? null }));
}

/** What is still worth practising, with the concepts that train it. */
export function practiceTopics(
  topics: readonly ErrorTopic[],
): readonly { readonly conceptIds: readonly string[] }[] {
  return topics
    .filter((topic) => topic.stage !== 'overcome')
    .map((topic) => ({ conceptIds: conceptsForTopic(topic.topic) }));
}
