import {
  sessionAttemptResponseSchema,
  sessionViewSchema,
  type ExamLevel,
  type SessionAttemptResponse,
  type SessionView,
} from '@loqua/core';

import { parseBody, parseEnvelope, request } from '../../lib/http';

export interface SessionAnswer {
  readonly optionId?: string;
  readonly text?: string;
  readonly audioBase64?: string;
  readonly hintUsed?: boolean;
}

/** Resumes the lesson under way; `minutes` sets the length of a new one. */
export async function startSession(minutes?: number): Promise<SessionView> {
  const body: unknown = await (
    await request('/v1/sessions', { method: 'POST', body: JSON.stringify({ minutes }) })
  ).json();
  return parseEnvelope(body, 'session', sessionViewSchema, 'invalid_session');
}

export async function startExam(level: ExamLevel): Promise<SessionView> {
  const body: unknown = await (
    await request('/v1/sessions/exam', { method: 'POST', body: JSON.stringify({ level }) })
  ).json();
  return parseEnvelope(body, 'session', sessionViewSchema, 'invalid_session');
}

/** Without topics the exercises are on the learner's own errors. */
export async function startErrorPractice(topics?: readonly string[]): Promise<SessionView> {
  const body: unknown = await (
    await request('/v1/sessions/errors', { method: 'POST', body: JSON.stringify({ topics }) })
  ).json();
  return parseEnvelope(body, 'session', sessionViewSchema, 'invalid_session');
}

export async function submitSessionAttempt(
  sessionId: string,
  sessionItemId: string,
  answer: SessionAnswer,
  latencyMs: number,
): Promise<SessionAttemptResponse> {
  const body: unknown = await (
    await request(`/v1/sessions/${encodeURIComponent(sessionId)}/attempts`, {
      method: 'POST',
      body: JSON.stringify({ sessionItemId, ...answer, latencyMs }),
    })
  ).json();
  return parseBody(body, sessionAttemptResponseSchema, 'invalid_session');
}

export async function skipSessionItem(
  sessionId: string,
  sessionItemId: string,
): Promise<SessionView> {
  const body: unknown = await (
    await request(
      `/v1/sessions/${encodeURIComponent(sessionId)}/items/${encodeURIComponent(sessionItemId)}/skip`,
      { method: 'POST' },
    )
  ).json();
  return parseEnvelope(body, 'session', sessionViewSchema, 'invalid_session');
}
