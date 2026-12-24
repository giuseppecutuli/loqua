#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { androidPaths } from '../android/sdk.mjs';
import { pnpmCommand } from './pnpm.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
// --cloud (or LOQUA_TARGET=cloud) skips the local overrides and talks to Supabase Cloud, where
// the API is the Edge Function `api` (ADR-026).
const cliArgs = process.argv.slice(2);
const cloud = cliArgs[0] === '--cloud' || process.env.LOQUA_TARGET === 'cloud';
if (cliArgs[0] === '--cloud') cliArgs.shift();
for (const file of cloud ? ['.env'] : ['.env.local', '.env']) {
  try {
    process.loadEnvFile(path.join(root, file));
  } catch {
    // Optional override files.
  }
}
if (cloud) {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl || /127\.0\.0\.1|localhost/.test(supabaseUrl)) {
    console.error('--cloud needs EXPO_PUBLIC_SUPABASE_URL for the cloud project in .env');
    process.exit(2);
  }
  process.env.EXPO_PUBLIC_API_URL = `${supabaseUrl.replace(/\/$/, '')}/functions/v1/api`;
}

function prependPath(directories) {
  const current = process.env.PATH ?? process.env.Path ?? '';
  const existing = new Set(current.split(path.delimiter).filter(Boolean));
  const additions = directories.filter(
    (directory) => directory && existsSync(directory) && !existing.has(directory),
  );
  if (additions.length === 0) return;
  const next = [...additions, current].filter(Boolean).join(path.delimiter);
  process.env.PATH = next;
  if (process.platform === 'win32') process.env.Path = next;
}

function configureAndroidEnv() {
  const { sdk, javaHome } = androidPaths();
  if (sdk) {
    process.env.ANDROID_HOME ??= sdk;
    process.env.ANDROID_SDK_ROOT ??= sdk;
    prependPath([
      path.join(sdk, 'platform-tools'),
      path.join(sdk, 'emulator'),
      path.join(sdk, 'cmdline-tools', 'latest', 'bin'),
    ]);
  }
  if (javaHome) {
    process.env.JAVA_HOME ??= javaHome;
    prependPath([path.join(javaHome, 'bin')]);
  }
}

configureAndroidEnv();

const [command, ...args] = cliArgs;
if (!command) {
  console.error('usage: node tools/env/run.mjs <command> [...args]');
  process.exit(2);
}

const pnpm = pnpmCommand();
const result = spawnSync(pnpm.command, [...pnpm.prefix, 'exec', command, ...args], {
  cwd: process.cwd(),
  stdio: 'inherit',
  shell: false,
  env: process.env,
});

process.exit(result.status ?? 1);
