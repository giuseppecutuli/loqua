#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const recorded = process.argv.includes('--recorded');

// Node runs the tools directly: a package-manager binary is not on every PATH.
const [args, cwd] = recorded
  ? [
      ['node_modules/vitest/vitest.mjs', 'run', 'packages/ai/src/eval.recorded.test.ts', '--reporter=dot'],
      root,
    ]
  : [['--import', 'tsx', 'scripts/eval-live.ts'], path.join(root, 'services/api')];

const result = spawnSync(process.execPath, args, {
  cwd,
  stdio: 'inherit',
  env: { ...process.env, ...(recorded ? { CI: '1' } : {}), NO_COLOR: '1' },
});
if (result.error) console.error(`eval: ${result.error.message}`);

process.exit(result.status ?? 1);
