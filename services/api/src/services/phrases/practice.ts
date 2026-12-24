import { isPractisableWord } from '@loqua/content';
import {
  buildPhraseGap,
  dayKey,
  generateUuidV7,
  isWordAnswerCorrect,
  planPhrases,
  type LearnerProfile,
  type PhraseExercise,
  type PhraseReview,
  type SavedPhrase,
} from '@loqua/core';
import { createSrsCard, ratingForAttempt, reviewSrsCard } from '@loqua/core/srs';

import type { AccountRepository } from '../../repos/account.js';
import type { SessionStore, SrsCardRecord } from '../../repos/session.js';
import { toCoreCard, toSrsCardRecord } from '../session/srs.js';

export interface PhraseServiceDeps {
  readonly account: AccountRepository;
  readonly sessions: SessionStore;
  readonly now: () => Date;
}

export interface PhraseReviewInput {
  readonly phraseId: string;
  readonly answer: string;
  readonly hintUsed: boolean;
  readonly latencyMs: number;
}

const CARD_TYPE = 'production';
const SOURCE_TYPE = 'saved_phrase';
const PHRASE_XP = 5;
const SLOW_ANSWER_MS = 12_000;

/** Single words with a dictionary entry are already practised with the essential words. */
async function listPhrases(
  deps: PhraseServiceDeps,
  userId: string,
  profile: LearnerProfile,
): Promise<readonly SavedPhrase[]> {
  const phrases = await deps.account.listSavedPhrases(userId, profile.id);
  return phrases.filter(
    (phrase) =>
      phrase.targetLang === profile.targetLang &&
      !isPractisableWord(profile.targetLang, phrase.text.trim().toLowerCase()),
  );
}

function reviewedToday(card: SrsCardRecord, now: Date, timeZone: string): boolean {
  return (
    card.lastReviewAt !== null &&
    dayKey(new Date(card.lastReviewAt), timeZone) === dayKey(now, timeZone)
  );
}

export async function loadPhrasePractice(
  deps: PhraseServiceDeps,
  userId: string,
  profile: LearnerProfile,
): Promise<readonly PhraseExercise[]> {
  const now = deps.now();
  const [phrases, cards] = await Promise.all([
    listPhrases(deps, userId, profile),
    deps.sessions.listCards(userId, profile.id, SOURCE_TYPE),
  ]);
  return planPhrases({
    phrases,
    cards: cards.map((card) => ({
      phraseId: card.sourceId,
      reps: card.reps,
      dueAt: card.dueAt,
      suspended: card.suspended,
      reviewedToday: reviewedToday(card, now, profile.timezone),
    })),
    now,
  });
}

/** Grades the missing word and schedules the phrase; null when it is not one of the learner's. */
export async function reviewPhrase(
  deps: PhraseServiceDeps,
  userId: string,
  profile: LearnerProfile,
  input: PhraseReviewInput,
): Promise<PhraseReview | null> {
  const phrase = (await listPhrases(deps, userId, profile)).find(
    (entry) => entry.id === input.phraseId,
  );
  if (!phrase) return null;
  const now = deps.now();
  const timestamp = now.toISOString();
  const existing = await deps.sessions.findSrsCard(
    userId,
    profile.id,
    SOURCE_TYPE,
    phrase.id,
    CARD_TYPE,
  );
  // A repeated request must not move the schedule twice; its gap was that of the first answer.
  const repeated =
    existing !== null &&
    existing.reps > 0 &&
    (existing.dueAt > timestamp || reviewedToday(existing, now, profile.timezone));
  const reps = (existing?.reps ?? 0) - (repeated ? 1 : 0);
  const gap = buildPhraseGap(phrase.text, phrase.id, reps);
  if (!gap) return null;
  const correct = isWordAnswerCorrect(gap.answer, input.answer);
  if (repeated) return { correct, answer: gap.answer, dueAt: existing.dueAt };

  const base =
    (existing ? toCoreCard(existing) : null) ??
    createSrsCard({ cardType: CARD_TYPE, now, id: existing?.id ?? generateUuidV7() });
  const rating = ratingForAttempt({
    correct,
    hintUsed: input.hintUsed,
    latencyMs: input.latencyMs,
    p90LatencyMs: SLOW_ANSWER_MS,
  });
  const reviewed = reviewSrsCard({ card: base, rating, now });
  const saved = await deps.sessions.upsertSrsCard(
    toSrsCardRecord(
      reviewed.card,
      userId,
      profile.id,
      phrase.id,
      CARD_TYPE,
      timestamp,
      existing?.createdAt ?? timestamp,
      SOURCE_TYPE,
    ),
  );
  await deps.sessions.recordSrsReview({
    id: generateUuidV7(),
    cardId: saved.id,
    userId,
    rating,
    reviewedAt: timestamp,
    elapsedDays: reviewed.review.elapsedDays,
    scheduledDays: reviewed.review.scheduledDays,
    durationMs: input.latencyMs,
    createdAt: timestamp,
  });
  if (correct) {
    await deps.sessions.addXpEvent({
      id: generateUuidV7(),
      userId,
      profileId: profile.id,
      amount: PHRASE_XP,
      reason: 'correct_attempt',
      sourceType: SOURCE_TYPE,
      sourceId: `${phrase.id}:${dayKey(now, profile.timezone)}`,
      createdAt: timestamp,
    });
  }
  return { correct, answer: gap.answer, dueAt: saved.dueAt };
}
