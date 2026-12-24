import type { MiddlewareHandler } from 'hono';

import type { AppEnv } from '../auth.js';
import { errorResponse } from '../http.js';

export interface RateLimit {
  readonly requests: number;
  readonly windowMs: number;
}

/** Far above normal use: opening the home screen takes about ten requests. */
export const DEFAULT_RATE_LIMIT: RateLimit = { requests: 240, windowMs: 60_000 };

interface Window {
  readonly startedAt: number;
  readonly count: number;
}

/**
 * Limits each learner's requests in a time window. Counters live in the memory of one server or
 * edge instance: it stops loops and abuse from one client, while spending is capped in Postgres.
 */
export function rateLimit(limit: RateLimit, now: () => Date): MiddlewareHandler<AppEnv> {
  const windows = new Map<string, Window>();
  let sweptAt = 0;

  return async (c, next) => {
    const at = now().getTime();
    if (at - sweptAt >= limit.windowMs) {
      for (const [key, window] of windows) {
        if (at - window.startedAt >= limit.windowMs) windows.delete(key);
      }
      sweptAt = at;
    }
    const userId = c.get('user').id;
    const current = windows.get(userId);
    const window =
      current && at - current.startedAt < limit.windowMs
        ? { ...current, count: current.count + 1 }
        : { startedAt: at, count: 1 };
    windows.set(userId, window);
    if (window.count > limit.requests) {
      c.header('retry-after', String(Math.ceil((window.startedAt + limit.windowMs - at) / 1000)));
      return c.json(errorResponse('rate_limited', 'Too many requests'), 429);
    }
    await next();
    return undefined;
  };
}
