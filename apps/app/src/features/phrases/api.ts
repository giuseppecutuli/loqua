import {
  phraseExerciseSchema,
  phraseReviewSchema,
  savedPhraseSchema,
  type PhraseExercise,
  type PhraseReview,
  type SavedPhrase,
  type SavedPhraseSource,
} from '@loqua/core';

import { field, parseCollection, parseEnvelope, request } from '../../lib/http';

export async function savePhrase(
  text: string,
  sourceRef?: string,
  source: SavedPhraseSource = 'exercise',
): Promise<void> {
  await request('/v1/phrases', {
    method: 'POST',
    body: JSON.stringify({ text, source, sourceRef: sourceRef ?? null }),
  });
}

export async function listPhrases(): Promise<SavedPhrase[]> {
  const response = await request('/v1/phrases');
  const raw = field(await response.json(), 'phrases');
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((value: unknown) => {
    const parsed = savedPhraseSchema.safeParse(value);
    return parsed.success ? [parsed.data] : [];
  });
}

export async function fetchPhrasePractice(): Promise<readonly PhraseExercise[]> {
  const body: unknown = await (await request('/v1/phrases/practice')).json();
  return parseCollection(body, 'exercises', phraseExerciseSchema, 'invalid_phrases');
}

export async function reviewPhrase(
  id: string,
  answer: string,
  latencyMs: number,
): Promise<PhraseReview> {
  const response = await request(`/v1/phrases/${encodeURIComponent(id)}/reviews`, {
    method: 'POST',
    body: JSON.stringify({ answer, latencyMs }),
  });
  const body: unknown = await response.json();
  return parseEnvelope(body, 'review', phraseReviewSchema, 'invalid_phrases');
}

export async function deletePhrase(id: string): Promise<void> {
  await request(`/v1/phrases/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
