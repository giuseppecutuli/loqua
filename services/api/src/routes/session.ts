import { EXAM_LEVELS } from '@loqua/core';
import { Hono } from 'hono';
import { z } from 'zod';

import type { AppEnv } from '../auth.js';
import { errorResponse } from '../http.js';
import { recordSessionAttempt, skipSessionItem } from '../services/session/attempt.js';
import {
  ensureSession,
  loadItems,
  startErrorPractice,
  startExam,
  startTopicPractice,
  type SessionDeps,
} from '../services/session/planning.js';
import { loadSessionHistory, loadSessionReview } from '../services/session/history.js';
import { currentView } from '../services/session/view.js';

export type SessionRoutesDeps = SessionDeps;

/** Without minutes the lesson follows the daily goal; older apps send no body at all. */
const startSchema = z.object({ minutes: z.number().int().min(5).max(60).optional() });

const historySchema = z.object({
  before: z.iso.datetime({ offset: false }).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

/** Without topics the practice is on the learner's own errors; older apps send no body at all. */
const practiceSchema = z.object({
  topics: z.array(z.string().min(1).max(120)).min(1).max(30).optional(),
});

const examSchema = z.object({ level: z.enum(EXAM_LEVELS) });

const attemptSchema = z
  .object({
    sessionItemId: z.string().min(1).max(120),
    optionId: z.string().min(1).max(40).optional(),
    text: z.string().trim().min(1).max(2000).optional(),
    audioBase64: z.string().min(1).max(8_000_000).optional(),
    latencyMs: z.number().int().nonnegative().max(600_000).optional(),
    hintUsed: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.optionId !== undefined || value.text !== undefined || value.audioBase64 !== undefined,
    {
      message: 'optionId, text or audioBase64 is required',
    },
  );

export function createSessionRoutes(deps: SessionRoutesDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.post('/', async (c) => {
    const user = c.get('user');
    const parsed = startSchema.safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json(errorResponse('invalid_request', 'Invalid lesson length'), 400);
    }
    const snapshot = await deps.account.getLearner(user.id);
    if (!snapshot.profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    const loaded = await ensureSession(
      deps,
      user.id,
      snapshot.profile,
      snapshot.consents,
      parsed.data.minutes,
    );
    if (!loaded) {
      return c.json(errorResponse('content_unavailable', 'No approved session items'), 503);
    }
    return c.json({ session: currentView(loaded.session, loaded.items, loaded.itemsById) }, 201);
  });

  app.post('/exam', async (c) => {
    const user = c.get('user');
    const parsed = examSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json(errorResponse('invalid_request', 'Invalid exam level'), 400);
    }
    const snapshot = await deps.account.getLearner(user.id);
    if (!snapshot.profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    const loaded = await startExam(
      deps,
      user.id,
      snapshot.profile.id,
      snapshot.profile.targetLang,
      parsed.data.level,
      snapshot.consents,
    );
    if (!loaded) {
      return c.json(errorResponse('content_unavailable', 'No approved exam items'), 503);
    }
    return c.json({ session: currentView(loaded.session, loaded.items, loaded.itemsById) }, 201);
  });

  app.post('/errors', async (c) => {
    const user = c.get('user');
    const parsed = practiceSchema.safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json(errorResponse('invalid_request', 'Invalid topics'), 400);
    }
    const { profile, consents } = await deps.account.getLearner(user.id);
    if (!profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    const { topics } = parsed.data;
    const result = topics
      ? await startTopicPractice(deps, user.id, profile, consents, topics)
      : await startErrorPractice(deps, user.id, profile, consents);
    if (!result.ok) {
      return c.json(errorResponse(result.reason, 'No recent errors to practise'), 404);
    }
    const { session, items, itemsById } = result.loaded;
    return c.json({ session: currentView(session, items, itemsById) }, 201);
  });

  app.get('/current', async (c) => {
    const user = c.get('user');
    const snapshot = await deps.account.getLearner(user.id);
    if (!snapshot.profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    const active = await deps.sessions.findActiveSession(user.id, snapshot.profile.id);
    if (!active) {
      return c.json({ session: null });
    }
    const items = await deps.sessions.listSessionItems(user.id, active.id);
    const itemsById = await loadItems(deps, user.id, items);
    return c.json({ session: currentView(active, items, itemsById) });
  });

  app.get('/history', async (c) => {
    const user = c.get('user');
    const parsed = historySchema.safeParse(c.req.query());
    if (!parsed.success) {
      return c.json(errorResponse('invalid_request', 'Invalid history page'), 400);
    }
    const { profile } = await deps.account.getLearner(user.id);
    if (!profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    const { before, limit } = parsed.data;
    return c.json({
      history: await loadSessionHistory(deps, user.id, profile.id, before ?? null, limit),
    });
  });

  app.get('/:id/review', async (c) => {
    const review = await loadSessionReview(deps, c.get('user').id, c.req.param('id'));
    if (!review) return c.json(errorResponse('not_found', 'Session not found'), 404);
    return c.json({ review });
  });

  app.post('/:id/attempts', async (c) => {
    const user = c.get('user');
    const body = await c.req.json().catch(() => null);
    const parsed = attemptSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(errorResponse('invalid_request', 'Invalid attempt payload'), 400);
    }

    const result = await recordSessionAttempt(deps, user.id, c.req.param('id'), parsed.data);
    if (!result.ok) {
      return c.json(errorResponse(result.code, result.message), result.status);
    }
    return c.json(result.response);
  });

  app.post('/:id/items/:sessionItemId/skip', async (c) => {
    const user = c.get('user');
    const result = await skipSessionItem(
      deps,
      user.id,
      c.req.param('id'),
      c.req.param('sessionItemId'),
    );
    if (!result.ok) {
      return c.json(errorResponse(result.code, result.message), result.status);
    }
    return c.json({ session: result.session });
  });

  return app;
}
