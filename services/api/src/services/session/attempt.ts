import { conceptsForTopic, errorTopic } from '@loqua/content';
import {
  CEFR_THETA_CENTERS,
  ERROR_WINDOW_DAYS,
  applyAttempt,
  buildErrorPractice,
  createConceptState,
  generateUuidV7,
  countWords,
  decayedSe,
  isCefrLevel,
  isProductionMode,
  masteryFromTheta,
  selectDrillItem,
  shouldTriggerErrorDrill,
  xpForAttempt,
  type SessionAttemptResponse,
  type SessionView,
} from '@loqua/core';
import {
  createSrsCard,
  isTypedAnswerCorrect,
  ratingForAttempt,
  reviewSrsCard,
  type SrsRating,
} from '@loqua/core/srs';
import type { ConceptStateRecord } from '@loqua/db-postgres';

import type {
  ErrorEventRecord,
  SessionItemRecord,
  SessionRecord,
  SrsReviewRecord,
  XpEventRecord,
} from '../../repos/session.js';
import { canServeItem, loadItems, type SessionDeps } from './planning.js';
import { promoteAfterLesson } from './promotion.js';
import { gradeProduction, type ProductionGrade } from './production.js';
import { toCoreCard, toSrsCardRecord } from './srs.js';
import { currentView } from './view.js';

export interface SessionAttemptInput {
  readonly sessionItemId: string;
  readonly optionId?: string;
  readonly text?: string;
  readonly audioBase64?: string;
  readonly latencyMs?: number;
  readonly hintUsed?: boolean;
}

export interface SessionAttemptSuccess {
  readonly ok: true;
  readonly response: SessionAttemptResponse;
}

export interface SessionAttemptFailure {
  readonly ok: false;
  readonly status: 400 | 402 | 403 | 404 | 409 | 422 | 502 | 503;
  readonly code: string;
  readonly message: string;
}

export type SessionAttemptResult = SessionAttemptSuccess | SessionAttemptFailure;

export async function recordSessionAttempt(
  deps: SessionDeps,
  userId: string,
  sessionId: string,
  input: SessionAttemptInput,
): Promise<SessionAttemptResult> {
  const session = await deps.sessions.getSession(userId, sessionId);
  if (!session) {
    return { ok: false, status: 404, code: 'not_found', message: 'Session not found' };
  }
  if (session.status === 'completed' || session.status === 'abandoned') {
    return {
      ok: false,
      status: 409,
      code: 'session_finished',
      message: 'Session is already finished',
    };
  }

  const snapshot = await deps.account.getLearner(userId);
  if (!snapshot.profile) {
    return {
      ok: false,
      status: 409,
      code: 'profile_required',
      message: 'Complete onboarding first',
    };
  }

  const items = await deps.sessions.listSessionItems(userId, session.id);
  const sessionItem = items.find((item) => item.id === input.sessionItemId);
  if (!sessionItem || sessionItem.status !== 'pending') {
    return {
      ok: false,
      status: 409,
      code: 'stale_item',
      message: 'This is not a pending session item',
    };
  }
  const itemsById = await loadItems(
    deps,
    userId,
    items.filter((entry) => entry.status === 'pending'),
  );
  const item = itemsById.get(sessionItem.itemId);
  if (!item) {
    return {
      ok: false,
      status: 503,
      code: 'content_unavailable',
      message: 'Session item is unavailable',
    };
  }

  const answerMode = item.answerMode ?? 'mcq';
  let production: ProductionGrade | null = null;
  if (isProductionMode(answerMode)) {
    const graded = await gradeProduction(
      deps,
      userId,
      item,
      answerMode,
      {
        ...(input.text !== undefined ? { text: input.text } : {}),
        ...(input.audioBase64 !== undefined ? { audioBase64: input.audioBase64 } : {}),
      },
      snapshot.profile,
      snapshot.consents,
    );
    if (!graded.ok) return graded;
    production = graded.grade;
  }
  const correct = production
    ? production.correct
    : answerMode === 'mcq'
      ? input.optionId === item.correctOptionId
      : input.text !== undefined &&
        isTypedAnswerCorrect(item, input.text);
  const score = production ? production.feedback.score : correct ? 1 : 0;
  const topCorrection = production?.topCorrection ?? null;
  const now = deps.now();
  const timestamp = now.toISOString();
  const skill = await deps.sessions.getSkillState(userId, item.skillId);
  const concept = await deps.sessions.getConceptState(userId, item.conceptId);
  const estimate = snapshot.profile.proficiencyEstimate;
  const outcome = applyAttempt({
    skill: {
      theta: skill?.theta ?? (isCefrLevel(estimate) ? CEFR_THETA_CENTERS[estimate] : 0),
      se: skill ? decayedSe(skill.se, skill.lastSeenAt, now) : 1,
      nObs: skill?.nObs ?? 0,
    },
    concept: concept
      ? {
          conceptId: concept.conceptId,
          mastery: concept.mastery,
          evidenceCount: concept.evidenceCount,
          lastErrorAt: null,
          lastSeenAt: concept.lastSeenAt,
        }
      : createConceptState(item.conceptId),
    difficultyB: item.difficultyB,
    correct,
    now,
  });

  const skillState = {
    userId,
    skillId: item.skillId,
    theta: outcome.skill.theta,
    se: outcome.skill.se,
    nObs: outcome.skill.nObs,
    mastery: masteryFromTheta(outcome.skill.theta),
    lastSeenAt: timestamp,
    createdAt: skill?.createdAt ?? timestamp,
    updatedAt: timestamp,
  };
  const conceptState: ConceptStateRecord & { lastErrorAt: string | null } = {
    userId,
    conceptId: outcome.concept.conceptId,
    mastery: outcome.concept.mastery,
    evidenceCount: outcome.concept.evidenceCount,
    lastSeenAt: outcome.concept.lastSeenAt ?? timestamp,
    createdAt: concept?.createdAt ?? timestamp,
    updatedAt: timestamp,
    lastErrorAt: outcome.concept.lastErrorAt,
  };

  const since = new Date(now.getTime() - ERROR_WINDOW_DAYS * 86_400_000).toISOString();
  // A mistake in a conversation and one in an exercise on the same rule count together.
  const topic = errorTopic({
    ruleId: topCorrection?.ruleId ?? null,
    errorType: item.conceptId,
  });
  const previousErrors = correct
    ? 0
    : (await deps.sessions.listErrorEventsSince(userId, since)).filter(
        (event) => errorTopic(event) === topic,
      ).length;
  const errorEvent: ErrorEventRecord | null = correct
    ? null
    : {
        id: generateUuidV7(),
        userId,
        sessionId: session.id,
        source: 'exercise',
        span: production
          ? (topCorrection?.span ?? item.prompt.slice(0, 400))
          : (input.text ??
            item.options.find((option) => option.id === input.optionId)?.text ??
            item.prompt),
        errorType: topCorrection?.errorType ?? item.conceptId,
        ruleId: topCorrection?.ruleId ?? null,
        severity: topCorrection?.severity ?? 'medium',
        confidence: topCorrection?.confidence ?? 1,
        shownToUser: true,
        status: 'open',
        resolvedAt: null,
        createdAt: timestamp,
      };

  const xpEvent: XpEventRecord | null = correct
    ? {
        id: generateUuidV7(),
        userId,
        profileId: session.profileId,
        amount: xpForAttempt({
          correct,
          difficultyB: item.difficultyB,
          hintUsed: input.hintUsed ?? false,
        }),
        reason: 'correct_attempt',
        sourceType: 'item',
        sourceId: item.id,
        createdAt: timestamp,
      }
    : null;
  const rating: SrsRating = ratingForAttempt({
    correct,
    hintUsed: input.hintUsed ?? false,
    latencyMs: input.latencyMs ?? 0,
    p90LatencyMs: 4_000,
  });
  const cardType = answerMode === 'mcq' ? 'recognition' : 'production';
  const findCard = (type: 'recognition' | 'production') =>
    deps.sessions.findSrsCard(userId, session.profileId, 'item', item.id, type);
  const [existingCard, strayCard] = await Promise.all([
    findCard(cardType),
    findCard(cardType === 'recognition' ? 'production' : 'recognition'),
  ]);
  const baseCard =
    (existingCard ? toCoreCard(existingCard) : null) ??
    createSrsCard({ cardType, now, id: generateUuidV7() });
  const reviewed = reviewSrsCard({ card: baseCard, rating, now });
  const srsCard = toSrsCardRecord(
    reviewed.card,
    userId,
    session.profileId,
    item.id,
    cardType,
    timestamp,
    existingCard?.createdAt ?? timestamp,
  );
  const srsReview: SrsReviewRecord = {
    id: generateUuidV7(),
    cardId: reviewed.card.id,
    userId,
    rating,
    reviewedAt: timestamp,
    elapsedDays: reviewed.review.elapsedDays,
    scheduledDays: reviewed.review.scheduledDays,
    durationMs: input.latencyMs ?? 0,
    createdAt: timestamp,
  };

  await deps.sessions.recordAttempt({
    attempt: {
      id: generateUuidV7(),
      userId,
      itemId: item.id,
      sessionId: session.id,
      sessionItemId: sessionItem.id,
      correct,
      score,
      latencyMs: input.latencyMs ?? 0,
      hintUsed: input.hintUsed ?? false,
      // Free answers and transcripts are not kept in append-only attempts (retention policy).
      response: production
        ? { mode: answerMode, words: countWords(production.responseText) }
        : {
            ...(input.optionId ? { optionId: input.optionId } : {}),
            ...(input.text ? { text: input.text } : {}),
          },
      createdAt: timestamp,
    },
    sessionItemId: sessionItem.id,
    sessionItemStatus: 'answered',
    sessionItemAnsweredAt: timestamp,
    skillState,
    conceptState,
    srsCard,
    srsReview,
    errorEvent,
    xpEvent,
  });

  // Older conversation reports scheduled some questions under the other type: answering never
  // moved those cards, which stayed due every day.
  if (strayCard && !strayCard.suspended) {
    await deps.sessions.upsertSrsCard({ ...strayCard, suspended: true, updatedAt: timestamp });
  }

  let updatedItems: readonly SessionItemRecord[] = items.map((entry) =>
    entry.id === sessionItem.id ? { ...entry, status: 'answered' as const } : entry,
  );

  if (!correct && session.kind !== 'assessment' && shouldTriggerErrorDrill(previousErrors)) {
    const used = new Set(updatedItems.map((entry) => entry.itemId));
    const bank = await deps.assessments.listItemSummaries(userId, session.targetLang);
    const servable = bank.filter((candidate) =>
      canServeItem(candidate, snapshot.consents, deps.ai !== undefined),
    );
    const [related] = buildErrorPractice({
      topics: [{ conceptIds: [...conceptsForTopic(topic), item.conceptId] }],
      candidates: servable.filter(
        (candidate) => !used.has(candidate.id) && !isProductionMode(candidate.answerMode),
      ),
      seenItemIds: new Set(await deps.sessions.listAttemptedItemIds(userId)),
      skillThetas: { [item.skillId]: outcome.skill.theta },
    });
    const drill = related ? { itemId: related.id } : selectDrillItem(
      servable.map((candidate) => ({
        itemId: candidate.id,
        skill: candidate.skill,
        conceptId: candidate.conceptId,
      })),
      used,
      item.id,
      item.skill,
      item.conceptId,
    );
    const drillItems = drill ? await loadItems(deps, userId, [drill]) : null;
    if (drill && drillItems?.has(drill.itemId)) {
      for (const [id, loaded] of drillItems) itemsById.set(id, loaded);
      const inserted = await deps.sessions.addSessionItems(userId, session.id, [
        {
          id: generateUuidV7(),
          sessionId: session.id,
          itemId: drill.itemId,
          block: 'review',
          sortOrder: updatedItems.length,
          rationaleCode: 'error_drill',
          rationale: { sourceType: 'foundation', triggerConceptId: item.conceptId, topic },
          status: 'pending',
          servedAt: null,
          answeredAt: null,
          createdAt: timestamp,
        },
      ]);
      updatedItems = [...updatedItems, ...inserted];
    }
  }
  const finished = updatedItems.every((entry) => entry.status !== 'pending');
  const updatedSession: SessionRecord = finished
    ? {
        ...session,
        status: 'completed',
        endedAt: timestamp,
        updatedAt: timestamp,
        turns: session.turns + 1,
      }
    : { ...session, status: 'in_progress', updatedAt: timestamp, turns: session.turns + 1 };
  await deps.sessions.updateSession(updatedSession);
  const promotedTo =
    finished && session.kind === 'lesson'
      ? await promoteAfterLesson(deps, snapshot.profile, items)
      : null;

  return {
    ok: true,
    response: {
      session: currentView(updatedSession, updatedItems, itemsById),
      feedback: {
        correct,
        correctOptionId: item.correctOptionId,
        correctAnswer:
          item.options.find((option) => option.id === item.correctOptionId)?.text ?? null,
        explanation: item.explanation,
      },
      ...(production ? { production: production.feedback } : {}),
      ...(promotedTo ? { promotedTo } : {}),
    },
  };
}

export type SkipSessionItemResult =
  { readonly ok: true; readonly session: SessionView } | SessionAttemptFailure;

// Skipping leaves no attempt, so learner-model, SRS, XP and accuracy stats are untouched.
export async function skipSessionItem(
  deps: SessionDeps,
  userId: string,
  sessionId: string,
  sessionItemId: string,
): Promise<SkipSessionItemResult> {
  const session = await deps.sessions.getSession(userId, sessionId);
  if (!session) {
    return { ok: false, status: 404, code: 'not_found', message: 'Session not found' };
  }
  if (session.status === 'completed' || session.status === 'abandoned') {
    return {
      ok: false,
      status: 409,
      code: 'session_finished',
      message: 'Session is already finished',
    };
  }
  const items = await deps.sessions.listSessionItems(userId, session.id);
  const target = items.find((entry) => entry.id === sessionItemId);
  if (!target || target.status !== 'pending') {
    return {
      ok: false,
      status: 409,
      code: 'stale_item',
      message: 'This is not a pending session item',
    };
  }
  const timestamp = deps.now().toISOString();
  await deps.sessions.skipSessionItem(userId, target.id, timestamp);
  const updatedItems = items.map((entry) =>
    entry.id === target.id ? { ...entry, status: 'skipped' as const } : entry,
  );
  const finished = updatedItems.every((entry) => entry.status !== 'pending');
  const updatedSession: SessionRecord = finished
    ? { ...session, status: 'completed', endedAt: timestamp, updatedAt: timestamp }
    : { ...session, status: 'in_progress', updatedAt: timestamp };
  await deps.sessions.updateSession(updatedSession);
  const itemsById = await loadItems(
    deps,
    userId,
    updatedItems.filter((entry) => entry.status === 'pending'),
  );
  return { ok: true, session: currentView(updatedSession, updatedItems, itemsById) };
}
