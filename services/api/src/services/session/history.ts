import { getConversationScenario } from '@loqua/content';
import {
  isProductionMode,
  type AssessmentItem,
  type SessionHistoryPage,
  type SessionReview,
} from '@loqua/core';

import type { AssessmentStore } from '../../repos/assessment.js';
import type { AttemptRecord, SessionStore } from '../../repos/session.js';

export interface HistoryDeps {
  readonly assessments: AssessmentStore;
  readonly sessions: SessionStore;
}

export async function loadSessionHistory(
  deps: HistoryDeps,
  userId: string,
  profileId: string,
  before: string | null,
  limit: number,
): Promise<SessionHistoryPage> {
  // One more than asked tells whether there are older ones.
  const records = await deps.sessions.listSessionHistory(userId, {
    profileId,
    before,
    limit: limit + 1,
  });
  const page = records.slice(0, limit);
  return {
    sessions: page.map((record) => ({
      id: record.id,
      kind: record.kind,
      title: record.scenarioId
        ? (getConversationScenario(record.scenarioId)?.title ?? null)
        : null,
      completed: record.status === 'completed',
      startedAt: record.startedAt,
      answered: record.answered,
      correct: record.correct,
      confidence: record.confidence,
    })),
    nextBefore: records.length > limit ? (page.at(-1)?.startedAt ?? null) : null,
  };
}

function givenAnswer(attempt: AttemptRecord, item: AssessmentItem): string | null {
  const { optionId, text } = attempt.response;
  if (typeof text === 'string') return text;
  return item.options.find((option) => option.id === optionId)?.text ?? null;
}

/** The questions of a past session with what was answered; null when it is not the learner's. */
export async function loadSessionReview(
  deps: HistoryDeps,
  userId: string,
  sessionId: string,
): Promise<SessionReview | null> {
  const session = await deps.sessions.getSession(userId, sessionId);
  if (!session) return null;
  const attempts = await deps.sessions.listSessionAttempts(userId, sessionId);
  const items = new Map(
    (
      await deps.assessments.getItems(userId, [...new Set(attempts.map((entry) => entry.itemId))])
    ).map((item) => [item.id, item]),
  );
  return {
    id: sessionId,
    answers: attempts.flatMap((attempt) => {
      const item = items.get(attempt.itemId);
      // Generated questions expire: what is gone is left out.
      if (!item) return [];
      const open = isProductionMode(item.answerMode);
      return [
        {
          id: attempt.id,
          prompt: item.prompt,
          correct: attempt.correct,
          given: open ? null : givenAnswer(attempt, item),
          expected: open
            ? null
            : (item.options.find((option) => option.id === item.correctOptionId)?.text ?? null),
          explanation: item.explanation,
        },
      ];
    }),
  };
}
