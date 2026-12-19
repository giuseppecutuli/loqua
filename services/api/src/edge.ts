import { Hono } from 'hono';

import { buildApi, type ApiEnv } from './bootstrap.js';

/** Path prefix Supabase gives the function: https://<ref>.supabase.co/functions/v1/api/... */
export const EDGE_FUNCTION_PREFIX = '/api';

/**
 * Fetch handler for the Supabase Edge Function. One isolate serves many requests, so the API
 * is built once per isolate with a single Postgres connection.
 */
export function createEdgeHandler(env: ApiEnv): (request: Request) => Response | Promise<Response> {
  const { app } = buildApi({ NODE_ENV: 'production', ...env }, { maxConnections: 1 });
  const root = new Hono();
  root.route(EDGE_FUNCTION_PREFIX, app);
  return root.fetch;
}
