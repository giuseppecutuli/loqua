import { describe, expect, it } from 'vitest';

import { InMemorySessionRepository, type SessionRecord } from '../../repos/session.js';
import { loadLearnerActivity, settleQuestRewards } from './snapshot.js';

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

  it('grants the XP of completed quests once, yesterday included', async () => {
    const sessions = new InMemorySessionRepository();
    await sessions.createSession(conversation('a', daysAgo(1), 4));
    await sessions.createSession(conversation('b', daysAgo(0), 4));
    const deps = { sessions, now: () => now };
    const learner = { ...profile, id: 'profile-1' };
    const first = await settleQuestRewards(deps, userId, learner);
    // Studying (10) and talking (20), on both days.
    expect(first.gamification.totalXp).toBe(60);
    expect(first.dueRewards).toEqual([]);
    const second = await settleQuestRewards(deps, userId, learner);
    expect(second.gamification.totalXp).toBe(60);
    expect(await sessions.listXpEvents(userId, daysAgo(2))).toHaveLength(4);
  });

  it('grants the weekly mission once for the whole week', async () => {
    const sessions = new InMemorySessionRepository();
    const sunday = new Date('2026-12-27T12:00:00.000Z');
    for (let day = 0; day < 7; day += 1) {
      const startedAt = new Date(sunday.getTime() - day * 86_400_000).toISOString();
      await sessions.createSession(conversation(`c-${day}`, startedAt, 2));
    }
    const learner = { ...profile, id: 'profile-1' };
    await settleQuestRewards({ sessions, now: () => sunday }, userId, learner);
    const monday = new Date('2026-12-28T12:00:00.000Z');
    await settleQuestRewards({ sessions, now: () => monday }, userId, learner);
    const missions = (await sessions.listXpEvents(userId, '2026-12-01')).filter(
      (event) => event.reason === 'mission',
    );
    expect(missions.map((event) => [event.sourceId, event.amount])).toEqual([
      ['weekly.consistency:2026-12-21', 60],
    ]);
  });
});
