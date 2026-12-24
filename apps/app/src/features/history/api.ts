import {
  sessionHistoryPageSchema,
  sessionReviewSchema,
  type SessionHistoryPage,
  type SessionReview,
} from '@loqua/core';

import { parseEnvelope, request } from '../../lib/http';

export async function fetchSessionHistory(before: string | null): Promise<SessionHistoryPage> {
  const query = before ? `?${new URLSearchParams({ before }).toString()}` : '';
  const body: unknown = await (await request(`/v1/sessions/history${query}`)).json();
  return parseEnvelope(body, 'history', sessionHistoryPageSchema, 'invalid_history');
}

export async function fetchSessionReview(id: string): Promise<SessionReview> {
  const body: unknown = await (
    await request(`/v1/sessions/${encodeURIComponent(id)}/review`)
  ).json();
  return parseEnvelope(body, 'review', sessionReviewSchema, 'invalid_review');
}
