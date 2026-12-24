import { Hono } from 'hono';

import type { AppEnv } from '../auth.js';
import { errorResponse } from '../http.js';
import type { AccountRepository } from '../repos/account.js';
import { loadCurriculumPlan, type CurriculumDeps } from '../services/curriculum.js';

export interface CurriculumRoutesDeps extends CurriculumDeps {
  readonly account: AccountRepository;
}

export function createCurriculumRoutes(deps: CurriculumRoutesDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.get('/', async (c) => {
    const user = c.get('user');
    const { profile } = await deps.account.getLearner(user.id);
    if (!profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    return c.json({ plan: await loadCurriculumPlan(deps, user.id, profile) });
  });

  return app;
}
