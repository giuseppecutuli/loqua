import type { ConversationTurnInput } from '@loqua/ai';
import { getRule } from '@loqua/content';
import type { LearnerProfile } from '@loqua/core';

import type { AssessmentStore } from '../../repos/assessment.js';
import type { SessionRecord, SessionStore } from '../../repos/session.js';
import { loadErrorTopics } from '../errors.js';
import { resolveLevel } from '../learner-level.js';

const MAX_DIFFICULTIES = 3;
const MAX_WORDS = 5;

export interface LearnerContextDeps {
  readonly assessments: AssessmentStore;
  readonly sessions: SessionStore;
  readonly now: () => Date;
}

/** The rules the learner keeps breaking, most frequent first. */
export async function recurringRules(
  deps: Pick<LearnerContextDeps, 'sessions' | 'now'>,
  userId: string,
  timeZone: string,
  limit: number,
): Promise<readonly string[]> {
  const topics = await loadErrorTopics(deps, userId, timeZone);
  return topics
    .filter((topic) => topic.stage !== 'overcome' && getRule(topic.topic) !== undefined)
    .slice(0, limit)
    .map((topic) => topic.topic);
}

/**
 * What the tutor knows about the learner. It is fixed at the start of the conversation: a change
 * halfway would alter the beginning of the prompt and lose the provider cache.
 */
export async function loadLearnerContext(
  deps: LearnerContextDeps,
  userId: string,
  profile: LearnerProfile,
  session: Pick<SessionRecord, 'createdAt'>,
): Promise<NonNullable<ConversationTurnInput['learner']>> {
  const [level, rules, words] = await Promise.all([
    resolveLevel(deps, userId, profile),
    recurringRules(deps, userId, profile.timezone, MAX_DIFFICULTIES),
    deps.sessions.listCards(userId, profile.id, 'word'),
  ]);
  return {
    level,
    difficulties: rules.flatMap((ruleId) => getRule(ruleId)?.title ?? []),
    wordsToReuse: words
      .filter((card) => !card.suspended && card.createdAt < session.createdAt)
      .sort(
        (left, right) =>
          right.createdAt.localeCompare(left.createdAt) ||
          left.sourceId.localeCompare(right.sourceId),
      )
      .map((card) => card.sourceId)
      .filter((word) => word.length <= 60)
      .slice(0, MAX_WORDS),
  };
}
