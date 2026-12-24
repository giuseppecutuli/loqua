import {
  conversationReplySchema,
  conversationReportSchema,
  conversationScenarioListSchema,
  conversationViewSchema,
  type ConversationReply,
  type ConversationReport,
  type CefrLevel,
  type ConversationScenarioList,
  type ConversationView,
} from '@loqua/core';

import { field, parseBody, parseEnvelope, request } from '../../lib/http';

/** Direct socket to the speech-to-text provider, opened with a short-lived token. */
export interface StreamSession {
  readonly url: string;
  readonly sampleRate: number;
  readonly expiresAt: string;
}

export function parseConversationReply(value: unknown): ConversationReply {
  return parseBody(value, conversationReplySchema, 'invalid_conversation');
}

export interface ScenarioFilter {
  readonly level?: CefrLevel;
  readonly topic?: string;
}

/** No filter: today's suggestions. With a level or topic: one page of the filtered bank. */
export async function fetchConversationScenarios(
  filter: ScenarioFilter = {},
  cursor = 0,
): Promise<ConversationScenarioList> {
  const params = new URLSearchParams();
  if (filter.level) params.set('level', filter.level);
  if (filter.topic) params.set('topic', filter.topic);
  if (cursor > 0) params.set('cursor', String(cursor));
  const query = params.toString();
  const body: unknown = await (
    await request(`/v1/conversations/scenarios${query ? `?${query}` : ''}`)
  ).json();
  return parseBody(body, conversationScenarioListSchema, 'invalid_scenarios');
}

export async function startConversation(scenarioId: string): Promise<ConversationView> {
  const body: unknown = await (
    await request('/v1/conversations', {
      method: 'POST',
      body: JSON.stringify({ scenarioId }),
    })
  ).json();
  return parseEnvelope(body, 'session', conversationViewSchema, 'invalid_conversation');
}

export async function fetchStreamSession(conversationId: string): Promise<StreamSession> {
  const body: unknown = await (
    await request(`/v1/conversations/${encodeURIComponent(conversationId)}/stream-token`, {
      method: 'POST',
    })
  ).json();
  const url = field(body, 'url');
  const sampleRate = field(body, 'sampleRate');
  const expiresAt = field(body, 'expiresAt');
  if (
    typeof url !== 'string' ||
    !url.startsWith('wss://') ||
    typeof sampleRate !== 'number' ||
    typeof expiresAt !== 'string'
  ) {
    throw new Error('invalid_stream_session');
  }
  return { url, sampleRate, expiresAt };
}

export async function fetchConversation(id: string): Promise<ConversationView> {
  const body: unknown = await (await request(`/v1/conversations/${encodeURIComponent(id)}`)).json();
  return parseEnvelope(body, 'session', conversationViewSchema, 'invalid_conversation');
}

/** `spoken` marks a live transcript: the report then counts it as speaking, not writing. */
export async function sendConversationTurn(
  id: string,
  text: string,
  spoken = false,
): Promise<ConversationReply> {
  const body: unknown = await (
    await request(`/v1/conversations/${encodeURIComponent(id)}/turns`, {
      method: 'POST',
      body: JSON.stringify({ text, spoken }),
    })
  ).json();
  return parseConversationReply(body);
}

export async function sendConversationVoice(
  conversationId: string,
  audioBase64: string,
  durationSec: number,
): Promise<ConversationReply> {
  const body: unknown = await (
    await request(`/v1/conversations/${encodeURIComponent(conversationId)}/turns/voice`, {
      method: 'POST',
      body: JSON.stringify({ audioBase64, durationSec }),
    })
  ).json();
  return parseConversationReply(body);
}

export async function fetchConversationReport(conversationId: string): Promise<ConversationReport> {
  const body: unknown = await (
    await request(`/v1/conversations/${encodeURIComponent(conversationId)}/report`, {
      method: 'POST',
    })
  ).json();
  return parseEnvelope(body, 'report', conversationReportSchema, 'invalid_report');
}

export async function completeConversation(id: string): Promise<ConversationView> {
  const body: unknown = await (
    await request(`/v1/conversations/${encodeURIComponent(id)}/complete`, { method: 'POST' })
  ).json();
  return parseEnvelope(body, 'session', conversationViewSchema, 'invalid_conversation');
}

export async function saveConversationConfidence(id: string, confidence: number): Promise<void> {
  await request(`/v1/conversations/${encodeURIComponent(id)}/confidence`, {
    method: 'PUT',
    body: JSON.stringify({ confidence }),
  });
}
