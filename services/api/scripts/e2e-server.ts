#!/usr/bin/env node
/**
 * The real API over in-memory stores, a stand-in for Supabase Auth and the exported web app: enough
 * to drive the whole interface in a browser without Docker, keys or network. Tests only: it accepts
 * any token and listens on this computer alone.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type RequestListener } from 'node:http';
import path from 'node:path';

import { createGateway } from '@loqua/ai';
import { FOUNDATION_ITEMS, skillIdFor } from '@loqua/content';
import { createLearnerProfile, type ConsentRecord } from '@loqua/core';

import { createApp } from '../src/app.js';
import { InMemoryAccountRepository } from '../src/repos/account.js';
import { InMemoryAssessmentRepository } from '../src/repos/assessment.js';
import { InMemoryProductEventStore } from '../src/repos/events.js';
import { InMemoryNotificationStore } from '../src/repos/notifications.js';
import { InMemorySessionRepository } from '../src/repos/session.js';
import { seededMediaStore } from '../src/test-support/media.js';

const HOST = '127.0.0.1';
const SIGN_IN_DELAY_MS = 1_000;
const [webRoot, apiPort, authPort, webPort] = process.argv.slice(2);
if (!webRoot || !apiPort || !authPort || !webPort) {
  throw new Error('usage: e2e-server.ts <web folder> <api port> <auth port> <web port>');
}

const now = new Date();
const createdAt = now.toISOString();
const userId = '11111111-1111-4111-8111-111111111111';
const profile = createLearnerProfile(
  {
    goal: 'work',
    dailyMinutes: 20,
    timezone: 'Europe/Rome',
    interests: ['technology'],
    selfAssessment: {
      grammar: 'B1',
      vocabulary: 'B1',
      reading: 'B1',
      listening: 'B1',
      pragmatics: 'B1',
    },
  },
  { id: '22222222-2222-4222-8222-222222222222', userId, now },
);
if (!profile.ok) throw new Error('profile fixture failed');

const consents: readonly ConsentRecord[] = (['terms', 'privacy'] as const).map((kind) => ({
  id: `consent-${kind}`,
  userId,
  kind,
  version: '1',
  grantedAt: createdAt,
  revokedAt: null,
  createdAt,
}));
const account = new InMemoryAccountRepository();
account.seed(userId, {
  profile: { ...profile.value, onboardingCompleted: true, proficiencyEstimate: 'B1' },
  consents,
  devices: [],
  settings: null,
  data: {},
});

const app = createApp({
  ai: createGateway({
    provider: {
      name: 'none',
      complete: async () => {
        throw new Error('No AI in the interface tests');
      },
    },
  }),
  auth: async () => ({ id: userId, email: null, role: 'authenticated', isAnonymous: true }),
  account,
  assessments: new InMemoryAssessmentRepository(
    FOUNDATION_ITEMS.map((item) => ({
      ...item,
      options: [...item.options],
      targetLang: 'en',
      skillId: skillIdFor('en', item.skill),
      ...(item.wordBank ? { wordBank: [...item.wordBank] } : {}),
      ...(item.choices ? { choices: [...item.choices] } : {}),
    })),
  ),
  sessions: new InMemorySessionRepository(),
  media: seededMediaStore(now),
  notifications: new InMemoryNotificationStore(),
  events: new InMemoryProductEventStore(),
  corsOrigins: [`http://localhost:${webPort}`],
});

const api: RequestListener = async (request, response) => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (typeof value === 'string') headers.set(name, value);
  }
  const method = request.method ?? 'GET';
  const result = await app.request(`http://localhost${request.url ?? '/'}`, {
    method,
    headers,
    ...(['GET', 'HEAD', 'OPTIONS'].includes(method) ? {} : { body: Buffer.concat(chunks) }),
  });
  response.writeHead(result.status, Object.fromEntries(result.headers));
  response.end(Buffer.from(await result.arrayBuffer()));
};

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const auth: RequestListener = async (request, response) => {
  const headers = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': '*',
    'content-type': 'application/json',
  };
  if (request.method === 'OPTIONS') {
    response.writeHead(204, headers);
    response.end();
    return;
  }
  // Slow on purpose: a screen opened from a link must wait for the sign-in.
  await new Promise((resolve) => setTimeout(resolve, SIGN_IN_DELAY_MS));
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const user = {
    id: userId,
    aud: 'authenticated',
    role: 'authenticated',
    is_anonymous: true,
    app_metadata: {},
    user_metadata: {},
    created_at: createdAt,
  };
  const claims = { sub: userId, exp: expiresAt, role: 'authenticated' };
  response.writeHead(200, headers);
  response.end(
    JSON.stringify(
      request.url?.includes('/user')
        ? user
        : {
            access_token: `${encode({ alg: 'none' })}.${encode(claims)}.x`,
            token_type: 'bearer',
            expires_in: 3600,
            expires_at: expiresAt,
            refresh_token: 'test',
            user,
          },
    ),
  );
};

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};
const root = path.resolve(webRoot);
const web: RequestListener = (request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  const wanted = path.join(root, decodeURIComponent(pathname));
  const served = wanted.startsWith(root) && existsSync(wanted) && statSync(wanted).isFile();
  const file = served ? wanted : path.join(root, 'index.html');
  response.writeHead(200, {
    'content-type': CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream',
  });
  createReadStream(file).pipe(response);
};

createServer(api).listen(Number(apiPort), HOST);
createServer(auth).listen(Number(authPort), HOST);
createServer(web).listen(Number(webPort), HOST, () => console.log('ready'));
