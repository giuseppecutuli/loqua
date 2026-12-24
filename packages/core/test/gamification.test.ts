import { describe, expect, it } from 'vitest';

import {
  buildGamificationSnapshot,
  computeStreak,
  dayKey,
  levelFromXp,
  questRewards,
  skillLevelFromMastery,
  xpForAttempt,
} from '../src/gamification.js';

describe('gamification', () => {
  it('awards more XP for harder correct answers and no XP for wrong ones', () => {
    expect(xpForAttempt({ correct: false, difficultyB: 0, hintUsed: false })).toBe(0);
    expect(xpForAttempt({ correct: true, difficultyB: 0, hintUsed: false })).toBeGreaterThan(
      xpForAttempt({ correct: true, difficultyB: -2, hintUsed: false }),
    );
    expect(xpForAttempt({ correct: true, difficultyB: 0, hintUsed: true })).toBeLessThan(
      xpForAttempt({ correct: true, difficultyB: 0, hintUsed: false }),
    );
  });

  it('derives a 1-10 game level from skill mastery', () => {
    expect(skillLevelFromMastery(0)).toBe(1);
    expect(skillLevelFromMastery(0.62)).toBe(6);
    expect(skillLevelFromMastery(1)).toBe(10);
  });

  it('levels from total XP', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(500)).toBeGreaterThan(1);
  });

  it('computes streaks with one grace day', () => {
    const streak = computeStreak({
      activeDays: ['2026-11-01', '2026-10-31', '2026-10-29'],
      today: '2026-11-02',
      mode: 'daily',
    });
    expect(streak.current).toBe(3);
    expect(streak.activeToday).toBe(false);
  });

  it('bridges a missed day with a streak repair', () => {
    const streak = computeStreak({
      activeDays: ['2026-10-30', '2026-11-01'],
      repairDays: ['2026-10-31'],
      today: '2026-11-01',
      mode: 'daily',
      graceDays: 0,
    });
    expect(streak.current).toBe(3);
  });

  it('does not break weekend-off streaks on weekends', () => {
    const streak = computeStreak({
      activeDays: ['2026-10-30', '2026-10-29'],
      today: '2026-11-02',
      mode: 'weekend_off',
    });
    expect(streak.current).toBeGreaterThanOrEqual(2);
  });

  it('builds today quests and badges', () => {
    const snapshot = buildGamificationSnapshot({
      now: new Date('2026-11-02T10:00:00.000Z'),
      timeZone: 'UTC',
      mode: 'daily',
      activeDays: ['2026-11-02'],
      xpEvents: [{ amount: 20, createdAt: '2026-11-02T09:00:00.000Z' }],
      attemptsToday: [{ correct: true, hintUsed: false, latencyMs: 1000 }],
      totalXp: 20,
      conversationDays: ['2026-11-02'],
    });
    expect(dayKey(new Date('2026-11-02T10:00:00.000Z'))).toBe('2026-11-02');
    expect(snapshot.xpToday).toBe(20);
    expect(snapshot.quests).toHaveLength(3);
    expect(snapshot.badges.some((badge) => badge.earned)).toBe(true);
  });

  const daysBack = (from: string, count: number): string[] =>
    Array.from({ length: count }, (_, index) => {
      const date = new Date(`${from}T00:00:00.000Z`);
      date.setUTCDate(date.getUTCDate() - index);
      return date.toISOString().slice(0, 10);
    });
  const snapshotFor = (activeDays: readonly string[], now = '2026-12-24T10:00:00.000Z') =>
    buildGamificationSnapshot({
      now: new Date(now),
      timeZone: 'UTC',
      mode: 'daily',
      activeDays,
      totalXp: 20_000,
      xpEvents: [],
      attemptsToday: [],
      conversationDays: [],
    });

  it('records the best streak over consecutive days and unlocks its badges', () => {
    const snapshot = snapshotFor(daysBack('2026-12-24', 200));
    expect(snapshot.streak).toMatchObject({ current: 200, best: 200 });
    const earned = snapshot.badges.filter((badge) => badge.earned).map((badge) => badge.id);
    expect(earned).toEqual(expect.arrayContaining(['streak-3', 'streak-7']));
  });

  it('keeps the best streak after it is broken', () => {
    const snapshot = snapshotFor(['2026-12-24', ...daysBack('2026-11-10', 8)]);
    expect(snapshot.streak.best).toBe(8);
    expect(snapshot.streak.current).toBe(1);
  });

  it('forgives one missed day every seven, along the whole streak', () => {
    const missing = (...days: string[]) =>
      daysBack('2026-12-24', 30).filter((day) => !days.includes(day));
    expect(snapshotFor(missing('2026-12-20', '2026-12-13', '2026-12-06')).streak).toMatchObject({
      current: 27,
      best: 27,
    });
    // Six days apart: the older gap ends the streak.
    expect(snapshotFor(missing('2026-12-20', '2026-12-14')).streak.current).toBe(9);
    expect(snapshotFor(missing('2026-12-20', '2026-12-19')).streak.current).toBe(4);
  });

  it('never lowers the best streak when a streak with a forgiven day ends', () => {
    const past = daysBack('2026-11-10', 9).filter((day) => day !== '2026-11-06');
    expect(snapshotFor(past, '2026-11-10T10:00:00.000Z').streak).toMatchObject({
      current: 8,
      best: 8,
    });
    expect(snapshotFor(['2026-12-24', ...past]).streak).toMatchObject({ current: 1, best: 8 });
  });

  it('completes the talking quest with a conversation and never rewards speed', () => {
    const quests = snapshotFor(['2026-12-24']).quests;
    expect(quests.map((quest) => quest.id)).toEqual(['daily.streak', 'daily.correct', 'daily.talk']);
    expect(quests.find((quest) => quest.id === 'daily.talk')?.completed).toBe(false);
  });

  it('turns completed quests into rewards, once a day or once a week', () => {
    const now = new Date('2026-12-24T10:00:00.000Z');
    const snapshot = buildGamificationSnapshot({
      now,
      timeZone: 'UTC',
      mode: 'daily',
      activeDays: daysBack('2026-12-24', 4),
      totalXp: 0,
      xpEvents: [],
      attemptsToday: [],
      conversationDays: ['2026-12-24'],
    });
    expect(questRewards(snapshot, '2026-12-24')).toEqual([
      { reason: 'quest', sourceId: 'daily.streak:2026-12-24', amount: 10 },
      { reason: 'quest', sourceId: 'daily.talk:2026-12-24', amount: 20 },
    ]);
    const sunday = snapshotFor(daysBack('2026-12-27', 7), '2026-12-27T10:00:00.000Z');
    expect(questRewards(sunday, '2026-12-27')).toContainEqual({
      reason: 'mission',
      sourceId: 'weekly.consistency:2026-12-21',
      amount: 60,
    });
  });

  it('derives the level from all the XP, not from recent events', () => {
    expect(snapshotFor([]).level).toBe(levelFromXp(20_000));
  });

  it('counts only the current week, from Monday, for the weekly mission', () => {
    // 2026-12-24 is a Thursday: Monday is the 21st.
    expect(snapshotFor(daysBack('2026-12-20', 30)).weeklyMission.progress).toBe(0);
    expect(snapshotFor(daysBack('2026-12-24', 30)).weeklyMission).toMatchObject({
      progress: 4,
      completed: false,
    });
    expect(
      snapshotFor(daysBack('2026-12-27', 7), '2026-12-27T10:00:00.000Z').weeklyMission.completed,
    ).toBe(true);
  });
});
