import {
  ERROR_PRACTICE_DAYS,
  buildDailySession,
  buildErrorPractice,
  buildExam,
  generateUuidV7,
  canProcessAi,
  canUseVoice,
  isProductionMode,
  sessionSizeFor,
  type AssessmentItem,
  type ConsentRecord,
  type ExamLevel,
  type ItemSummary,
  type LearnerProfile,
  type SessionBlockKind,
  type SessionConceptEvidence,
  type SessionLearnerModel,
  type SessionCandidate,
} from '@loqua/core';
import { dailyBacklogCap } from '@loqua/core/srs';

import type { AccountRepository } from '../../repos/account.js';
import type { AssessmentStore } from '../../repos/assessment.js';
import type { ConceptStateRecord } from '@loqua/db-postgres';

import type { SessionItemRecord, SessionRecord, SessionStore } from '../../repos/session.js';
import { loadCurriculumPlan } from '../curriculum.js';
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
  item: Pick<ItemSummary, 'answerMode'>,
  consents: readonly ConsentRecord[],
  aiConfigured: boolean,
): boolean {
  if (item.answerMode === 'write') return aiConfigured && canProcessAi(consents);
  if (item.answerMode === 'speak') return aiConfigured && canUseVoice(consents);
  return true;
}

async function loadSkillThetas(
  deps: SessionDeps,
  userId: string,
  bank: readonly ItemSummary[],
): Promise<Record<string, number>> {
  const skillIds = [...new Set(bank.map((item) => item.skillId))];
  const states = await Promise.all(
    skillIds.map((skillId) => deps.sessions.getSkillState(userId, skillId)),
  );
  return Object.fromEntries(states.flatMap((state) => (state ? [[state.skillId, state.theta]] : [])));
}

async function buildLearnerModel(
  deps: SessionDeps,
  userId: string,
  bank: readonly ItemSummary[],
  conceptStates: readonly ConceptStateRecord[],
): Promise<SessionLearnerModel> {
  const [skillThetas, seenItemIds] = await Promise.all([
    loadSkillThetas(deps, userId, bank),
    deps.sessions.listAttemptedItemIds(userId),
  ]);
  const thetas = Object.values(skillThetas);
  const conceptMastery: Record<string, SessionConceptEvidence> = {};
  for (const state of conceptStates) {
    conceptMastery[state.conceptId] = { mastery: state.mastery, evidence: state.evidenceCount };
  }
  return {
    skillThetas,
    // Skills never measured start from the learner's average level (B1 centre when unknown).
    defaultTheta:
      thetas.length > 0 ? thetas.reduce((sum, theta) => sum + theta, 0) / thetas.length : 0,
    conceptMastery,
    seenItemIds,
    rotationSeed: `${userId}:${deps.now().toISOString().slice(0, 10)}`,
  };
}

/** The texts of the items of one session. */
export async function loadItems(
  deps: SessionDeps,
  userId: string,
  sessionItems: readonly { readonly itemId: string }[],
): Promise<Map<string, AssessmentItem>> {
  const items = await deps.assessments.getItems(
    userId,
    sessionItems.map((item) => item.itemId),
  );
  return new Map(items.map((item) => [item.id, item]));
}

async function resumeSession(
  deps: SessionDeps,
  userId: string,
  session: SessionRecord,
): Promise<LoadedSession> {
  const items = await deps.sessions.listSessionItems(userId, session.id);
  return { session, items, itemsById: await loadItems(deps, userId, items) };
}

export async function ensureSession(
  deps: SessionDeps,
  userId: string,
  profile: LearnerProfile,
  consents: readonly ConsentRecord[] = [],
): Promise<LoadedSession | null> {
  const { id: profileId, targetLang, dailyMinutes } = profile;
  const active = await deps.sessions.findActiveSession(userId, profileId);
  if (active) return resumeSession(deps, userId, active);

  const bank = await deps.assessments.listItemSummaries(userId, targetLang);
  const summaries = new Map(bank.map((item) => [item.id, item]));
  const servable = (item: ItemSummary): boolean =>
    canServeItem(item, consents, deps.ai !== undefined);
  const dueLimit = dailyBacklogCap(dailyMinutes);
  const dueCards = await deps.sessions.listDueSrsCards(userId, profileId, deps.now(), dueLimit);
  const candidates: SessionCandidate[] = [];
  for (const card of dueCards) {
    const item = summaries.get(card.sourceId);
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
  for (const item of bank) {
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

  const [conceptStates, curriculum] = await Promise.all([
    deps.sessions.listConceptStates(userId),
    loadCurriculumPlan(deps, userId, profile),
  ]);
  const today = curriculum.days[0];
  const knownConceptIds = conceptStates
    .filter((state) => state.mastery >= 0.85)
    .map((state) => state.conceptId);
  const learner = await buildLearnerModel(deps, userId, bank, conceptStates);
  const plan = buildDailySession({
    candidates,
    knownConceptIds,
    now: deps.now(),
    size: sessionSizeFor(dailyMinutes),
    learner,
    ...(today ? { focus: { skill: today.focusSkill, conceptIds: today.conceptIds } } : {}),
  });
  if (plan.items.length === 0) return null;

  return createSession(
    deps,
    { userId, profileId, targetLang, kind: 'lesson' },
    plan.items.map((item) => ({
      itemId: item.itemId,
      block: item.block,
      rationale: item.rationale,
      sourceType: item.sourceType,
    })),
  );
}

export type ErrorPracticeResult =
  | { readonly ok: true; readonly loaded: LoadedSession }
  | { readonly ok: false; readonly reason: 'no_errors' | 'no_items' };

/** A short session on the learner's recurring errors; one left halfway is resumed. */
export async function startErrorPractice(
  deps: SessionDeps,
  userId: string,
  profile: LearnerProfile,
  consents: readonly ConsentRecord[],
): Promise<ErrorPracticeResult> {
  const active = await deps.sessions.findActiveSession(userId, profile.id);
  if (active?.kind === 'micro') {
    return { ok: true, loaded: await resumeSession(deps, userId, active) };
  }
  const since = new Date(deps.now().getTime() - ERROR_PRACTICE_DAYS * 86_400_000).toISOString();
  const errors = await deps.sessions.listErrorEventsSince(userId, since);
  if (errors.length === 0) return { ok: false, reason: 'no_errors' };

  const bank = await deps.assessments.listItemSummaries(userId, profile.targetLang);
  const [skillThetas, seenItemIds] = await Promise.all([
    loadSkillThetas(deps, userId, bank),
    deps.sessions.listAttemptedItemIds(userId),
  ]);
  const chosen = buildErrorPractice({
    errors,
    candidates: bank.filter((item) => canServeItem(item, consents, deps.ai !== undefined)),
    seenItemIds: new Set(seenItemIds),
    skillThetas,
  });
  if (chosen.length === 0) return { ok: false, reason: 'no_items' };
  const loaded = await createSession(
    deps,
    { userId, profileId: profile.id, targetLang: profile.targetLang, kind: 'micro' },
    chosen.map((item) => ({
      itemId: item.id,
      block: 'review',
      rationale: 'error_drill',
      sourceType: 'foundation',
    })),
  );
  return loaded ? { ok: true, loaded } : { ok: false, reason: 'no_items' };
}

/** Every request starts a new exam: an interrupted one is not resumed, as with a paper exam. */
export async function startExam(
  deps: SessionDeps,
  userId: string,
  profileId: string,
  targetLang: string,
  level: ExamLevel,
  consents: readonly ConsentRecord[],
): Promise<LoadedSession | null> {
  // Questions on the same passage are kept together, so the exam needs the texts of the bank.
  const [bank, seenItemIds] = await Promise.all([
    deps.assessments.listApprovedItems(userId, targetLang),
    deps.sessions.listAttemptedItemIds(userId),
  ]);
  const exam = buildExam({
    items: bank.filter((item) => canServeItem(item, consents, deps.ai !== undefined)),
    level,
    seenItemIds,
    seed: `${userId}:${deps.now().toISOString()}`,
  });
  if (exam.length === 0) return null;
  return createSession(
    deps,
    { userId, profileId, targetLang, kind: 'assessment' },
    exam.map((item) => ({
      itemId: item.id,
      block: isProductionMode(item.answerMode) ? 'production' : 'input',
      rationale: 'exam',
      sourceType: 'foundation',
    })),
  );
}

interface PlannedItem {
  readonly itemId: string;
  readonly block: SessionBlockKind;
  readonly rationale: string;
  readonly sourceType: string;
}

async function createSession(
  deps: SessionDeps,
  owner: Pick<SessionRecord, 'userId' | 'profileId' | 'targetLang' | 'kind'>,
  chosen: readonly PlannedItem[],
): Promise<LoadedSession | null> {
  const itemsById = await loadItems(deps, owner.userId, chosen);
  // An item whose stored text is not valid must not block the session.
  const planned = chosen.filter((item) => itemsById.has(item.itemId));
  if (planned.length === 0) return null;
  const timestamp = deps.now().toISOString();
  const session: SessionRecord = {
    id: generateUuidV7(),
    ...owner,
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
  const sessionItems: SessionItemRecord[] = planned.map((item, index) => ({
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
  const inserted = await deps.sessions.addSessionItems(owner.userId, session.id, sessionItems);
  return { session, items: inserted, itemsById };
}
