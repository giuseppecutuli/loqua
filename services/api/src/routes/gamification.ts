import { Hono } from 'hono';

import type { AppEnv } from '../auth.js';
import { errorResponse } from '../http.js';
import type { AccountRepository } from '../repos/account.js';
import type { SessionStore } from '../repos/session.js';
import { loadLearnerActivity } from '../services/gamification/snapshot.js';

export interface GamificationRoutesDeps {
  readonly account: AccountRepository;
  readonly sessions: SessionStore;
  readonly now: () => Date;
}

export function createGamificationRoutes(deps: GamificationRoutesDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.get('/', async (c) => {
    const user = c.get('user');
    const snapshot = await deps.account.getLearner(user.id);
    if (!snapshot.profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    const { gamification } = await loadLearnerActivity(deps, user.id, snapshot.profile);
    return c.json({ gamification });
  });

  return app;
}
