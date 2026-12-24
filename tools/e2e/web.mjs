#!/usr/bin/env node
/**
 * Interface tests on the exported web app, with no Docker, keys or network: today's lesson, the
 * practice on mistakes and on saved phrases, progress and the dark theme.
 */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';

import { pnpmCommand } from '../env/pnpm.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORTS = { api: 18787, auth: 18788, web: 18789 };
const webUrl = `http://localhost:${PORTS.web}`;
const apiUrl = `http://localhost:${PORTS.api}`;
const pnpm = pnpmCommand();

function buildWeb(output) {
  const args = ['--filter', '@loqua/app', 'exec', 'expo', 'export', '-p', 'web'];
  const built = spawnSync(pnpm.command, [...pnpm.prefix, ...args, '--output-dir', output], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      EXPO_NO_TELEMETRY: '1',
      EXPO_NO_DOTENV: '1',
      EXPO_PUBLIC_API_URL: apiUrl,
      EXPO_PUBLIC_SUPABASE_URL: `http://localhost:${PORTS.auth}`,
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test',
    },
  });
  if (built.status !== 0) throw new Error(`web build failed\n${built.stderr}`);
}

async function startServer(output) {
  const api = path.join(root, 'services/api');
  const child = spawn(
    process.execPath,
    [
      path.join(api, 'node_modules/tsx/dist/cli.mjs'),
      'scripts/e2e-server.ts',
      output,
      ...[PORTS.api, PORTS.auth, PORTS.web].map(String),
    ],
    { cwd: api, stdio: ['ignore', 'pipe', 'inherit', 'ipc'] },
  );
  await new Promise((resolve, reject) => {
    child.stdout.on('data', (data) => String(data).includes('ready') && resolve());
    child.on('exit', (code) => reject(new Error(`test server stopped (${code})`)));
  });
  return child;
}

/** Playwright's own browser, or the one installed on the computer. */
async function launch() {
  const failures = [];
  for (const options of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try {
      return await chromium.launch(options);
    } catch (error) {
      failures.push(error.message.split('\n')[0]);
    }
  }
  throw new Error(`no browser: ${failures.join(' | ')}`);
}

async function call(method, route, body) {
  const response = await fetch(`${apiUrl}/v1${route}`, {
    method,
    headers: { authorization: 'Bearer test', 'content-type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return response.json();
}

/** Answers today's lesson, always with the last option, so that some answers are wrong. */
async function studyToday() {
  let { session } = await call('POST', '/sessions');
  while (session.current) {
    const { id, item } = session.current;
    const optionId = item.options.at(-1)?.id;
    const done = optionId
      ? await call('POST', `/sessions/${session.id}/attempts`, { sessionItemId: id, optionId })
      : await call('POST', `/sessions/${session.id}/items/${id}/skip`);
    assert.ok(done.session, `answer refused: ${JSON.stringify(done)}`);
    session = done.session;
  }
}

async function run(page) {
  const step = async (name, check) => {
    await check();
    console.log(`PASS ${name}`);
  };
  const text = (value) => page.getByText(value).first();

  await step('a learner without mistakes is told so', async () => {
    await page.goto(`${webUrl}/session?practice=errors`);
    await text(/Nessun errore recente/).waitFor();
  });
  await step("today's lesson matches what the home screen says", async () => {
    await page.goto(webUrl);
    await text('12 domande').waitFor();
    await page.getByTestId('today-start').click();
    await text('Domanda 1 di 12').waitFor();
  });
  await studyToday();
  await step('mistakes can be practised from Practice', async () => {
    await page.goto(`${webUrl}/practice`);
    await page.getByTestId('errors-start').click();
    await text(/Domanda 1 di/).waitFor();
  });
  await step('a saved phrase can be completed', async () => {
    await call('POST', '/phrases', { text: 'Take your time', source: 'manual' });
    await page.goto(`${webUrl}/practice`);
    await page.getByTestId('phrases-start').click();
    const sentence = await text(/___/).innerText();
    const words = sentence.split(' ');
    const missing = 'Take your time'.split(' ')[words.indexOf('___')];
    await page.getByTestId('phrase-input').fill(missing);
    await page.keyboard.press('Enter');
    await text('Corretto.').waitFor();
    await page.getByTestId('phrase-next').click();
    await page.getByTestId('phrases-done').waitFor();
  });
  await step('progress shows the week, the goal and the milestones', async () => {
    await page.goto(`${webUrl}/progress`);
    await text(/Prossimo obiettivo/).waitFor();
    await page.getByTestId('badges').waitFor();
  });
  await step('the dark theme follows the system', async () => {
    const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const light = await background();
    await page.emulateMedia({ colorScheme: 'dark' });
    assert.notEqual(await background(), light);
  });
}

const output = await mkdtemp(path.join(os.tmpdir(), 'loqua-e2e-'));
let server = null;
let browser = null;
try {
  buildWeb(output);
  server = await startServer(output);
  browser = await launch();
  const page = await browser.newPage({
    locale: 'it-IT',
    colorScheme: 'light',
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(20_000);
  const crashes = [];
  const problems = [];
  page.on('pageerror', (error) => crashes.push(error.message));
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('requestfailed', (request) =>
    problems.push(`${request.method()} ${request.url()} ${request.failure()?.errorText}`),
  );
  page.on(
    'response',
    (response) =>
      response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`),
  );
  try {
    await run(page);
  } catch (error) {
    const visible = await page.locator('body').innerText();
    console.error(`page ${page.url()}\n${visible}\n${[...crashes, ...problems].join('\n')}`);
    throw error;
  }
  assert.deepEqual(crashes, [], 'the page reported errors');
} finally {
  await browser?.close();
  server?.kill();
  await rm(output, { recursive: true, force: true });
}
