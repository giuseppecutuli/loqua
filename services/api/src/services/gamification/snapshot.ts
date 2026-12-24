import {
  buildGamificationSnapshot,
  dayKey,
  generateUuidV7,
  questRewards,
  type GamificationInput,
  type GamificationSnapshot,
  type LearnerProfile,
  type QuestReward,
} from '@loqua/core';

import type { ActivityHistory, SessionStore } from '../../repos/session.js';

const DAY_MS = 86_400_000;
/** Longer than today and yesterday together, even when clocks go back. */
const ATTEMPTS_WINDOW_MS = 50 * 3_600_000;
/** Covers every reward that may already have been granted this week or yesterday. */
const XP_WINDOW_MS = 9 * DAY_MS;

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
  /** Rewards earned today or yesterday and not granted yet. */
  readonly dueRewards: readonly QuestReward[];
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
  const since = (windowMs: number) => new Date(now.getTime() - windowMs).toISOString();
  const [history, attempts, xpEvents] = await Promise.all([
    deps.sessions.getActivityHistory(userId, timeZone),
    deps.sessions.listAttemptsSince(userId, since(ATTEMPTS_WINDOW_MS)),
    deps.sessions.listXpEvents(userId, since(XP_WINDOW_MS)),
  ]);
  const attemptsOn = (day: string) =>
    attempts
      .filter((attempt) => dayKey(new Date(attempt.createdAt), timeZone) === day)
      .map(({ correct, hintUsed, latencyMs }) => ({ correct, hintUsed, latencyMs }));
  const snapshotAt = (at: Date) =>
    buildGamificationSnapshot({
      now: at,
      timeZone,
      mode: profile.streakMode,
      ...history,
      xpEvents,
      attemptsToday: attemptsOn(dayKey(at, timeZone)),
    });
  const attemptsToday = attemptsOn(today);
  const gamification = snapshotAt(now);
  const yesterday = new Date(now.getTime() - DAY_MS);
  const granted = new Set(xpEvents.map((event) => `${event.reason}:${event.sourceId}`));
  const earned = [
    ...questRewards(snapshotAt(yesterday), dayKey(yesterday, timeZone)),
    ...questRewards(gamification, today),
  ];
  // The weekly mission can show up for both days: it is one reward.
  const due = new Map(
    earned
      .map((reward) => [`${reward.reason}:${reward.sourceId}`, reward] as const)
      .filter(([key]) => !granted.has(key)),
  );
  return {
    gamification,
    dueRewards: [...due.values()],
    history,
    attemptsToday,
    talkedToday: history.conversationDays.includes(today),
    today,
  };
}

/**
 * Grants the XP of completed quests, then returns the updated activity. It runs when progress is
 * read, not after each answer: a failure here can never lose an answer, and yesterday's quests are
 * still granted if the app was closed right after the last one. The unique key on `xp_events`
 * makes concurrent requests safe.
 */
export async function settleQuestRewards(
  deps: GamificationDeps,
  userId: string,
  profile: Pick<LearnerProfile, 'id' | 'timezone' | 'streakMode'>,
): Promise<LearnerActivity> {
  const activity = await loadLearnerActivity(deps, userId, profile);
  if (activity.dueRewards.length === 0) return activity;
  const createdAt = deps.now().toISOString();
  await Promise.all(
    activity.dueRewards.map((reward) =>
      deps.sessions.addXpEvent({
        id: generateUuidV7(),
        userId,
        profileId: profile.id,
        amount: reward.amount,
        reason: reward.reason,
        sourceType: 'quest',
        sourceId: reward.sourceId,
        createdAt,
      }),
    ),
  );
  return loadLearnerActivity(deps, userId, profile);
}
