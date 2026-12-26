#!/usr/bin/env node
/**
 * Interface tests on the exported web app, with no Docker, keys or network: today's lesson, the
 * problem report, films and situations, the practice on mistakes and on saved phrases, the
 * theory, progress and the dark theme.
 */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { pnpmCommand } from '../env/pnpm.mjs';
import { launchBrowser } from './browser.mjs';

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
    await page.getByTestId('today-minutes-10').click();
    await text('6 domande').waitFor();
    await page.getByTestId('today-minutes-20').click();
    await page.getByTestId('today-start').click();
    await text('Domanda 1 di 12').waitFor();
  });
  await step('a problem in an exercise can be reported', async () => {
    const { session } = await call('POST', '/sessions');
    const { item } = session.current;
    assert.ok(item.options.length > 0, 'the first exercise has no options');
    await page.getByTestId('exercise-instruction').waitFor();
    await page.getByText(item.options[0].text, { exact: true }).last().click();
    await page.getByTestId('report-open').click();
    await page.getByTestId('report-wrong').click();
    await page.getByTestId('report-send').click();
    await page.getByTestId('report-sent').waitFor();
    const { feedback } = await call('GET', '/feedback');
    assert.deepEqual(
      feedback.map(({ targetType, targetId, kind }) => ({ targetType, targetId, kind })),
      [{ targetType: 'exercise', targetId: item.id, kind: 'wrong' }],
    );
  });
  await studyToday();
  await step('the home screen names a difficulty to overcome', async () => {
    await page.goto(webUrl);
    await page.getByTestId('today-difficulty').waitFor();
  });
  await step('the theory starts from the mistakes and leads to exercises on the rule', async () => {
    await page.goto(`${webUrl}/practice`);
    await page.getByTestId('practice-theory').click();
    await page.getByTestId('theory-for-you').first().waitFor();
    await page.getByTestId('theory-article_jobs').click();
    await page.getByTestId('theory-rule').waitFor();
    await page.getByTestId('theory-practise').click();
    await text(/Domanda 1 di/).waitFor();
  });
  await step('past sessions can be opened from Progress', async () => {
    await page.goto(`${webUrl}/progress`);
    await page.getByTestId('progress-history').click();
    await page.getByTestId('history-lesson').first().click();
    await page.getByTestId('review-answer').first().waitFor();
  });
  await step('completed goals give their points', async () => {
    const { gamification } = await call('GET', '/gamification');
    const earned = gamification.quests.filter((quest) => quest.completed);
    assert.ok(earned.length > 0, 'no goal completed');
    assert.ok(gamification.xpToday >= earned.reduce((sum, quest) => sum + quest.xp, 0));
  });
  await step('a film can be found, started, finished and told back', async () => {
    await page.goto(`${webUrl}/practice`);
    await page.getByTestId('practice-library').click();
    await page.getByTestId('library-movie').click();
    await page.locator('[data-testid^="title-movie"]').first().click();
    await page.getByTestId('title-new').waitFor();
    assert.deepEqual((await call('GET', '/media/progress')).progress, [], 'opening started it');
    await page.getByTestId('title-start').click();
    await page.getByTestId('title-guide').waitFor();
    await page.goto(`${webUrl}/practice`);
    await page.getByTestId('practice-continue').click();
    await page.getByTestId('title-finish').click();
    await page.getByTestId('title-finished').waitFor();
    await page.getByTestId('reflection-send').waitFor();
    const { progress } = await call('GET', '/media/progress');
    assert.deepEqual(
      progress.map((entry) => entry.status),
      ['finished'],
    );
  });
  await step('a title that does not fit leaves the suggestions', async () => {
    await page.goto(`${webUrl}/library`);
    const first = page.locator('[data-testid^="title-"]').first();
    const id = await first.getAttribute('data-testid');
    await first.click();
    await page.getByTestId('title-reject').click();
    await page.getByTestId('title-reject-too_hard').click();
    await page.getByTestId('library-taste').waitFor();
    await page.getByTestId(id).waitFor({ state: 'detached' });
  });
  await step('situations can be browsed by topic', async () => {
    await page.goto(`${webUrl}/talk`);
    await page.getByTestId('topic-travel').click();
    await page.getByTestId('scenarios-level-B1').waitFor();
    await page.getByTestId('scenario-open').filter({ visible: true }).first().click();
    await page.getByTestId('scenario-start').waitFor();
  });
  await step('mistakes can be practised from Practice', async () => {
    await page.goto(`${webUrl}/practice`);
    await page.getByTestId('errors-start').click();
    await text(/Domanda 1 di/).waitFor();
  });
  await step('a saved phrase can be completed', async () => {
    await call('POST', '/phrases', { text: 'Take your time', source: 'manual' });
    await page.goto(`${webUrl}/practice`);
    await page.getByTestId('practice-phrases').click();
    await page.getByTestId('phrases-start').click();
    const sentence = await page.getByTestId('exercise-sentence').innerText();
    const missing = 'Take your time'.split(' ').find((word) => !sentence.includes(word));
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
  browser = await launchBrowser();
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
