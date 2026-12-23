import type { PlannedWord } from './words.js';

export interface WordStep {
  readonly planned: PlannedWord;
  /** `meet` presents a new word; `exercise` asks for it. */
  readonly kind: 'meet' | 'exercise';
  /** How many times the word was already asked in this practice; the first answer is graded. */
  readonly round: number;
}

export type WordOutcome = 'met' | 'known' | 'correct' | 'wrong';

/** New words are met a few at a time, so that recalling one takes a small effort. */
const GROUP_SIZE = 3;
/** Other steps between a mistake and the next try. */
const RETRY_DISTANCE = 3;
const NEW_WORD_ROUNDS = [0, 1] as const;

/** Words due come first; then each group of new words is met and asked twice. */
export function buildWordQueue(words: readonly PlannedWord[]): readonly WordStep[] {
  const due = words.filter((planned) => planned.stage !== 'new');
  const fresh = words.filter((planned) => planned.stage === 'new');
  const groups = Array.from({ length: Math.ceil(fresh.length / GROUP_SIZE) }, (_, index) =>
    fresh.slice(index * GROUP_SIZE, (index + 1) * GROUP_SIZE),
  );
  return [
    ...due.map((planned) => ({ planned, kind: 'exercise' as const, round: 0 })),
    ...groups.flatMap((group) => [
      ...group.map((planned) => ({ planned, kind: 'meet' as const, round: 0 })),
      ...NEW_WORD_ROUNDS.flatMap((round) =>
        group.map((planned) => ({ planned, kind: 'exercise' as const, round })),
      ),
    ]),
  ];
}

/** Moves past the first step: a wrong word comes back soon, a known one is not asked again. */
export function advanceWordQueue(
  queue: readonly WordStep[],
  outcome: WordOutcome,
): readonly WordStep[] {
  const [current, ...rest] = queue;
  if (!current) return [];
  const word = current.planned.word;
  if (outcome === 'known') return rest.filter((step) => step.planned.word !== word);
  if (outcome !== 'wrong') return rest;
  // A new word still has a later question waiting: that one is its next try.
  if (rest.some((step) => step.planned.word === word)) return rest;
  const retry: WordStep = { ...current, round: current.round + 1 };
  return [...rest.slice(0, RETRY_DISTANCE), retry, ...rest.slice(RETRY_DISTANCE)];
}
