import { z } from 'zod';

import { tokenizeText } from './glossary.js';
import { rankBySeed } from './presentation-order.js';

/** Phrases in one practice; the others stay due. */
export const PHRASE_PRACTICE_SIZE = 10;

const GAP = '___';
const MIN_GAP_LETTERS = 3;

export const phraseExerciseSchema = z.object({
  id: z.string().min(1),
  /** The whole phrase: it is read aloud, and shown after the answer. */
  text: z.string().min(1),
  /** The phrase with one word missing. */
  sentence: z.string().min(1),
});

export type PhraseExercise = z.infer<typeof phraseExerciseSchema>;

export const phraseReviewSchema = z.object({
  correct: z.boolean(),
  answer: z.string().min(1),
  dueAt: z.string().min(1),
});

export type PhraseReview = z.infer<typeof phraseReviewSchema>;

export interface PhraseGap {
  readonly sentence: string;
  readonly answer: string;
}

/**
 * Hides one word of a phrase; another one at each review, always the same for the same review.
 * Null when the text has no word that appears just once.
 */
export function buildPhraseGap(text: string, id: string, reps: number): PhraseGap | null {
  const tokens = tokenizeText(text);
  const words = tokens.filter(
    (token) =>
      token.isWord &&
      tokens.filter((other) => other.text.toLowerCase() === token.text.toLowerCase()).length === 1,
  );
  const long = words.filter((token) => token.text.length >= MIN_GAP_LETTERS);
  const ranked = rankBySeed(long.length > 0 ? long : words, id);
  const hidden = ranked[reps % Math.max(1, ranked.length)];
  if (!hidden) return null;
  return {
    sentence: tokens.map((token) => (token === hidden ? GAP : token.text)).join(''),
    answer: hidden.text,
  };
}

export interface PhraseCardState {
  readonly phraseId: string;
  readonly reps: number;
  readonly dueAt: string;
  readonly suspended: boolean;
  readonly reviewedToday: boolean;
}

/** Phrases to practise now: those due first, then those never practised, oldest first. */
export function planPhrases(input: {
  readonly phrases: readonly {
    readonly id: string;
    readonly text: string;
    readonly createdAt: string;
  }[];
  readonly cards: readonly PhraseCardState[];
  readonly now: Date;
}): readonly PhraseExercise[] {
  const now = input.now.toISOString();
  const cards = new Map(input.cards.map((card) => [card.phraseId, card]));
  return input.phrases
    .flatMap((phrase) => {
      const card = cards.get(phrase.id);
      if (card && (card.suspended || card.reviewedToday || card.dueAt > now)) return [];
      const gap = buildPhraseGap(phrase.text, phrase.id, card?.reps ?? 0);
      if (!gap) return [];
      const known = card !== undefined && card.reps > 0;
      return [
        {
          order: `${known ? 0 : 1}|${known ? card.dueAt : phrase.createdAt}|${phrase.id}`,
          exercise: { id: phrase.id, text: phrase.text, sentence: gap.sentence },
        },
      ];
    })
    .sort((a, b) => a.order.localeCompare(b.order))
    .slice(0, PHRASE_PRACTICE_SIZE)
    .map((entry) => entry.exercise);
}
