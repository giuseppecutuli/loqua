import { describe, expect, it } from 'vitest';

import { InMemorySessionRepository, type SessionRecord } from '../../repos/session.js';
import { loadLearnerActivity } from './snapshot.js';

const userId = 'user-1';
const now = new Date('2026-12-24T12:00:00.000Z');
const profile = { timezone: 'Europe/Rome', streakMode: 'daily' } as const;

function daysAgo(days: number): string {
  return new Date(now.getTime() - days * 86_400_000).toISOString();
}

function conversation(id: string, startedAt: string, turns: number): SessionRecord {
  return {
    id,
    userId,
    profileId: 'profile-1',
    targetLang: 'en',
    scenarioId: 'bar',
    kind: 'conversation',
    status: 'completed',
    startedAt,
    endedAt: startedAt,
    turns,
    tokensIn: 0,
    tokensOut: 0,
    costUsd: 0,
    createdAt: startedAt,
    updatedAt: startedAt,
    deletedAt: null,
  };
}

describe('learner activity', () => {
  it('keeps past conversation days in the streak, but not conversations never answered', async () => {
    const sessions = new InMemorySessionRepository();
    await sessions.createSession(conversation('a', daysAgo(1), 4));
    await sessions.createSession(conversation('b', daysAgo(2), 3));
    await sessions.createSession(conversation('c', daysAgo(3), 0));
    const activity = await loadLearnerActivity({ sessions, now: () => now }, userId, profile);
    expect(activity.history.activeDays).toEqual(['2026-12-22', '2026-12-23']);
    expect(activity.gamification.streak.current).toBe(2);
    expect(activity.talkedToday).toBe(false);
    expect(activity.gamification.badges).toContainEqual(
      expect.objectContaining({ id: 'conversation-1', earned: true }),
    );
  });

  it('counts XP and days older than 90 days', async () => {
    const sessions = new InMemorySessionRepository();
    for (let day = 0; day < 120; day += 1) {
      await sessions.addXpEvent({
        id: `xp-${day}`,
        userId,
        profileId: 'profile-1',
        amount: 10,
        reason: 'correct_attempt',
        sourceType: 'word',
        sourceId: `word-${day}`,
        createdAt: daysAgo(day),
      });
    }
    const { gamification } = await loadLearnerActivity({ sessions, now: () => now }, userId, profile);
    expect(gamification.totalXp).toBe(1_200);
    expect(gamification.xpToday).toBe(10);
    expect(gamification.streak).toMatchObject({ current: 120, best: 120 });
  });
});
