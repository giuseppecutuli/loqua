#!/usr/bin/env node
// Creates (or refreshes) a local demo learner with real history: profile, consents, a
// completed placement, a few practice sessions and saved phrases. Everything goes through
// the Hono API, so the same domain rules apply as in the app. Local stack only; no AI calls.
//
//   pnpm seed:demo              create the demo user if missing
//   pnpm seed:demo --reset      delete and recreate it
//   pnpm seed:demo --android    also sign the emulator app in as the demo user
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createClient } from '@supabase/supabase-js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(path.join(root, file));
  } catch {
    // Optional env files.
  }
}

const args = new Set(process.argv.slice(2));
const reset = args.has('--reset');
const android = args.has('--android');
const sessionCount = 3;
const email = process.env.DEMO_EMAIL ?? 'demo@loqua.test';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishable =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
const apiUrl = process.env.EXPO_PUBLIC_API_URL;

function fail(message) {
  console.error(`seed:demo: ${message}`);
  process.exit(1);
}

if (!url || !publishable || !secret || !apiUrl) {
  fail(
    'EXPO_PUBLIC_SUPABASE_URL, publishable key, secret key and EXPO_PUBLIC_API_URL are required',
  );
}
for (const target of [url, apiUrl]) {
  const host = new URL(target).hostname;
  if (!['localhost', '127.0.0.1', '::1', '10.0.2.2'].includes(host)) {
    fail(`refusing to seed a non-local target (${host})`);
  }
}

const authOptions = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };
const admin = createClient(url, secret, { auth: authOptions });
const client = createClient(url, publishable, { auth: authOptions });

function uuidV7() {
  const bytes = randomBytes(16);
  const now = BigInt(Date.now());
  for (let i = 0; i < 6; i += 1) bytes[i] = Number((now >> BigInt(8 * (5 - i))) & 0xffn);
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function findUser() {
  for (let page = 1; page < 50; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`listUsers failed: ${error.message}`);
    const match = data.users.find((user) => user.email === email);
    if (match) return match;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function ensureUser() {
  const existing = await findUser();
  if (existing && reset) {
    const { error } = await admin.auth.admin.deleteUser(existing.id);
    if (error) fail(`deleteUser failed: ${error.message}`);
  } else if (existing) {
    return existing;
  }
  const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (error || !data.user) fail(`createUser failed: ${error?.message ?? 'no user'}`);
  return data.user;
}

async function signIn() {
  const link = await admin.auth.admin.generateLink({ type: 'magiclink', email });
  const tokenHash = link.data?.properties?.hashed_token;
  if (link.error || !tokenHash) fail(`generateLink failed: ${link.error?.message ?? 'no token'}`);
  const verified = await client.auth.verifyOtp({ type: 'magiclink', token_hash: tokenHash });
  if (verified.error || !verified.data.session) {
    fail(`verifyOtp failed: ${verified.error?.message ?? 'no session'}`);
  }
  return verified.data.session;
}

function api(token) {
  return async (route, init = {}) => {
    const response = await fetch(`${apiUrl}${route}`, {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        ...init.headers,
      },
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      fail(`${init.method ?? 'GET'} ${route} -> ${response.status} ${body?.error?.code ?? ''}`);
    }
    return body;
  };
}

function demoProfile(userId) {
  const now = new Date().toISOString();
  return {
    id: uuidV7(),
    userId,
    targetLang: 'en',
    nativeLang: 'it',
    uiLocale: 'it',
    explanationMode: 'target_simple',
    proficiencyFramework: 'CEFR',
    proficiencyEstimate: null,
    goal: 'work',
    dailyMinutes: 20,
    streakMode: 'flexible',
    timezone: 'Europe/Rome',
    interests: ['technology', 'film', 'travel'],
    selfAssessment: { grammar: 'B1', reading: 'B1', listening: 'A2' },
    onboardingCompleted: true,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

function demoConsents(userId) {
  const now = new Date().toISOString();
  return ['terms', 'privacy'].map((kind) => ({
    id: uuidV7(),
    userId,
    kind,
    version: '1',
    grantedAt: now,
    revokedAt: null,
    createdAt: now,
  }));
}

// Deterministic, imperfect answers: mostly the first option, every third the second one, so the
// learner model and the error notebook both get data.
function pickAnswer(item, index) {
  if (item.options?.length) {
    const option = item.options[index % 3 === 2 ? 1 : 0] ?? item.options[0];
    return { optionId: option.id };
  }
  return { text: index % 2 === 0 ? 'I have been working here' : 'I do not know' };
}

async function runPlacement(call) {
  let state = await call('/v1/assessments/placement/start', { method: 'POST' });
  let index = 0;
  while (state && index < 60) {
    if (state.completed || state.status === 'completed') return;
    const id = state.assessmentId;
    if (state.stage === 'writing') {
      state = await call(`/v1/assessments/${id}/writing/skip`, { method: 'POST' });
    } else if (state.stage === 'speaking') {
      state = await call(`/v1/assessments/${id}/speaking/skip`, { method: 'POST' });
    } else if (state.item) {
      const answer = pickAnswer(state.item, index);
      state = await call(`/v1/assessments/${id}/answer`, {
        method: 'POST',
        body: JSON.stringify({
          itemId: state.item.id,
          optionId: answer.optionId ?? state.item.options?.[0]?.id,
        }),
      });
    } else {
      return;
    }
    index += 1;
  }
}

async function runSession(call) {
  const started = await call('/v1/sessions', { method: 'POST' });
  let session = started.session;
  let index = 0;
  while (session?.current && index < 40) {
    const answer = pickAnswer(session.current.item, index);
    const result = await call(`/v1/sessions/${session.id}/attempts`, {
      method: 'POST',
      body: JSON.stringify({ sessionItemId: session.current.id, ...answer, latencyMs: 6000 }),
    });
    session = result.session;
    index += 1;
  }
  return index;
}

function signInEmulator(session) {
  const sdk =
    process.env.ANDROID_HOME ??
    process.env.ANDROID_SDK_ROOT ??
    path.join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk');
  const adb = path.join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
  if (!existsSync(adb)) fail(`adb not found at ${adb}`);
  const link = `loqua://login#access_token=${session.access_token}&refresh_token=${session.refresh_token}`;
  execFileSync(
    adb,
    ['shell', `am start -a android.intent.action.VIEW -d '${link}' app.loqua.mobile`],
    { stdio: 'ignore' },
  );
}

const user = await ensureUser();
const session = await signIn();
const call = api(session.access_token);

const current = await call('/v1/profile');
if (current?.profile?.onboardingCompleted && current.profile.proficiencyEstimate) {
  console.log(`seed:demo: ${email} already has history (use --reset to recreate)`);
} else {
  await call('/v1/profile', { method: 'PUT', body: JSON.stringify(demoProfile(user.id)) });
  await call('/v1/consents', {
    method: 'PUT',
    body: JSON.stringify({ consents: demoConsents(user.id) }),
  });
  await runPlacement(call);
  let answers = 0;
  for (let i = 0; i < sessionCount; i += 1) answers += await runSession(call);
  for (const text of ['to be on the same page', 'to look forward to', 'by the way']) {
    await call('/v1/phrases', {
      method: 'POST',
      body: JSON.stringify({ text, source: 'exercise', sourceRef: null }),
    });
  }
  const after = await call('/v1/profile');
  console.log(
    `seed:demo: ${email} ready - level ${after?.profile?.proficiencyEstimate ?? '?'}, ` +
      `${sessionCount} sessions, ${answers} answers, 3 phrases`,
  );
}

if (android) {
  signInEmulator(session);
  console.log('seed:demo: emulator app opened with the demo session');
} else {
  console.log(
    'seed:demo: sign in from Settings with the email above (magic link in Mailpit, http://127.0.0.1:54324)',
  );
}
