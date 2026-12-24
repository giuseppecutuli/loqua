import { buildWeekInsights } from '@loqua/core';
import { Hono } from 'hono';

import type { AppEnv } from '../auth.js';
import { errorResponse } from '../http.js';
import type { AccountRepository } from '../repos/account.js';
import type { SessionStore } from '../repos/session.js';
import { TOPIC_TITLES, loadErrorTopics } from '../services/errors.js';

export interface InsightsRoutesDeps {
  readonly account: AccountRepository;
  readonly sessions: SessionStore;
  readonly now: () => Date;
}

const MAX_TOPICS = 10;

export function createInsightsRoutes(deps: InsightsRoutesDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.get('/', async (c) => {
    const user = c.get('user');
    const snapshot = await deps.account.getLearner(user.id);
    if (!snapshot.profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }
    const now = deps.now();
    const since = new Date(now.getTime() - 28 * 86_400_000).toISOString();
    const [attempts, xpEvents, errors, history, errorTopics] = await Promise.all([
      deps.sessions.listAttemptsSince(user.id, since),
      deps.sessions.listXpEvents(user.id, since),
      deps.sessions.listErrorEventsSince(user.id, since),
      deps.sessions.getActivityHistory(user.id, snapshot.profile.timezone),
      loadErrorTopics(deps, user.id, snapshot.profile.timezone),
    ]);
    const insights = buildWeekInsights({
      now,
      timeZone: snapshot.profile.timezone,
      activeDays: history.activeDays,
      attempts: attempts.map((attempt) => ({
        correct: attempt.correct,
        createdAt: attempt.createdAt,
      })),
      xpEvents: xpEvents.map((event) => ({
        amount: event.amount,
        createdAt: event.createdAt,
      })),
      errors: errors.map((error) => ({
        createdAt: error.createdAt,
        ruleId: error.ruleId,
        errorType: error.errorType,
      })),
    });
    const errorHeatmap = insights.errorHeatmap.map((entry) => ({
      ...entry,
      title: TOPIC_TITLES.get(entry.ruleId ?? entry.errorType) ?? null,
    }));
    const review = insights.review && {
      ...insights.review,
      goal: {
        ...insights.review.goal,
        topic: errorTopics.find((topic) => topic.stage !== 'overcome')?.title ?? null,
      },
    };
    return c.json({
      insights: {
        ...insights,
        errorHeatmap,
        errorTopics: errorTopics.slice(0, MAX_TOPICS),
        ...(review ? { review } : {}),
      },
    });
  });

  return app;
}
