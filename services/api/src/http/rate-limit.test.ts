import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';

import type { AppEnv } from '../auth.js';
import { rateLimit } from './rate-limit.js';

describe('rate limit', () => {
  it('stops one learner, not the others, until the window ends', async () => {
    let at = Date.parse('2026-12-24T10:00:00.000Z');
    const app = new Hono<AppEnv>();
    app.use('*', async (c, next) => {
      const id = c.req.header('x-user') ?? '';
      c.set('user', { id, email: null, role: 'authenticated', isAnonymous: false });
      await next();
    });
    app.use('*', rateLimit({ requests: 2, windowMs: 60_000 }, () => new Date(at)));
    app.get('/', (c) => c.text('ok'));
    const call = (user: string) => app.request('/', { headers: { 'x-user': user } });

    expect((await call('a')).status).toBe(200);
    expect((await call('a')).status).toBe(200);
    at += 20_000;
    const refused = await call('a');
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBe('40');
    expect((await call('b')).status).toBe(200);
    at += 40_000;
    expect((await call('a')).status).toBe(200);
  });
});
