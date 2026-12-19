#!/usr/bin/env node
// pnpm android:build: prebuild (idempotent) -> machine-local Gradle settings -> expo run:android.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const app = path.join(root, 'apps', 'app');
const envRunner = path.join(root, 'tools', 'env', 'run.mjs');

function step(args, cwd = app) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: process.env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

step([envRunner, 'expo', 'prebuild', '--platform', 'android', '--no-install']);
step([path.join(here, 'local-properties.mjs')], root);
step([envRunner, 'expo', 'run:android', ...process.argv.slice(2)]);
