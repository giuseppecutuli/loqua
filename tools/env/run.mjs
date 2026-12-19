#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { androidPaths } from '../android/sdk.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(path.join(root, file));
  } catch {
    // Optional override files.
  }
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

const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error('usage: node tools/env/run.mjs <command> [...args]');
  process.exit(2);
}

const pnpm = process.platform === 'win32' ? 'pnpm.exe' : 'pnpm';
const result = spawnSync(pnpm, ['exec', command, ...args], {
  cwd: process.cwd(),
  stdio: 'inherit',
  shell: false,
  env: process.env,
});

process.exit(result.status ?? 1);
