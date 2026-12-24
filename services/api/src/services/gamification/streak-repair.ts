import { dayKey, generateUuidV7 } from '@loqua/core';

import type { AccountRepository } from '../../repos/account.js';
import type { SessionRecord, SessionStore } from '../../repos/session.js';

const MIN_REPAIR_SECONDS = 5 * 60;
const REPAIR_COOLDOWN_DAYS = 30;

export interface StreakRepairDeps {
  readonly account: AccountRepository;
  readonly sessions: SessionStore;
  readonly now: () => Date;
}

function previousDay(day: string): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export async function maybeRecordStreakRepair(
  deps: StreakRepairDeps,
  userId: string,
  session: SessionRecord,
): Promise<boolean> {
  if (!session.startedAt) return false;
  const now = deps.now();
  const elapsedSeconds = (now.getTime() - Date.parse(session.startedAt)) / 1000;
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < MIN_REPAIR_SECONDS) return false;

  const snapshot = await deps.account.getLearner(userId);
  if (!snapshot.profile) return false;
  const timeZone = snapshot.profile.timezone;
  const cooldownStart = new Date(now.getTime() - REPAIR_COOLDOWN_DAYS * 86_400_000).toISOString();
  const [history, recentEvents] = await Promise.all([
    deps.sessions.getActivityHistory(userId, timeZone),
    deps.sessions.listXpEvents(userId, cooldownStart),
  ]);
  if (recentEvents.some((event) => event.reason === 'streak_repair')) return false;

  const today = dayKey(now, timeZone);
  const yesterday = previousDay(today);
  const dayBefore = previousDay(yesterday);
  const active = new Set([...history.activeDays, ...history.repairDays]);
  active.add(today);

  if (active.has(yesterday) || !active.has(dayBefore)) return false;

  await deps.sessions.addXpEvent({
    id: generateUuidV7(),
    userId,
    profileId: session.profileId,
    amount: 0,
    reason: 'streak_repair',
    sourceType: 'streak',
    sourceId: yesterday,
    createdAt: now.toISOString(),
  });
  return true;
}
