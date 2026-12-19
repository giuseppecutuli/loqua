import {
  buildDailySession,
  dailyBacklogCap,
  generateUuidV7,
  canProcessAi,
  canUseVoice,
  type AssessmentItem,
  type ConsentRecord,
  type SessionConceptEvidence,
  type SessionLearnerModel,
  type SessionCandidate,
} from '@loqua/core';

import type { AccountRepository } from '../../repos/account.js';
import type { AssessmentStore } from '../../repos/assessment.js';
import type { ConceptStateRecord } from '@loqua/db-postgres';

import type { SessionItemRecord, SessionRecord, SessionStore } from '../../repos/session.js';
import type { ProductionDeps } from './production.js';

export interface SessionDeps extends ProductionDeps {
  readonly account: AccountRepository;
  readonly assessments: AssessmentStore;
  readonly sessions: SessionStore;
  readonly now: () => Date;
}

export interface LoadedSession {
  readonly session: SessionRecord;
  readonly items: readonly SessionItemRecord[];
  readonly itemsById: Map<string, AssessmentItem>;
}

// Speaking and writing answers are scored by AI: serve them only when the learner allowed AI
// processing (and the microphone for speaking) and the gateway is configured.
export function canServeItem(
  item: AssessmentItem,
  consents: readonly ConsentRecord[],
  aiConfigured: boolean,
): boolean {
  if (item.answerMode === 'write') return aiConfigured && canProcessAi(consents);
  if (item.answerMode === 'speak') return aiConfigured && canUseVoice(consents);
  return true;
}

const EPOCH = '1970-01-01T00:00:00.000Z';

async function buildLearnerModel(
  deps: SessionDeps,
  userId: string,
  itemsById: ReadonlyMap<string, AssessmentItem>,
  conceptStates: readonly ConceptStateRecord[],
): Promise<SessionLearnerModel> {
  const skillThetas: Record<string, number> = {};
  for (const skillId of new Set([...itemsById.values()].map((item) => item.skillId))) {
    const state = await deps.sessions.getSkillState(userId, skillId);
    if (state) skillThetas[skillId] = state.theta;
  }
  const thetas = Object.values(skillThetas);
  const conceptMastery: Record<string, SessionConceptEvidence> = {};
  for (const state of conceptStates) {
    conceptMastery[state.conceptId] = { mastery: state.mastery, evidence: state.evidenceCount };
  }
  const attempts = await deps.sessions.listAttemptsSince(userId, EPOCH);
  return {
    skillThetas,
    // Skills never measured start from the learner's average level (B1 centre when unknown).
    defaultTheta:
      thetas.length > 0 ? thetas.reduce((sum, theta) => sum + theta, 0) / thetas.length : 0,
    conceptMastery,
    seenItemIds: [...new Set(attempts.map((attempt) => attempt.itemId))],
    rotationSeed: `${userId}:${deps.now().toISOString().slice(0, 10)}`,
  };
}

function sessionSize(dailyMinutes: number): number {
  return Math.min(16, Math.max(6, Math.round(dailyMinutes / 5)));
}

export async function loadItems(
  deps: SessionDeps,
  userId: string,
  targetLang: string,
): Promise<Map<string, AssessmentItem>> {
  const items = await deps.assessments.listApprovedItems(userId, targetLang);
  return new Map(items.map((item) => [item.id, item]));
}

export async function ensureSession(
  deps: SessionDeps,
  userId: string,
  profileId: string,
  targetLang: string,
  dailyMinutes: number,
  consents: readonly ConsentRecord[] = [],
): Promise<LoadedSession | null> {
  const active = await deps.sessions.findActiveSession(userId, profileId);
  if (active) {
    const items = await deps.sessions.listSessionItems(userId, active.id);
    return { session: active, items, itemsById: await loadItems(deps, userId, targetLang) };
  }

  const itemsById = await loadItems(deps, userId, targetLang);
  const servable = (item: AssessmentItem): boolean =>
    canServeItem(item, consents, deps.ai !== undefined);
  const dueLimit = dailyBacklogCap(dailyMinutes);
  const dueCards = await deps.sessions.listDueSrsCards(userId, profileId, deps.now(), dueLimit);
  const candidates: SessionCandidate[] = [];
  for (const card of dueCards) {
    const item = itemsById.get(card.sourceId);
    if (!item || !servable(item)) continue;
    candidates.push({
      itemId: item.id,
      skillId: item.skillId,
      skill: item.skill,
      conceptId: item.conceptId,
      difficultyB: item.difficultyB,
      sourceType: 'review',
      dueAt: card.dueAt,
    });
  }
  const backlogged = dueCards.length >= dueLimit;
  for (const item of itemsById.values()) {
    if (backlogged || !servable(item)) continue;
    candidates.push({
      itemId: item.id,
      skillId: item.skillId,
      skill: item.skill,
      conceptId: item.conceptId,
      difficultyB: item.difficultyB,
      sourceType: 'foundation',
    });
  }

  const conceptStates = await deps.sessions.listConceptStates(userId);
  const knownConceptIds = conceptStates
    .filter((state) => state.mastery >= 0.85)
    .map((state) => state.conceptId);
  const learner = await buildLearnerModel(deps, userId, itemsById, conceptStates);
  const plan = buildDailySession({
    candidates,
    knownConceptIds,
    now: deps.now(),
    size: sessionSize(dailyMinutes),
    learner,
  });
  if (plan.items.length === 0) return null;

  const timestamp = deps.now().toISOString();
  const session: SessionRecord = {
    id: generateUuidV7(),
    userId,
    profileId,
    targetLang,
    kind: 'lesson',
    status: 'in_progress',
    startedAt: timestamp,
    endedAt: null,
    turns: 0,
    tokensIn: 0,
    tokensOut: 0,
    costUsd: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  };
  await deps.sessions.createSession(session);
  const sessionItems: SessionItemRecord[] = plan.items.map((item, index) => ({
    id: generateUuidV7(),
    sessionId: session.id,
    itemId: item.itemId,
    block: item.block,
    sortOrder: index,
    rationaleCode: item.rationale,
    rationale: { sourceType: item.sourceType },
    status: 'pending',
    servedAt: null,
    answeredAt: null,
    createdAt: timestamp,
  }));
  const inserted = await deps.sessions.addSessionItems(userId, session.id, sessionItems);
  return { session, items: inserted, itemsById };
}
