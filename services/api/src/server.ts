import { fileURLToPath } from 'node:url';

import { serve } from '@hono/node-server';

import { ApiConfigError, buildApi } from './bootstrap.js';

for (const file of ['../../../.env.local', '../../../.env']) {
  try {
    process.loadEnvFile(fileURLToPath(new URL(file, import.meta.url)));
  } catch {
    // Environment variables may be injected by the host instead.
  }
}

let built;
try {
  built = buildApi(process.env);
} catch (error) {
  if (error instanceof ApiConfigError) {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
  throw error;
}
const { app, pool } = built;

const port = Number(process.env.PORT ?? '8787');
serve({ fetch: app.fetch, port }, (info) => {
  process.stdout.write(`loqua api listening on http://127.0.0.1:${info.port}\n`);
});

process.on('SIGINT', () => {
  void pool.end().finally(() => process.exit(0));
});
process.on('SIGTERM', () => {
  void pool.end().finally(() => process.exit(0));
});
