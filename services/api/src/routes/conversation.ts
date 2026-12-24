import {
  AiGatewayError,
  conversationTurnOutputSchema,
  type AiGateway,
} from '@loqua/ai';
import {
  ALL_CONVERSATION_SCENARIOS,
  SCENARIO_TOPICS,
  getConversationScenario,
  type ConversationScenario,
} from '@loqua/content';
import {
  canProcessAi,
  canUseVoice,
  isPromptInjection,
  isUnsafeConversationText,
  generateUuidV7,
  buildConversationContext,
  type ConversationReply,
  type ConversationView,
  type LearnerProfile,
} from '@loqua/core';
import { Hono } from 'hono';
import { z } from 'zod';

import type { AppEnv } from '../auth.js';
import { loadLearnerContext } from '../services/conversation/learner-context.js';
import { createConversationReport } from '../services/conversation/report.js';
import { maybeRecordStreakRepair } from '../services/gamification/streak-repair.js';
import {
  listScenarios,
  RECENT_SCENARIO_DAYS,
  SCENARIO_PAGE_MAX,
} from '../services/conversation/scenarios.js';
import type { StreamingTokenIssuer } from '../services/conversation/streaming.js';
import { meterStream, SttBudgetError, type SttUsage, type Transcriber } from '../services/stt.js';
import { errorResponse } from '../http.js';
import { aiErrorStatus } from '../http/ai-error.js';
import type { AccountRepository } from '../repos/account.js';
import type { AssessmentStore } from '../repos/assessment.js';
import type {
  SessionRecord,
  SessionStore,
  SessionTurnRecord,
} from '../repos/session.js';

export interface ConversationRoutesDeps {
  readonly ai: AiGateway;
  readonly account: AccountRepository;
  readonly assessments: AssessmentStore;
  readonly sessions: SessionStore;
  readonly transcribe?: Transcriber;
  readonly sttUsage?: SttUsage;
  /** Direct client streaming to the STT provider with a short-lived token (no server relay). */
  readonly streaming?: StreamingTokenIssuer;
  readonly now: () => Date;
}

const CONVERSATION_DAILY_TURNS = 40;
const STREAM_SAMPLE_RATE = 16_000;
/** Seconds the client has to open the socket; the token can open more than one session. */
const STREAM_TOKEN_TTL_SECONDS = 60;
/** One spoken learner turn; matches the old relay's 120 s cap. */
const STREAM_MAX_SESSION_SECONDS = 120;

const startSchema = z.object({ scenarioId: z.string().min(1).max(120) });
const turnSchema = z.object({
  text: z.string().min(1).max(2000),
  /** True when the text is a live transcript of what the learner said. */
  spoken: z.boolean().optional(),
});
const confidenceSchema = z.object({ confidence: z.number().int().min(1).max(5) });
const voiceTurnSchema = z.object({
  audioBase64: z.string().min(1).max(8_000_000),
  durationSec: z.number().positive().max(120),
});

const scenarioListSchema = z.object({
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']).optional(),
  topic: z.enum(SCENARIO_TOPICS).optional(),
  cursor: z.coerce.number().int().min(0).max(100_000).optional(),
  limit: z.coerce.number().int().min(1).max(SCENARIO_PAGE_MAX).optional(),
});

function turnView(turn: SessionTurnRecord): ConversationView['turns'][number] {
  return {
    id: turn.id,
    role: turn.role,
    content: turn.content,
    createdAt: turn.createdAt,
  };
}

function conversationView(
  session: SessionRecord,
  turns: readonly SessionTurnRecord[],
  scenario: ConversationScenario,
): ConversationView {
  return {
    id: session.id,
    scenarioId: scenario.id,
    title: scenario.title,
    level: scenario.level,
    status: session.status,
    maxTurns: scenario.maxTurns,
    goal: scenario.goal,
    targetPhrases: [...scenario.targetPhrases],
    turns: turns.map(turnView),
  };
}

async function submitLearnerTurn(
  deps: ConversationRoutesDeps,
  userId: string,
  session: SessionRecord,
  scenario: ConversationScenario,
  profile: LearnerProfile,
  text: string,
  spoken: boolean,
  timestamp: string,
): Promise<ConversationReply> {
  const startedAt = Date.now();
  const turns = await deps.sessions.listSessionTurns(userId, session.id);
  const learnerTurns = turns.filter((turn) => turn.role === 'user').length;
  if (learnerTurns >= scenario.maxTurns) {
    throw new ConversationTurnLimitError();
  }
  const context = buildConversationContext(turns, {
    // A sliding window would change the prompt prefix every turn and lose the provider cache.
    maxRecentTurns: 40,
    maxChars: 6_000,
  });
  const learner = await loadLearnerContext(deps, userId, profile, session);
  const result = await deps.ai.call({
    promptId: 'conversation.turn',
    promptVersion: 4,
    tier: 'fast',
    input: {
      targetLang: scenario.targetLang,
      nativeLang: profile.nativeLang,
      explanationMode: profile.explanationMode,
      proficiencyFramework: profile.proficiencyFramework,
      level: scenario.level,
      scenario: {
        id: scenario.id,
        title: scenario.title,
        setting: scenario.setting,
        goal: scenario.goal,
        learnerRole: scenario.learnerRole,
        tutorRole: scenario.tutorRole,
        targetPhrases: scenario.targetPhrases,
        openingLine: scenario.openingLine,
      },
      learner,
      recentTurns: context.recentTurns,
      olderSummary: context.olderSummary,
      learnerMessage: text,
    },
    schema: conversationTurnOutputSchema,
    userId,
  });
  if (isUnsafeConversationText(result.data.reply)) {
    throw new ConversationModerationError();
  }
  const learnerTurn = await deps.sessions.addSessionTurn(userId, {
    id: generateUuidV7(),
    sessionId: session.id,
    role: 'user',
    content: text,
    audioRef: null,
    transcriptMeta: spoken ? { spoken: true } : null,
    createdAt: timestamp,
  });
  const tutorTurn = await deps.sessions.addSessionTurn(userId, {
    id: generateUuidV7(),
    sessionId: session.id,
    role: 'tutor',
    content: result.data.reply,
    audioRef: null,
    transcriptMeta: {
      latencyMs: Date.now() - startedAt,
      promptId: 'conversation.turn',
      promptVersion: 4,
      tokensIn: result.meta.tokensIn,
      tokensOut: result.meta.tokensOut,
      costUsd: result.meta.costUsd,
    },
    createdAt: timestamp,
  });
  const done = learnerTurns + 1 >= scenario.maxTurns;
  const updated: SessionRecord = {
    ...session,
    status: done ? 'completed' : 'in_progress',
    endedAt: done ? timestamp : null,
    turns: session.turns + 1,
    tokensIn: session.tokensIn + result.meta.tokensIn,
    tokensOut: session.tokensOut + result.meta.tokensOut,
    costUsd: session.costUsd + result.meta.costUsd,
    updatedAt: timestamp,
  };
  await deps.sessions.updateSession(updated);
  if (done) {
    await maybeRecordStreakRepair(deps, userId, updated);
  }
  return {
    session: conversationView(updated, [...turns, learnerTurn, tutorTurn], scenario),
    reply: result.data.reply,
    hint: result.data.hint ?? null,
    done,
    meta: {
      latencyMs: Date.now() - startedAt,
      costUsd: result.meta.costUsd,
      tokensIn: result.meta.tokensIn,
      tokensOut: result.meta.tokensOut,
    },
  };
}

class ConversationTurnLimitError extends Error {}
class ConversationModerationError extends Error {}

export function createConversationRoutes(deps: ConversationRoutesDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.get('/scenarios', async (c) => {
    const user = c.get('user');
    const snapshot = await deps.account.getLearner(user.id);
    const targetLang = snapshot.profile?.targetLang ?? 'en';
    const progress = snapshot.profile
      ? await deps.assessments.getProgress(user.id, snapshot.profile.id)
      : null;
    const query = scenarioListSchema.safeParse(c.req.query());
    if (!query.success) {
      return c.json(errorResponse('invalid_request', 'Invalid scenario filters'), 400);
    }
    const now = deps.now();
    const since = new Date(now.getTime() - RECENT_SCENARIO_DAYS * 86_400_000).toISOString();
    const recentIds = await deps.sessions.listRecentScenarioIds(user.id, since);
    const bank = ALL_CONVERSATION_SCENARIOS.filter(
      (scenario) => scenario.targetLang === targetLang,
    );
    return c.json(
      listScenarios(bank, query.data, {
        userId: user.id,
        learnerLevel:
          snapshot.profile?.proficiencyEstimate ?? progress?.latest?.overallLevel ?? null,
        recentIds,
        now,
      }),
    );
  });

  app.post('/', async (c) => {
    const user = c.get('user');
    const body = await c.req.json().catch(() => null);
    const parsed = startSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(errorResponse('invalid_request', 'Invalid conversation payload'), 400);
    }
    const scenario = getConversationScenario(parsed.data.scenarioId);
    if (!scenario) {
      return c.json(errorResponse('not_found', 'Scenario not found'), 404);
    }
    const snapshot = await deps.account.getLearner(user.id);
    if (!snapshot.profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    if (scenario.targetLang !== snapshot.profile.targetLang) {
      return c.json(errorResponse('language_mismatch', 'Scenario language does not match profile'), 400);
    }
    if (!canProcessAi(snapshot.consents)) {
      return c.json(errorResponse('consent_required', 'AI processing consent is required'), 403);
    }

    const now = deps.now();
    const timestamp = now.toISOString();
    const session: SessionRecord = {
      id: generateUuidV7(),
      userId: user.id,
      profileId: snapshot.profile.id,
      targetLang: scenario.targetLang,
      scenarioId: scenario.id,
      kind: 'conversation',
      status: 'in_progress',
      startedAt: timestamp,
      endedAt: null,
      turns: 0,
      tokensIn: 0,
      tokensOut: 0,
      costUsd: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    };
    await deps.sessions.createSession(session);
    const opening = await deps.sessions.addSessionTurn(user.id, {
      id: generateUuidV7(),
      sessionId: session.id,
      role: 'tutor',
      content: scenario.openingLine,
      audioRef: null,
      transcriptMeta: null,
      createdAt: timestamp,
    });
    return c.json({ session: conversationView(session, [opening], scenario) }, 201);
  });

  app.get('/:id', async (c) => {
    const user = c.get('user');
    const session = await deps.sessions.getConversationSession(user.id, c.req.param('id'));
    if (!session || !session.scenarioId) {
      return c.json(errorResponse('not_found', 'Conversation not found'), 404);
    }
    const scenario = getConversationScenario(session.scenarioId);
    if (!scenario) return c.json(errorResponse('not_found', 'Scenario not found'), 404);
    const [turns, outcome] = await Promise.all([
      deps.sessions.listSessionTurns(user.id, session.id),
      deps.sessions.getConversationOutcome(user.id, session.id),
    ]);
    return c.json({
      session: {
        ...conversationView(session, turns, scenario),
        confidence: outcome?.confidence ?? null,
      },
    });
  });

  app.post('/:id/stream-token', async (c) => {
    const user = c.get('user');
    const session = await deps.sessions.getConversationSession(user.id, c.req.param('id'));
    if (!session || !session.scenarioId) {
      return c.json(errorResponse('not_found', 'Conversation not found'), 404);
    }
    if (session.status !== 'in_progress') {
      return c.json(errorResponse('session_finished', 'Conversation is already finished'), 409);
    }
    const snapshot = await deps.account.getLearner(user.id);
    if (!snapshot.profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    if (!canProcessAi(snapshot.consents)) {
      return c.json(errorResponse('consent_required', 'AI processing consent is required'), 403);
    }
    if (!canUseVoice(snapshot.consents)) {
      return c.json(errorResponse('voice_consent_required', 'Voice consent is required'), 403);
    }
    const { streaming } = deps;
    if (!streaming) {
      return c.json(errorResponse('streaming_unavailable', 'Streaming is not configured'), 503);
    }
    try {
      const token = await meterStream(
        () =>
          streaming.issueToken({
            expiresInSeconds: STREAM_TOKEN_TTL_SECONDS,
            maxSessionSeconds: STREAM_MAX_SESSION_SECONDS,
          }),
        user.id,
        deps.sttUsage,
      );
      return c.json({
        url: streaming.url({
          token,
          sampleRate: STREAM_SAMPLE_RATE,
          languageCode: snapshot.profile.targetLang,
        }),
        sampleRate: STREAM_SAMPLE_RATE,
        expiresAt: new Date(deps.now().getTime() + STREAM_TOKEN_TTL_SECONDS * 1000).toISOString(),
      });
    } catch (error) {
      if (error instanceof SttBudgetError) {
        return c.json(errorResponse('budget_exceeded', 'Daily AI budget reached'), 402);
      }
      return c.json(errorResponse('streaming_unavailable', 'Streaming token failed'), 502);
    }
  });

  app.post('/:id/turns', async (c) => {
    const user = c.get('user');
    const body = await c.req.json().catch(() => null);
    const parsed = turnSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(errorResponse('invalid_request', 'Invalid conversation turn'), 400);
    }
    const session = await deps.sessions.getConversationSession(user.id, c.req.param('id'));
    if (!session || !session.scenarioId) {
      return c.json(errorResponse('not_found', 'Conversation not found'), 404);
    }
    if (session.status !== 'in_progress') {
      return c.json(errorResponse('session_finished', 'Conversation is already finished'), 409);
    }
    const scenario = getConversationScenario(session.scenarioId);
    if (!scenario) return c.json(errorResponse('not_found', 'Scenario not found'), 404);
    const snapshot = await deps.account.getLearner(user.id);
    if (!snapshot.profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    if (!canProcessAi(snapshot.consents)) {
      return c.json(errorResponse('consent_required', 'AI processing consent is required'), 403);
    }
    const quotaSince = new Date(deps.now().getTime() - 86_400_000).toISOString();
    if ((await deps.sessions.countConversationTurnsSince(user.id, quotaSince)) >= CONVERSATION_DAILY_TURNS) {
      return c.json(errorResponse('turn_quota', 'Daily conversation turn quota reached'), 429);
    }

    if (isPromptInjection(parsed.data.text) || isUnsafeConversationText(parsed.data.text)) {
      return c.json(errorResponse('unsafe_input', 'Message rejected by moderation'), 422);
    }
    try {
      return c.json(
        await submitLearnerTurn(
          deps,
          user.id,
          session,
          scenario,
          snapshot.profile,
          parsed.data.text,
          parsed.data.spoken ?? false,
          deps.now().toISOString(),
        ),
      );
    } catch (error) {
      if (error instanceof ConversationTurnLimitError) {
        return c.json(errorResponse('session_finished', 'Turn limit reached'), 409);
      }
      if (error instanceof ConversationModerationError) {
        return c.json(errorResponse('moderation_blocked', 'Reply rejected by moderation'), 502);
      }
      if (error instanceof AiGatewayError) {
        return c.json(errorResponse(error.code, error.message), aiErrorStatus(error.code));
      }
      return c.json(errorResponse('provider_error', 'Conversation turn failed'), 502);
    }
  });

  app.post('/:id/complete', async (c) => {
    const user = c.get('user');
    const session = await deps.sessions.getConversationSession(user.id, c.req.param('id'));
    if (!session || !session.scenarioId) {
      return c.json(errorResponse('not_found', 'Conversation not found'), 404);
    }
    const timestamp = deps.now().toISOString();
    const updated: SessionRecord = {
      ...session,
      status: 'completed',
      endedAt: timestamp,
      updatedAt: timestamp,
    };
    await deps.sessions.updateSession(updated);
    await maybeRecordStreakRepair(deps, user.id, updated);
    const scenario = getConversationScenario(session.scenarioId);
    if (!scenario) return c.json(errorResponse('not_found', 'Scenario not found'), 404);
    const turns = await deps.sessions.listSessionTurns(user.id, session.id);
    return c.json({ session: conversationView(updated, turns, scenario) });
  });

  app.post('/:id/turns/voice', async (c) => {
    const user = c.get('user');
    const body = await c.req.json().catch(() => null);
    const parsed = voiceTurnSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(errorResponse('invalid_request', 'Invalid voice turn payload'), 400);
    }
    const session = await deps.sessions.getConversationSession(user.id, c.req.param('id'));
    if (!session || !session.scenarioId) {
      return c.json(errorResponse('not_found', 'Conversation not found'), 404);
    }
    if (session.status !== 'in_progress') {
      return c.json(errorResponse('session_finished', 'Conversation is already finished'), 409);
    }
    const scenario = getConversationScenario(session.scenarioId);
    if (!scenario) return c.json(errorResponse('not_found', 'Scenario not found'), 404);
    const snapshot = await deps.account.getLearner(user.id);
    if (!snapshot.profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    if (!canProcessAi(snapshot.consents)) {
      return c.json(errorResponse('consent_required', 'AI processing consent is required'), 403);
    }
    if (!canUseVoice(snapshot.consents)) {
      return c.json(errorResponse('voice_consent_required', 'Voice consent is required'), 403);
    }
    const quotaSince = new Date(deps.now().getTime() - 86_400_000).toISOString();
    if ((await deps.sessions.countConversationTurnsSince(user.id, quotaSince)) >= CONVERSATION_DAILY_TURNS) {
      return c.json(errorResponse('turn_quota', 'Daily conversation turn quota reached'), 429);
    }
    if (!deps.transcribe) {
      return c.json(errorResponse('stt_unavailable', 'Speech-to-text is not configured'), 503);
    }

    const audio = Buffer.from(parsed.data.audioBase64, 'base64');
    if (audio.byteLength < 200) {
      return c.json(errorResponse('invalid_audio', 'Audio is empty or too short'), 400);
    }
    let transcription;
    try {
      transcription = await deps.transcribe(audio, scenario.targetLang, user.id);
    } catch (error) {
      if (error instanceof SttBudgetError) {
        return c.json(errorResponse('budget_exceeded', 'Daily AI budget reached'), 402);
      }
      return c.json(errorResponse('transcription_failed', 'Could not transcribe audio'), 502);
    }
    if (transcription.text.trim().length === 0) {
      return c.json(errorResponse('empty_transcript', 'No speech detected'), 422);
    }
    if (
      isPromptInjection(transcription.text) ||
      isUnsafeConversationText(transcription.text)
    ) {
      return c.json(errorResponse('unsafe_input', 'Message rejected by moderation'), 422);
    }

    try {
      const reply = await submitLearnerTurn(
        deps,
        user.id,
        session,
        scenario,
        snapshot.profile,
        transcription.text.trim(),
        true,
        deps.now().toISOString(),
      );
      return c.json({ ...reply, transcript: transcription.text.trim() });
    } catch (error) {
      if (error instanceof ConversationTurnLimitError) {
        return c.json(errorResponse('session_finished', 'Turn limit reached'), 409);
      }
      if (error instanceof ConversationModerationError) {
        return c.json(errorResponse('moderation_blocked', 'Reply rejected by moderation'), 502);
      }
      if (error instanceof AiGatewayError) {
        return c.json(errorResponse(error.code, error.message), aiErrorStatus(error.code));
      }
      return c.json(errorResponse('provider_error', 'Conversation turn failed'), 502);
    }
  });

  app.put('/:id/confidence', async (c) => {
    const user = c.get('user');
    const parsed = confidenceSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json(errorResponse('invalid_request', 'Confidence goes from 1 to 5'), 400);
    }
    const session = await deps.sessions.getConversationSession(user.id, c.req.param('id'));
    if (!session) return c.json(errorResponse('not_found', 'Conversation not found'), 404);
    await deps.sessions.setConversationConfidence(
      user.id,
      session.id,
      parsed.data.confidence,
      deps.now().toISOString(),
    );
    return c.json({ confidence: parsed.data.confidence });
  });

  app.post('/:id/report', async (c) => {
    const user = c.get('user');
    const session = await deps.sessions.getConversationSession(user.id, c.req.param('id'));
    if (!session || !session.scenarioId) {
      return c.json(errorResponse('not_found', 'Conversation not found'), 404);
    }
    const scenario = getConversationScenario(session.scenarioId);
    if (!scenario) return c.json(errorResponse('not_found', 'Scenario not found'), 404);
    const snapshot = await deps.account.getLearner(user.id);
    if (!snapshot.profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    if (!canProcessAi(snapshot.consents)) {
      return c.json(errorResponse('consent_required', 'AI processing consent is required'), 403);
    }
    try {
      const report = await createConversationReport(
        deps,
        user.id,
        session,
        scenario,
        snapshot.profile,
      );
      return c.json({ report });
    } catch (error) {
      if (error instanceof AiGatewayError) {
        return c.json(errorResponse(error.code, error.message), aiErrorStatus(error.code));
      }
      return c.json(errorResponse('provider_error', 'Report generation failed'), 502);
    }
  });

  return app;
}
