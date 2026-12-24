import {
  buildGamificationSnapshot,
  dayKey,
  type GamificationInput,
  type GamificationSnapshot,
  type LearnerProfile,
} from '@loqua/core';

import type { ActivityHistory, SessionStore } from '../../repos/session.js';

/** Longer than any local day (25 hours when clocks go back). */
const TODAY_WINDOW_MS = 26 * 3_600_000;

export interface GamificationDeps {
  readonly sessions: SessionStore;
  readonly now: () => Date;
}

export interface LearnerActivity {
  readonly gamification: GamificationSnapshot;
  readonly history: ActivityHistory;
  readonly attemptsToday: GamificationInput['attemptsToday'];
  readonly talkedToday: boolean;
  readonly today: string;
}

/** Streak, XP, level and quests, shared by the home screen and the notification planner. */
export async function loadLearnerActivity(
  deps: GamificationDeps,
  userId: string,
  profile: Pick<LearnerProfile, 'timezone' | 'streakMode'>,
): Promise<LearnerActivity> {
  const now = deps.now();
  const timeZone = profile.timezone;
  const today = dayKey(now, timeZone);
  const since = new Date(now.getTime() - TODAY_WINDOW_MS).toISOString();
  const [history, attempts, xpEvents] = await Promise.all([
    deps.sessions.getActivityHistory(userId, timeZone),
    deps.sessions.listAttemptsSince(userId, since),
    deps.sessions.listXpEvents(userId, since),
  ]);
  const attemptsToday = attempts
    .filter((attempt) => dayKey(new Date(attempt.createdAt), timeZone) === today)
    .map(({ correct, hintUsed, latencyMs }) => ({ correct, hintUsed, latencyMs }));
  return {
    gamification: buildGamificationSnapshot({
      now,
      timeZone,
      mode: profile.streakMode,
      ...history,
      xpEvents,
      attemptsToday,
    }),
    history,
    attemptsToday,
    talkedToday: history.conversationDays.includes(today),
    today,
  };
}
