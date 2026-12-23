import { wordPath } from '@loqua/content';
import {
  createLearnerProfile,
  createSavedPhrase,
  wordPlanSchema,
  type WordPlan,
} from '@loqua/core';
import { Hono } from 'hono';
import { beforeEach, describe, expect, it } from 'vitest';

import type { AppEnv } from '../../auth.js';
import { InMemoryAccountRepository } from '../../repos/account.js';
import { InMemoryAssessmentRepository } from '../../repos/assessment.js';
import { InMemorySessionRepository } from '../../repos/session.js';
import { createWordRoutes } from '../../routes/words.js';

const PROFILES = { 'user-1': 'profile-1', 'user-2': 'profile-2' } as const;
const [first, second, third, fourth] = wordPath('en');
if (!first || !second || !third || !fourth) throw new Error('word path is empty');

let now: Date;
let account: InMemoryAccountRepository;
let sessions: InMemorySessionRepository;

function seedProfiles() {
  for (const [userId, id] of Object.entries(PROFILES)) {
    const profile = createLearnerProfile(
      {
        goal: 'work',
        dailyMinutes: 9,
        timezone: 'Europe/Rome',
        interests: ['technology'],
        selfAssessment: {
          grammar: 'A1',
          vocabulary: 'A1',
          reading: 'A1',
          listening: 'A1',
          pragmatics: 'A1',
        },
      },
      { id, userId, now },
    );
    if (!profile.ok) throw new Error('profile fixture failed');
    account.seed(userId, {
      profile: profile.value,
      consents: [],
      devices: [],
      settings: null,
      data: { attempts: [] },
    });
  }
}

function appFor(userId: string) {
  const app = new Hono<AppEnv>();
  app.use('*', async (c, next) => {
    c.set('user', { id: userId, email: null, role: 'authenticated', isAnonymous: false });
    await next();
  });
  const assessments = new InMemoryAssessmentRepository([], () => now);
  app.route('/', createWordRoutes({ account, assessments, sessions, now: () => now }));
  return app;
}

async function plan(userId = 'user-1'): Promise<WordPlan> {
  const body = (await (await appFor(userId).request('/')).json()) as { plan: unknown };
  return wordPlanSchema.parse(body.plan);
}

async function review(body: Record<string, unknown>, userId = 'user-1') {
  const response = await appFor(userId).request('/reviews', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await response.json()) as { review?: { correct: boolean; dueAt: string } };
  return { status: response.status, review: json.review };
}

const words = (value: WordPlan) => value.words.map((entry) => entry.word);

beforeEach(() => {
  now = new Date('2026-12-23T10:00:00.000Z');
  account = new InMemoryAccountRepository();
  sessions = new InMemorySessionRepository();
  seedProfiles();
});

describe('word practice', () => {
  it('starts with the most used words, a few per day', async () => {
    const value = await plan();
    expect(words(value)).toEqual([first, second, third]);
    expect(value).toMatchObject({ learned: 0, started: 0, total: wordPath('en').length });
  });

  it('needs a profile', async () => {
    expect((await appFor('nobody').request('/')).status).toBe(409);
  });

  it('grades on the server, schedules the word and gives points once', async () => {
    const result = await review({ word: first, answer: first, latencyMs: 900 });
    expect(result).toMatchObject({ status: 200, review: { correct: true } });
    const wait = Date.parse(result.review?.dueAt ?? '') - now.getTime();
    expect(wait).toBeGreaterThan(6 * 3_600_000);
    expect(wait).toBeLessThan(36 * 3_600_000);
    expect(sessions.xpEvents).toHaveLength(1);
    expect(words(await plan())).toEqual([second, third]);

    const repeated = await review({ word: first, answer: 'nope' });
    expect(repeated.review?.dueAt).toBe(result.review?.dueAt);
    expect(sessions.reviews).toHaveLength(1);
  });

  it('brings a wrong word back first, the next day', async () => {
    expect((await review({ word: second, answer: 'nope' })).review?.correct).toBe(false);
    now = new Date(now.getTime() + 60 * 60_000);
    // The practice already repeated it until it was right: once a day is enough.
    expect(words(await plan())).toEqual([first, third]);
    await review({ word: second, answer: second });
    expect(sessions.reviews).toHaveLength(1);
    now = new Date(now.getTime() + 24 * 60 * 60_000);
    const value = await plan();
    expect(value.words[0]).toMatchObject({ word: second, stage: 'learning' });
    expect(sessions.xpEvents).toHaveLength(0);
  });

  it('settles a known word at once without using up a new one', async () => {
    const result = await review({ word: first, known: true });
    expect(Date.parse(result.review?.dueAt ?? '') - now.getTime()).toBeGreaterThan(86_400_000);
    const value = await plan();
    expect(words(value)).toEqual([second, third, fourth]);
    expect(value.learned).toBe(1);
    expect(sessions.xpEvents).toHaveLength(0);
  });

  it('does not take "I know it" for a word already in practice', async () => {
    await review({ word: first, answer: 'nope' });
    now = new Date(now.getTime() + 24 * 60 * 60_000);
    expect((await review({ word: first, known: true })).review?.correct).toBe(false);
    expect(sessions.xpEvents).toHaveLength(0);
  });

  it('puts saved words first and ignores saved sentences', async () => {
    for (const [index, text] of ['Could you help me?', 'Airline'].entries()) {
      await account.upsertSavedPhrase(
        createSavedPhrase({
          id: `phrase-${index}`,
          userId: 'user-1',
          profileId: 'profile-1',
          targetLang: 'en',
          text,
          source: 'exercise',
          now,
        }),
      );
    }
    expect(words(await plan())).toEqual(['airline', first, second]);
  });

  it('refuses words outside the dictionary and bad payloads', async () => {
    expect((await review({ word: 'zzzz', answer: 'zzzz' })).status).toBe(404);
    expect((await review({ answer: 'x' })).status).toBe(400);
  });

  it('keeps vocabulary out of lesson reviews and apart between learners', async () => {
    await review({ word: first, answer: 'nope' });
    const later = new Date(now.getTime() + 86_400_000);
    expect(await sessions.listDueSrsCards('user-1', 'profile-1', later, 10)).toEqual([]);
    expect((await plan('user-2')).started).toBe(0);
  });
});
