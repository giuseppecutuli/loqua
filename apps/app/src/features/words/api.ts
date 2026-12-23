import { wordPlanSchema, type WordPlan } from '@loqua/core';

import { booleanField, field, request } from '../../lib/http';

export interface WordReview {
  readonly word: string;
  readonly answer?: string;
  readonly known?: boolean;
  readonly hintUsed?: boolean;
  readonly latencyMs?: number;
}

export async function fetchWordPlan(): Promise<WordPlan> {
  const response = await request('/v1/words');
  return wordPlanSchema.parse(field(await response.json(), 'plan'));
}

/** Saves the first answer of the day for a word; the server decides whether it is right. */
export async function reviewWord(review: WordReview): Promise<boolean> {
  const response = await request('/v1/words/reviews', {
    method: 'POST',
    body: JSON.stringify(review),
  });
  return booleanField(field(await response.json(), 'review'), 'correct') ?? false;
}
