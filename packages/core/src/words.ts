import { z } from 'zod';

import { lookUpWord, tokenizeText, type Glossary, type GlossarySense } from './glossary.js';
import { rankBySeed } from './presentation-order.js';
import type { CefrLevel } from './skills.js';

/** How well a word is known: never met, met recently, or coming back after days. */
export const WORD_STAGES = ['new', 'learning', 'review'] as const;

export type WordStage = (typeof WORD_STAGES)[number];

export const plannedWordSchema = z.object({
  word: z.string().min(1).max(60),
  stage: z.enum(WORD_STAGES),
  reps: z.number().int().nonnegative(),
});

export type PlannedWord = z.infer<typeof plannedWordSchema>;

export const wordPlanSchema = z.object({
  words: z.array(plannedWordSchema),
  /** Words that already come back after days, out of the whole path. */
  learned: z.number().int().nonnegative(),
  started: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});

export type WordPlan = z.infer<typeof wordPlanSchema>;

export interface WordCardState {
  readonly word: string;
  readonly state: 'new' | 'learning' | 'review' | 'relearning';
  readonly reps: number;
  readonly dueAt: string;
  readonly suspended: boolean;
  /** The learner met the word today, so it uses up a place among today's new words. */
  readonly startedToday: boolean;
  /** Already answered today: the practice repeats mistakes itself, so it is not asked again. */
  readonly reviewedToday: boolean;
}

export const MAX_WORD_REVIEWS = 30;
const MIN_NEW_WORDS = 3;
const MAX_NEW_WORDS = 12;
const MINUTES_PER_NEW_WORD = 3;

export function newWordsPerDay(dailyMinutes: number): number {
  const wanted = Math.round(dailyMinutes / MINUTES_PER_NEW_WORD);
  return Math.min(MAX_NEW_WORDS, Math.max(MIN_NEW_WORDS, wanted));
}

/** Share of the path, ordered by frequency, that a learner of this level most likely knows. */
const KNOWN_SHARE: Readonly<Record<CefrLevel, number>> = {
  A1: 0,
  A2: 0.25,
  B1: 0.45,
  B2: 0.65,
  C1: 0.85,
};

export interface WordPlanInput {
  /** The whole path, most frequent word first. */
  readonly path: readonly string[];
  readonly cards: readonly WordCardState[];
  /** Words the learner chose to save: they come before the path. */
  readonly saved: readonly string[];
  readonly level: CefrLevel;
  readonly dailyMinutes: number;
  readonly now: Date;
}

/**
 * Today's words: first those due, then a few new ones. New words start where the learner's level
 * suggests; the easier ones skipped at the start come at the end of the path.
 */
export function planWords(input: WordPlanInput): WordPlan {
  const now = input.now.toISOString();
  const due = input.cards
    .filter((card) => !card.suspended && !card.reviewedToday && card.dueAt <= now)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    .slice(0, MAX_WORD_REVIEWS);
  const met = new Set(input.cards.map((card) => card.word));
  const startedToday = input.cards.filter((card) => card.startedToday).length;
  const places = Math.max(0, newWordsPerDay(input.dailyMinutes) - startedToday);
  const start = Math.floor(input.path.length * KNOWN_SHARE[input.level]);
  const queue = [...input.saved, ...input.path.slice(start), ...input.path.slice(0, start)];
  const fresh = [...new Set(queue)].filter((word) => !met.has(word)).slice(0, places);
  return {
    words: [
      ...due.map((card) => ({
        word: card.word,
        stage: card.state === 'review' ? ('review' as const) : ('learning' as const),
        reps: card.reps,
      })),
      ...fresh.map((word) => ({ word, stage: 'new' as const, reps: 0 })),
    ],
    learned: input.cards.filter((card) => card.state === 'review').length,
    started: input.cards.length,
    total: new Set([...input.path, ...met]).size,
  };
}

/** meaning: pick the word for a meaning; gap: pick it in a sentence; listen: pick the meaning of
 * the word heard; recall: type it. */
export type WordExerciseKind = 'meaning' | 'gap' | 'listen' | 'recall';

export interface WordOption {
  readonly word: string;
  readonly translation: string;
}

export interface WordExercise {
  readonly word: string;
  readonly kind: WordExerciseKind;
  readonly sense: GlossarySense;
  /** The example with the word replaced by a gap; only for `gap`. */
  readonly sentence: string | null;
  /** The definition, without the word itself in it. */
  readonly clue: string;
  /** Choices, right one included; empty when the word is typed. */
  readonly options: readonly WordOption[];
}

const GAP = '___';
const DISTRACTORS = 3;

/** Hides the word and its forms, so the definition never gives the answer away. */
function hideWord(text: string, word: string, glossary: Glossary, targetLang: string): string {
  return tokenizeText(text)
    .map((token) =>
      token.isWord &&
      (token.text.toLowerCase() === word ||
        lookUpWord(glossary, token.text, targetLang).some((entry) => entry.word === word))
        ? GAP
        : token.text,
    )
    .join('');
}

function gapSentence(example: string, word: string): string | null {
  const tokens = tokenizeText(example);
  const matches = tokens.filter((token) => token.isWord && token.text.toLowerCase() === word);
  if (matches.length !== 1) return null;
  return tokens.map((token) => (token === matches[0] ? GAP : token.text)).join('');
}

function meanings(senses: readonly GlossarySense[]): ReadonlySet<string> {
  return new Set(
    senses.flatMap((sense) =>
      sense.translation
        .split(/[,;(/)]/)
        .map((part) => part.trim().toLowerCase())
        .filter(Boolean),
    ),
  );
}

/** Wrong options: same part of speech when possible, similar frequency, and no meaning in common. */
function distractors(
  glossary: Glossary,
  word: string,
  sense: GlossarySense,
  path: readonly string[],
  seed: string,
): readonly string[] {
  const own = meanings(glossary.entries[word] ?? [sense]);
  const position = Math.max(0, path.indexOf(word));
  const usable = (candidate: string) =>
    candidate !== word &&
    ![...meanings(glossary.entries[candidate] ?? [])].some((meaning) => own.has(meaning));
  const samePart = (candidate: string) => glossary.entries[candidate]?.[0]?.pos === sense.pos;
  const near = (radius: number) =>
    path.slice(Math.max(0, position - radius), position + radius).filter(usable);

  for (const radius of [150, 600, path.length]) {
    const fitting = near(radius).filter(samePart);
    if (fitting.length >= DISTRACTORS) return rankBySeed(fitting, seed).slice(0, DISTRACTORS);
  }
  // Few words are used like "like" or "past": any near word is better than fewer choices.
  return rankBySeed(near(150), seed).slice(0, DISTRACTORS);
}

function wantedKind(stage: WordStage, step: number): WordExerciseKind {
  if (stage === 'new') return step === 0 ? 'meaning' : 'gap';
  const turns: readonly WordExerciseKind[] =
    stage === 'learning' ? ['gap', 'listen', 'recall'] : ['recall', 'gap', 'recall', 'listen'];
  return turns[step % turns.length] ?? 'recall';
}

export interface WordExerciseInput {
  readonly glossary: Glossary;
  readonly targetLang: string;
  readonly path: readonly string[];
  readonly planned: PlannedWord;
  /** How many times the word already came up in this practice. */
  readonly round: number;
  readonly seed: string;
}

/** Builds the next exercise for a word from its dictionary entry, harder as the word settles. */
export function buildWordExercise(input: WordExerciseInput): WordExercise | null {
  const { glossary, planned } = input;
  const senses = Object.hasOwn(glossary.entries, planned.word)
    ? glossary.entries[planned.word]
    : undefined;
  const step = planned.stage === 'new' ? input.round : planned.reps + input.round;
  const sense = senses?.[planned.stage === 'review' ? planned.reps % senses.length : 0];
  if (!sense) return null;
  const wanted = wantedKind(planned.stage, step);
  const sentence = wanted === 'gap' ? gapSentence(sense.example, planned.word) : null;
  const kind = wanted === 'gap' && sentence === null ? 'meaning' : wanted;
  const seed = `${input.seed}:${planned.word}:${step}`;
  const wrong =
    kind === 'recall' ? [] : distractors(glossary, planned.word, sense, input.path, seed);
  return {
    word: planned.word,
    kind,
    sense,
    sentence,
    clue: hideWord(sense.definition, planned.word, glossary, input.targetLang),
    options:
      kind === 'recall'
        ? []
        : rankBySeed([planned.word, ...wrong], `${seed}:order`).map((word) => ({
            word,
            translation:
              word === planned.word
                ? sense.translation
                : (glossary.entries[word]?.[0]?.translation ?? word),
          })),
  };
}

export function isWordAnswerCorrect(word: string, answer: string): boolean {
  const clean = (value: string) =>
    value.normalize('NFKC').replaceAll('’', "'").replace(/\s+/g, ' ').trim().toLowerCase();
  return clean(answer) === clean(word);
}

/** A spelling variant or form of the word counts as the word itself: "favorite", "favourite". */
export function canonicalWordAnswer(
  glossary: Glossary,
  word: string,
  answer: string,
  targetLang: string,
): string {
  const variant = Object.hasOwn(glossary.forms, answer.trim().toLowerCase());
  const known = lookUpWord(glossary, answer.trim(), targetLang);
  return variant && known[0]?.word === word ? word : answer;
}
