import { z } from 'zod';

type StreakMode = 'daily' | 'flexible' | 'weekend_off';

export const gamificationQuestSchema = z.object({
  id: z.string().min(1),
  titleKey: z.string().min(1),
  progress: z.number().int().nonnegative(),
  target: z.number().int().positive(),
  completed: z.boolean(),
  xp: z.number().int().nonnegative(),
});

export const gamificationBadgeSchema = z.object({
  id: z.string().min(1),
  titleKey: z.string().min(1),
  earned: z.boolean(),
});

export const gamificationSnapshotSchema = z.object({
  totalXp: z.number().int().nonnegative(),
  level: z.number().int().positive(),
  xpToday: z.number().int().nonnegative(),
  streak: z.object({
    current: z.number().int().nonnegative(),
    best: z.number().int().nonnegative(),
    graceDays: z.number().int().nonnegative(),
    activeToday: z.boolean(),
  }),
  quests: z.array(gamificationQuestSchema),
  weeklyMission: gamificationQuestSchema,
  badges: z.array(gamificationBadgeSchema),
});

const WEEKLY_MISSION_DAYS = 5;
const GRACE_WINDOW_DAYS = 7;

export type GamificationQuest = z.infer<typeof gamificationQuestSchema>;
export type GamificationBadge = z.infer<typeof gamificationBadgeSchema>;
export type GamificationSnapshot = z.infer<typeof gamificationSnapshotSchema>;

export function xpForAttempt(input: {
  readonly correct: boolean;
  readonly difficultyB: number;
  readonly hintUsed: boolean;
}): number {
  if (!input.correct) return 0;
  const base = 10 + Math.max(0, Math.round((input.difficultyB + 2) * 2));
  return input.hintUsed ? Math.max(2, Math.round(base * 0.6)) : base;
}

export function skillLevelFromMastery(mastery: number): number {
  return Math.max(1, Math.min(10, Math.floor(Math.min(1, Math.max(0, mastery)) * 10)));
}

export function levelFromXp(totalXp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(Math.max(0, totalXp) / 50)) + 1);
}

export function dayKey(date: Date, timeZone = 'UTC'): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

function previousDay(key: string): string {
  const date = new Date(`${key}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** Monday of the week the day belongs to. */
function weekStart(key: string): string {
  const date = new Date(`${key}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

function isWeekend(key: string): boolean {
  const day = new Date(`${key}T00:00:00.000Z`).getUTCDay();
  return day === 0 || day === 6;
}

function nextDay(key: string): string {
  const date = new Date(`${key}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}

/**
 * One missed day every GRACE_WINDOW_DAYS is forgiven: it does not count, but it does not end the
 * streak. The current and the best streak follow the same rule, so the best one never goes down.
 */
export function computeStreak(input: {
  readonly activeDays: readonly string[];
  readonly today: string;
  readonly mode: StreakMode;
  readonly graceDays?: 0 | 1;
  readonly repairDays?: readonly string[];
}): { current: number; best: number; graceDays: number; activeToday: boolean } {
  const active = new Set([...input.activeDays, ...(input.repairDays ?? [])]);
  const graceDays = input.graceDays ?? 1;
  const activeToday = active.has(input.today);
  // Today is not missed until it is over.
  const lastDay = activeToday ? input.today : previousDay(input.today);

  let run = 0;
  let best = 0;
  let lastMissed: string | null = null;
  let activeSinceMissed = 0;
  for (let day = [...active].sort()[0] ?? input.today; day <= lastDay; day = nextDay(day)) {
    if (active.has(day)) {
      run += 1;
      activeSinceMissed += 1;
      best = Math.max(best, run);
      continue;
    }
    if (input.mode === 'weekend_off' && isWeekend(day)) continue;
    const forgiven =
      graceDays > 0 &&
      (lastMissed === null || daysBetween(lastMissed, day) >= GRACE_WINDOW_DAYS);
    // Too close to the previous missed day: only what came after that one still counts.
    if (!forgiven) run = graceDays > 0 ? activeSinceMissed : 0;
    lastMissed = day;
    activeSinceMissed = 0;
  }
  return { current: run, best, graceDays, activeToday };
}

export interface GamificationInput {
  readonly now: Date;
  readonly timeZone: string;
  readonly mode: StreakMode;
  /** Every active day ever, in the learner's time zone: a shorter window would shrink the streak. */
  readonly activeDays: readonly string[];
  readonly repairDays?: readonly string[];
  /** XP earned since the beginning; the level never goes down. */
  readonly totalXp: number;
  /** Recent events, at least today's. */
  readonly xpEvents: readonly { readonly amount: number; readonly createdAt: string }[];
  readonly attemptsToday: {
    readonly correct: boolean;
    readonly hintUsed: boolean;
    readonly latencyMs: number;
  }[];
  readonly conversationDays: readonly string[];
}

export function buildGamificationSnapshot(input: GamificationInput): GamificationSnapshot {
  const today = dayKey(input.now, input.timeZone);
  const xpToday = input.xpEvents
    .filter((event) => dayKey(new Date(event.createdAt), input.timeZone) === today)
    .reduce((sum, event) => sum + event.amount, 0);
  const { totalXp } = input;
  const monday = weekStart(today);
  const daysThisWeek = new Set(input.activeDays.filter((day) => day >= monday && day <= today)).size;
  const streak = computeStreak({
    activeDays: input.activeDays,
    repairDays: input.repairDays,
    today,
    mode: input.mode,
  });
  const correct = input.attemptsToday.filter((attempt) => attempt.correct).length;
  const talkedToday = input.conversationDays.includes(today);
  const quests: GamificationQuest[] = [
    {
      id: 'daily.streak',
      titleKey: 'gamification.quest.streak',
      progress: streak.activeToday ? 1 : 0,
      target: 1,
      completed: streak.activeToday,
      xp: 10,
    },
    {
      id: 'daily.correct',
      titleKey: 'gamification.quest.correct',
      progress: correct,
      target: 8,
      completed: correct >= 8,
      xp: 20,
    },
    {
      id: 'daily.talk',
      titleKey: 'gamification.quest.talk',
      progress: talkedToday ? 1 : 0,
      target: 1,
      completed: talkedToday,
      xp: 20,
    },
  ];
  const weeklyMission: GamificationQuest = {
    id: 'weekly.consistency',
    titleKey: 'gamification.mission.consistency',
    progress: Math.min(WEEKLY_MISSION_DAYS, daysThisWeek),
    target: WEEKLY_MISSION_DAYS,
    completed: daysThisWeek >= WEEKLY_MISSION_DAYS,
    xp: 60,
  };
  const badges: GamificationBadge[] = [
    { id: 'first-step', titleKey: 'gamification.badge.firstStep', earned: input.activeDays.length >= 1 },
    { id: 'streak-3', titleKey: 'gamification.badge.streak3', earned: streak.best >= 3 },
    { id: 'streak-7', titleKey: 'gamification.badge.streak7', earned: streak.best >= 7 },
    { id: 'xp-500', titleKey: 'gamification.badge.xp500', earned: totalXp >= 500 },
    { id: 'conversation-1', titleKey: 'gamification.badge.conversation1', earned: input.conversationDays.length >= 1 },
  ];
  return {
    totalXp,
    level: levelFromXp(totalXp),
    xpToday,
    streak,
    quests,
    weeklyMission,
    badges,
  };
}

export interface QuestReward {
  readonly reason: 'quest' | 'mission';
  /** Unique per quest and period, so the same reward is never granted twice. */
  readonly sourceId: string;
  readonly amount: number;
}

/** XP due for the quests completed today and for this week's mission. */
export function questRewards(
  snapshot: Pick<GamificationSnapshot, 'quests' | 'weeklyMission'>,
  today: string,
): readonly QuestReward[] {
  const daily = snapshot.quests
    .filter((quest) => quest.completed)
    .map((quest) => ({
      reason: 'quest' as const,
      sourceId: `${quest.id}:${today}`,
      amount: quest.xp,
    }));
  const mission = snapshot.weeklyMission;
  if (!mission.completed) return daily;
  return [
    ...daily,
    { reason: 'mission', sourceId: `${mission.id}:${weekStart(today)}`, amount: mission.xp },
  ];
}
