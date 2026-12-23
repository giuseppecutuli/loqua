import { Hono } from 'hono';
import { z } from 'zod';

import type { AppEnv } from '../auth.js';
import { errorResponse } from '../http.js';
import { loadWordPlan, reviewWord, type WordServiceDeps } from '../services/words/practice.js';

const reviewSchema = z.object({
  word: z.string().min(1).max(60),
  known: z.boolean().default(false),
  answer: z.string().max(120).default(''),
  hintUsed: z.boolean().default(false),
  latencyMs: z.number().int().min(0).max(3_600_000).default(0),
});

export function createWordRoutes(deps: WordServiceDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.get('/', async (c) => {
    const user = c.get('user');
    const { profile } = await deps.account.getSnapshot(user.id);
    if (!profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    return c.json({ plan: await loadWordPlan(deps, user.id, profile) });
  });

  app.post('/reviews', async (c) => {
    const user = c.get('user');
    const parsed = reviewSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json(errorResponse('invalid_request', 'Invalid word review'), 400);
    }
    const { profile } = await deps.account.getSnapshot(user.id);
    if (!profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    const review = await reviewWord(deps, user.id, profile, parsed.data);
    if (!review) return c.json(errorResponse('not_found', 'Word not found'), 404);
    return c.json({ review });
  });

  return app;
}
