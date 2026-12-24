import type { AiGateway } from '@loqua/ai';
import { Hono } from 'hono';
import { routePath } from 'hono/route';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';

import { authMiddleware, type AppEnv, type JwtVerifier } from './auth.js';
import { errorResponse } from './http.js';
import { DEFAULT_RATE_LIMIT, rateLimit, type RateLimit } from './http/rate-limit.js';
import { createAccountRoutes } from './routes/account.js';
import type { StreamingTokenIssuer } from './services/conversation/streaming.js';
import { InMemoryTtsAudioStore, type TtsAudioStore } from './repos/tts-audio.js';
import { meterTranscriber, type ProviderTranscriber, type SttUsage } from './services/stt.js';
import type { TtsSynthesizer, TtsUsage } from './services/tts.js';
import type { AccountRepository } from './repos/account.js';
import type { AssessmentStore } from './repos/assessment.js';
import type { NotificationStore } from './repos/notifications.js';
import type { ProductEventStore } from './repos/events.js';
import type { MediaStore } from './repos/media.js';
import type { SessionStore } from './repos/session.js';
import { createEventRoutes } from './routes/events.js';
import { createMediaRoutes } from './routes/media.js';
import { createNotificationRoutes } from './routes/notifications.js';
import { createPlacementRoutes } from './routes/placement.js';
import { createProgressRoutes } from './routes/progress.js';
import { createContentRoutes } from './routes/content.js';
import { createConversationRoutes } from './routes/conversation.js';
import { createCurriculumRoutes } from './routes/curriculum.js';
import { createFeedbackRoutes } from './routes/feedback.js';
import { createGamificationRoutes } from './routes/gamification.js';
import { createInsightsRoutes } from './routes/insights.js';
import { createSavedPhraseRoutes } from './routes/saved-phrases.js';
import { createSessionRoutes } from './routes/session.js';
import { createWordRoutes } from './routes/words.js';
import { createTtsRoutes } from './routes/tts.js';

/** Above the longest recording accepted, 8 MB in base64. */
const MAX_BODY_BYTES = 10 * 1024 * 1024;

export interface AppDeps {
  readonly ai: AiGateway;
  readonly auth: JwtVerifier;
  readonly account: AccountRepository;
  readonly assessments: AssessmentStore;
  readonly sessions: SessionStore;
  readonly media: MediaStore;
  readonly notifications: NotificationStore;
  readonly events: ProductEventStore;
  readonly transcribe?: ProviderTranscriber;
  readonly sttUsage?: SttUsage;
  readonly tts?: TtsSynthesizer;
  readonly liveTts?: TtsSynthesizer;
  /** Persistent speech cache; defaults to memory (tests, local without a database). */
  readonly ttsStore?: TtsAudioStore;
  readonly ttsUsage?: TtsUsage;
  readonly streaming?: StreamingTokenIssuer;
  readonly now?: () => Date;
  readonly corsOrigins?: readonly string[];
  readonly rateLimit?: RateLimit;
}

export function createApp(deps: AppDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  const now = deps.now ?? (() => new Date());
  const transcribe = deps.transcribe
    ? meterTranscriber(deps.transcribe, deps.sttUsage)
    : undefined;

  if (deps.corsOrigins && deps.corsOrigins.length > 0) {
    const allowed = new Set(deps.corsOrigins);
    app.use(
      '*',
      cors({
        origin: (origin) => (allowed.has(origin) ? origin : null),
        allowHeaders: ['authorization', 'content-type', 'x-device-id'],
        allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      }),
    );
  }

  app.get('/health', (c) => c.json({ status: 'ok', service: 'loqua-api', version: '0.1.0' }));

  const authenticate = authMiddleware(deps.auth);
  app.use('/v1/*', authenticate);
  app.use('/v1/*', rateLimit(deps.rateLimit ?? DEFAULT_RATE_LIMIT, now));
  app.use(
    '/v1/*',
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) => c.json(errorResponse('payload_too_large', 'Request body too large'), 413),
    }),
  );
  app.use('/v1/*', async (c, next) => {
    const deviceId = c.req.header('x-device-id');
    if (deviceId) {
      const revoked = await deps.account.isDeviceRevoked(c.get('user').id, deviceId);
      if (revoked) {
        return c.json(errorResponse('device_revoked', 'Device session revoked'), 401);
      }
    }
    await next();
    return undefined;
  });

  app.route('/v1', createAccountRoutes({ account: deps.account, ai: deps.ai, now }));
  app.route(
    '/v1/assessments',
    createPlacementRoutes({
      ai: deps.ai,
      account: deps.account,
      assessments: deps.assessments,
      transcribe,
      now,
    }),
  );

  app.route(
    '/v1/progress',
    createProgressRoutes({ account: deps.account, assessments: deps.assessments, now }),
  );
  app.route(
    '/v1/conversations',
    createConversationRoutes({
      ai: deps.ai,
      account: deps.account,
      assessments: deps.assessments,
      sessions: deps.sessions,
      transcribe,
      sttUsage: deps.sttUsage,
      ...(deps.streaming ? { streaming: deps.streaming } : {}),
      now,
    }),
  );
  app.route(
    '/v1/sessions',
    createSessionRoutes({
      ai: deps.ai,
      transcribe,
      account: deps.account,
      assessments: deps.assessments,
      sessions: deps.sessions,
      now,
    }),
  );

  app.route(
    '/v1/media',
    createMediaRoutes({
      ai: deps.ai,
      account: deps.account,
      assessments: deps.assessments,
      sessions: deps.sessions,
      media: deps.media,
      now,
    }),
  );

  app.route('/v1/phrases', createSavedPhraseRoutes({ account: deps.account, sessions: deps.sessions, now }));

  app.route(
    '/v1/words',
    createWordRoutes({
      account: deps.account,
      assessments: deps.assessments,
      sessions: deps.sessions,
      now,
    }),
  );

  app.route('/v1/feedback', createFeedbackRoutes({ account: deps.account, now }));
  app.route(
    '/v1/gamification',
    createGamificationRoutes({ account: deps.account, sessions: deps.sessions, now }),
  );
  app.route(
    '/v1/insights',
    createInsightsRoutes({ account: deps.account, sessions: deps.sessions, now }),
  );
  app.route(
    '/v1/notifications',
    createNotificationRoutes({
      account: deps.account,
      sessions: deps.sessions,
      notifications: deps.notifications,
      media: deps.media,
      now,
    }),
  );
  app.route('/v1/events', createEventRoutes({ account: deps.account, events: deps.events, now }));
  app.route(
    '/v1/tts',
    createTtsRoutes({
      tts: deps.tts,
      liveTts: deps.liveTts,
      store: deps.ttsStore ?? new InMemoryTtsAudioStore(),
      usage: deps.ttsUsage,
    }),
  );
  app.route(
    '/v1/content',
    createContentRoutes({
      ai: deps.ai,
      account: deps.account,
      assessments: deps.assessments,
      sessions: deps.sessions,
      now,
    }),
  );

  app.route(
    '/v1/curriculum',
    createCurriculumRoutes({
      account: deps.account,
      assessments: deps.assessments,
      sessions: deps.sessions,
      now,
    }),
  );

  app.notFound((c) => c.json(errorResponse('not_found', 'Route not found'), 404));

  app.onError((error, c) => {
    // Never the message: database and provider errors can quote what the learner wrote.
    const frames = (error.stack ?? '').split('\n').filter((line) => /^\s+at /.test(line));
    process.stderr.write(
      `${JSON.stringify({
        level: 'error',
        method: c.req.method,
        route: routePath(c),
        name: error.name,
        code: 'code' in error && typeof error.code === 'string' ? error.code : null,
        at: frames.slice(0, 3).map((line) => line.trim()),
      })}\n`,
    );
    if (process.env.API_DEBUG_ERRORS === '1') {
      process.stderr.write(
        `[api] ${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
      );
    }
    return c.json(errorResponse('internal', 'Internal error'), 500);
  });

  return app;
}
