import { z } from 'zod';

import type { AssessmentItem } from './assessment.js';

/** Progressive help, from a nudge to a choice: each step gives away a little more. */
export const answerHintsSchema = z.object({
  clue: z.string().min(1).nullable(),
  opening: z.string().min(1).nullable(),
  words: z.number().int().positive().nullable(),
  choices: z.array(z.string().min(1)),
});

export type AnswerHints = z.infer<typeof answerHintsSchema>;

const OPENING_SHARE = 1 / 3;

/** Start of the answer: the first letter of a single word, the first third of a sentence. */
function opening(answer: string): string {
  const words = answer.trim().split(/\s+/);
  if (words.length === 1) return `${(words[0] ?? '').slice(0, 1)}…`;
  return `${words.slice(0, Math.max(1, Math.floor(words.length * OPENING_SHARE))).join(' ')} …`;
}

export function answerHints(
  item: Pick<
    AssessmentItem,
    'answerMode' | 'options' | 'correctOptionId' | 'clue' | 'choices' | 'type'
  >,
): AnswerHints | null {
  const clue = item.clue ?? null;
  const typed = item.answerMode === 'text' || item.answerMode === 'order';
  if (!typed) return clue ? { clue, opening: null, words: null, choices: [] } : null;
  const answer = item.options.find((option) => option.id === item.correctOptionId)?.text ?? '';
  if (answer.trim().length === 0) return null;
  return {
    clue,
    opening: opening(answer),
    // Counting words matters only when the learner writes them; a word bank already shows them.
    words: item.answerMode === 'text' ? answer.trim().split(/\s+/).length : null,
    choices: [...(item.choices ?? [])].sort((a, b) => a.localeCompare(b)),
  };
}

export function hintSteps(hints: AnswerHints | null | undefined): readonly (keyof AnswerHints)[] {
  if (!hints) return [];
  const steps: (keyof AnswerHints)[] = [];
  if (hints.clue) steps.push('clue');
  if (hints.opening) steps.push('opening');
  if (hints.choices.length > 0) steps.push('choices');
  return steps;
}
