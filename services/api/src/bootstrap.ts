import {
  assemblyAiStreamingUrl,
  AssemblyAiTranscriber,
  BoundedTtlCache,
  createGateway,
  DeepSeekProvider,
  ElevenLabsSynthesizer,
  issueAssemblyAiStreamingToken,
  type AiProvider,
  type ProviderRequest,
  type ProviderResponse,
  ELEVENLABS_DEFAULT_LIVE_MODEL,
} from '@loqua/ai';
import {
  PostgresAccountStore,
  PostgresAiUsageStore,
  PostgresAssessmentStore,
  PostgresMediaStore,
  PostgresNotificationStore,
  PostgresProductEventStore,
  PostgresSessionStore,
  PostgresTtsAudioStore,
} from '@loqua/db-postgres';
import type { Hono } from 'hono';
import { Pool } from 'pg';

import { createApp } from './app.js';
import { createSupabaseJwksVerifier, createSupabaseJwtVerifier, type AppEnv } from './auth.js';
import type { StreamingTokenIssuer } from './services/conversation/streaming.js';

/** Reopening a report or retrying an answer within the hour does not pay for it twice. */
const AI_CACHE_ENTRIES = 500;
const AI_CACHE_TTL_MS = 3_600_000;

export type ApiEnv = Readonly<Record<string, string | undefined>>;

export class ApiConfigError extends Error {
  override readonly name = 'ApiConfigError';
}

class UnconfiguredProvider implements AiProvider {
  readonly name = 'unconfigured';

  async complete(_request: ProviderRequest): Promise<ProviderResponse> {
    throw new Error('No AI provider configured');
  }
}

/** Local and container-network databases (no dot in the host, e.g. supabase_db_x) skip TLS. */
export function databaseNeedsTls(connectionString: string): boolean {
  let host: string;
  try {
    host = new URL(connectionString).hostname;
  } catch {
    return true;
  }
  if (new URL(connectionString).searchParams.get('sslmode') === 'disable') return false;
  if (host === 'localhost' || host === '127.0.0.1' || host === 'host.docker.internal') return false;
  return host.includes('.');
}

function amount(value: string | undefined, fallback: number): number {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export interface BuiltApi {
  readonly app: Hono<AppEnv>;
  readonly pool: Pool;
}

export interface BuildApiOptions {
  /** Max Postgres connections; Edge Function isolates keep this at 1-2. */
  readonly maxConnections?: number;
}

/**
 * Turns environment variables into a configured API. Shared by the Node server (local dev,
 * Docker) and the Supabase Edge Function, so both run the same routes and wiring.
 */
export function buildApi(env: ApiEnv, options: BuildApiOptions = {}): BuiltApi {
  const supabaseUrl = env.SUPABASE_URL ?? env.EXPO_PUBLIC_SUPABASE_URL;
  const verifier = supabaseUrl
    ? createSupabaseJwksVerifier({
        url: supabaseUrl,
        jwksUrl:
          env.SUPABASE_JWKS_URL ??
          `${supabaseUrl.replace(/\/$/, '')}/auth/v1/.well-known/jwks.json`,
        // Local edge runtime reaches Auth via an internal host, but tokens carry the public
        // issuer. Edge secrets cannot start with SUPABASE_, hence the AUTH_ prefix.
        ...(env.AUTH_JWT_ISSUER ? { issuer: env.AUTH_JWT_ISSUER } : {}),
      })
    : env.SUPABASE_JWT_SECRET
      ? createSupabaseJwtVerifier(env.SUPABASE_JWT_SECRET)
      : null;
  if (!verifier) throw new ApiConfigError('SUPABASE_URL or SUPABASE_JWT_SECRET is required');

  const databaseUrl = env.DATABASE_URL ?? env.SUPABASE_DB_URL;
  if (!databaseUrl) throw new ApiConfigError('DATABASE_URL is required');
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: databaseNeedsTls(databaseUrl) ? { rejectUnauthorized: false } : undefined,
    ...(options.maxConnections ? { max: options.maxConnections } : {}),
  });

  const assemblyKey = env.ASSEMBLYAI_API_KEY;
  const transcriber = assemblyKey ? new AssemblyAiTranscriber({ apiKey: assemblyKey }) : null;
  const streaming: StreamingTokenIssuer | undefined = assemblyKey
    ? {
        issueToken: (opts) => issueAssemblyAiStreamingToken({ apiKey: assemblyKey, ...opts }),
        url: assemblyAiStreamingUrl,
      }
    : undefined;

  const usage = new PostgresAiUsageStore(pool, {
    perUserUsd: amount(env.AI_DAILY_BUDGET_USD, 0.5),
    globalUsd: amount(env.AI_GLOBAL_DAILY_BUDGET_USD, 5),
  });
  const gateway = createGateway({
    provider: env.DEEPSEEK_API_KEY
      ? new DeepSeekProvider({
          apiKey: env.DEEPSEEK_API_KEY,
          baseUrl: env.DEEPSEEK_BASE_URL,
          model: env.DEEPSEEK_MODEL,
        })
      : new UnconfiguredProvider(),
    cache: new BoundedTtlCache({ maxEntries: AI_CACHE_ENTRIES, ttlMs: AI_CACHE_TTL_MS }),
    costSink: { record: (entry) => usage.recordCall(entry) },
    budget: usage,
  });

  // ELEVENLABS_VOICE_<LANG>[_<REGION>] overrides a voice: ELEVENLABS_VOICE_EN, ELEVENLABS_VOICE_EN_GB.
  const ttsVoices = Object.fromEntries(
    Object.entries(env).flatMap(([name, value]) => {
      const match = /^ELEVENLABS_VOICE_([A-Z]{2,3}(?:_[A-Z]{2})?)$/.exec(name);
      return match?.[1] && value ? [[match[1].toLowerCase().replace('_', '-'), value]] : [];
    }),
  );
  const tts = env.ELEVENLABS_API_KEY
    ? new ElevenLabsSynthesizer({
        apiKey: env.ELEVENLABS_API_KEY,
        ...(env.ELEVENLABS_MODEL ? { model: env.ELEVENLABS_MODEL } : {}),
        voices: ttsVoices,
      })
    : undefined;
  const liveTts = env.ELEVENLABS_API_KEY
    ? new ElevenLabsSynthesizer({
        apiKey: env.ELEVENLABS_API_KEY,
        model: env.ELEVENLABS_LIVE_MODEL || ELEVENLABS_DEFAULT_LIVE_MODEL,
        voices: ttsVoices,
      })
    : undefined;

  const configuredOrigins = (env.CORS_ORIGIN ?? 'http://localhost:8081,http://127.0.0.1:8081')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const localOrigins =
    env.NODE_ENV === 'production'
      ? []
      : ['http://localhost', 'http://127.0.0.1', 'http://localhost:8081', 'http://127.0.0.1:8081'];

  const app = createApp({
    ai: gateway,
    auth: verifier,
    account: new PostgresAccountStore(pool),
    assessments: new PostgresAssessmentStore(pool),
    sessions: new PostgresSessionStore(pool),
    media: new PostgresMediaStore(pool),
    notifications: new PostgresNotificationStore(pool),
    events: new PostgresProductEventStore(pool),
    ...(transcriber
      ? {
          transcribe: (audio: Uint8Array, languageCode?: string) =>
            transcriber.transcribe({ audio, languageCode }),
        }
      : {}),
    sttUsage: { budget: usage, costSink: { record: (entry) => usage.recordCall(entry) } },
    ...(streaming ? { streaming } : {}),
    ...(tts
      ? {
          tts,
          liveTts,
          ttsStore: new PostgresTtsAudioStore(pool),
          ttsUsage: { budget: usage, costSink: { record: (entry) => usage.recordCall(entry) } },
        }
      : {}),
    corsOrigins: [...new Set([...configuredOrigins, ...localOrigins])],
  });
  return { app, pool };
}
