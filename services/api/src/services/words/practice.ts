import { isPractisableWord, wordPath } from '@loqua/content';
import {
  dayKey,
  generateUuidV7,
  isWordAnswerCorrect,
  planWords,
  type LearnerProfile,
  type WordPlan,
} from '@loqua/core';
import { createSrsCard, ratingForAttempt, reviewSrsCard, type SrsRating } from '@loqua/core/srs';

import type { AccountRepository } from '../../repos/account.js';
import type { AssessmentStore } from '../../repos/assessment.js';
import type { SessionStore, SrsCardRecord } from '../../repos/session.js';
import { resolveLevel } from '../learner-level.js';
import { toCoreCard, toSrsCardRecord } from '../session/srs.js';

export interface WordServiceDeps {
  readonly account: AccountRepository;
  readonly assessments: AssessmentStore;
  readonly sessions: SessionStore;
  readonly now: () => Date;
}

export interface WordReviewInput {
  readonly word: string;
  /** The learner says the word is already known; only for words never practised. */
  readonly known: boolean;
  readonly answer: string;
  readonly hintUsed: boolean;
  readonly latencyMs: number;
}

export interface WordReviewResult {
  readonly word: string;
  readonly correct: boolean;
  readonly dueAt: string;
}

const CARD_TYPE = 'production';
const WORD_XP = 5;
const SLOW_ANSWER_MS = 8_000;
const FIRST_MEETING_BEST_RATING: SrsRating = 2;

/** Only an "I know it" settles a word at its first review; it does not count as a new word. */
function wasAlreadyKnown(card: SrsCardRecord): boolean {
  return card.reps === 1 && card.state === 'review';
}

function wasReviewedOn(card: SrsCardRecord, day: string, timezone: string): boolean {
  return card.lastReviewAt !== null && dayKey(new Date(card.lastReviewAt), timezone) === day;
}

export async function loadWordPlan(
  deps: WordServiceDeps,
  userId: string,
  profile: LearnerProfile,
): Promise<WordPlan> {
  const now = deps.now();
  const [cards, phrases, level] = await Promise.all([
    deps.sessions.listCards(userId, profile.id, 'word'),
    deps.account.listSavedPhrases(userId, profile.id),
    resolveLevel(deps, userId, profile),
  ]);
  const today = dayKey(now, profile.timezone);
  return planWords({
    path: wordPath(profile.targetLang),
    cards: cards.map((card) => ({
      word: card.sourceId,
      state: card.state,
      reps: card.reps,
      dueAt: card.dueAt,
      suspended: card.suspended,
      startedToday:
        dayKey(new Date(card.createdAt), profile.timezone) === today && !wasAlreadyKnown(card),
      reviewedToday: wasReviewedOn(card, today, profile.timezone),
    })),
    saved: phrases
      .map((phrase) => phrase.text.trim().toLowerCase())
      .filter((word) => isPractisableWord(profile.targetLang, word)),
    level,
    dailyMinutes: profile.dailyMinutes,
    now,
  });
}

function rate(input: WordReviewInput, correct: boolean, isNew: boolean): SrsRating {
  if (input.known) return 4;
  const rating = ratingForAttempt({
    correct,
    hintUsed: input.hintUsed,
    latencyMs: input.latencyMs,
    p90LatencyMs: SLOW_ANSWER_MS,
  });
  // The meaning was on screen a moment ago: the word comes back tomorrow, not in five days.
  return isNew && rating > FIRST_MEETING_BEST_RATING ? FIRST_MEETING_BEST_RATING : rating;
}

/** Grades the first answer of the day for a word and schedules it; null for unknown words. */
export async function reviewWord(
  deps: WordServiceDeps,
  userId: string,
  profile: LearnerProfile,
  input: WordReviewInput,
): Promise<WordReviewResult | null> {
  if (!isPractisableWord(profile.targetLang, input.word)) return null;
  const now = deps.now();
  const timestamp = now.toISOString();
  const existing = await deps.sessions.findSrsCard(
    userId,
    profile.id,
    'word',
    input.word,
    CARD_TYPE,
  );
  const known = input.known && !existing;
  const correct = known || isWordAnswerCorrect(input.word, input.answer);
  // Only the first answer of the day counts: a repeated request (lost reply, second device) must
  // not move the schedule twice.
  if (
    existing &&
    (existing.dueAt > timestamp ||
      wasReviewedOn(existing, dayKey(now, profile.timezone), profile.timezone))
  ) {
    return { word: input.word, correct, dueAt: existing.dueAt };
  }

  const base =
    (existing ? toCoreCard(existing) : null) ??
    createSrsCard({ cardType: CARD_TYPE, now, id: existing?.id ?? generateUuidV7() });
  const rating = rate({ ...input, known }, correct, !existing);
  const reviewed = reviewSrsCard({ card: base, rating, now });
  const saved = await deps.sessions.upsertSrsCard(
    toSrsCardRecord(
      reviewed.card,
      userId,
      profile.id,
      input.word,
      CARD_TYPE,
      timestamp,
      existing?.createdAt ?? timestamp,
      'word',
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
  if (correct && !known) {
    await deps.sessions.addXpEvent({
      id: generateUuidV7(),
      userId,
      profileId: profile.id,
      amount: WORD_XP,
      reason: 'correct_attempt',
      sourceType: 'word',
      sourceId: `${input.word}:${dayKey(now, profile.timezone)}`,
      createdAt: timestamp,
    });
  }
  return { word: input.word, correct, dueAt: saved.dueAt };
}
