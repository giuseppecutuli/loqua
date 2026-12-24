import { existsSync } from 'node:fs';
import path from 'node:path';

const SCRIPT = /\.[cm]?js$/;

/**
 * How to start pnpm without a shell, so arguments are never reinterpreted. On Windows it can be a
 * real executable or, installed with npm, a .cmd that only a shell can run: then its script runs
 * with Node.
 */
export function pnpmCommand(env = process.env, platform = process.platform) {
  const current = env.npm_execpath;
  if (current && /pnpm/i.test(path.basename(current)) && existsSync(current)) {
    return SCRIPT.test(current)
      ? { command: process.execPath, prefix: [current] }
      : { command: current, prefix: [] };
  }
  if (platform !== 'win32') return { command: 'pnpm', prefix: [] };
  for (const directory of (env.PATH ?? env.Path ?? '').split(path.delimiter).filter(Boolean)) {
    const executable = path.join(directory, 'pnpm.exe');
    if (existsSync(executable)) return { command: executable, prefix: [] };
    for (const file of ['pnpm.mjs', 'pnpm.cjs']) {
      const script = path.join(directory, 'node_modules', 'pnpm', 'bin', file);
      if (existsSync(script)) return { command: process.execPath, prefix: [script] };
    }
  }
  return { command: 'pnpm.exe', prefix: [] };
}
