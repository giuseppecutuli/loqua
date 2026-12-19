#!/usr/bin/env node
/**
 * Reports whether the local Docker API image is older than the code it serves.
 *
 * The API container is built from services/api and the workspace packages; when those
 * change after the image was built, clients hit an API that no longer matches the app
 * (e.g. a CORS header or route the app now needs). Exit code 1 means rebuild.
 */
import { spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const compose = ['compose', '-f', path.join(root, 'infra', 'docker-compose.yml')];
const sources = ['services/api', 'packages', 'pnpm-lock.yaml', '.dockerignore'];
export const REBUILD_HINT = 'docker compose -f infra/docker-compose.yml up -d --build api';

function run(cmd, args) {
  const result = spawnSync(cmd, args, { cwd: root, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : null;
}

function newestSourceChange() {
  let newest = 0;
  const committed = run('git', ['log', '-1', '--format=%ct', '--', ...sources]);
  if (committed) newest = Number(committed) * 1000;
  const dirty = run('git', ['status', '--porcelain', '--', ...sources]) ?? '';
  for (const line of dirty.split(/\r?\n/).filter(Boolean)) {
    const file = line.slice(3).replace(/^"|"$/g, '').split(' -> ').pop();
    try {
      newest = Math.max(newest, statSync(path.join(root, file)).mtimeMs);
    } catch {
      // Deleted files have no mtime; the commit time covers them.
    }
  }
  return newest;
}

/** @returns {{ status: 'PASS' | 'WARN', detail: string }} */
export function checkApiFreshness() {
  const containerId = run('docker', [...compose, 'ps', '-q', 'api']);
  if (containerId === null) return { status: 'WARN', detail: 'docker not available' };
  if (!containerId) return { status: 'WARN', detail: 'API container not running (pnpm infra:up)' };
  const imageId = run('docker', ['inspect', '-f', '{{.Image}}', containerId.split(/\s+/)[0]]);
  const created = imageId && run('docker', ['image', 'inspect', '-f', '{{.Created}}', imageId]);
  if (!created) return { status: 'WARN', detail: 'cannot read API image creation time' };
  const builtAt = Date.parse(created);
  const changedAt = newestSourceChange();
  if (changedAt > builtAt) {
    return {
      status: 'WARN',
      detail: `image built ${new Date(builtAt).toISOString()}, sources changed ${new Date(changedAt).toISOString()}; rebuild: ${REBUILD_HINT}`,
    };
  }
  return { status: 'PASS', detail: `image built ${new Date(builtAt).toISOString()}` };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = checkApiFreshness();
  console.log(`${result.status.padEnd(4)} API image up to date - ${result.detail}`);
  process.exit(result.status === 'PASS' ? 0 : 1);
}
