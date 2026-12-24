#!/usr/bin/env node
/**
 * Data-retention job. Dry-run by default; pass --apply to mutate.
 *
 * Policy (docs/13-safety-privacy.md):
 * - audio references cleared after 48 hours;
 * - conversation turns deleted, and the text of conversation reports cleared, after 90 days;
 * - shown media recommendations expire after 14 days;
 * - private generated items are retired after their TTL;
 * - the AI call log is deleted after 90 days.
 *
 * Hosted Supabase runs the same function hourly through pg_cron.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(path.join(root, file));
  } catch {
    // Optional env files.
  }
}

const apply = process.argv.includes('--apply');
const databaseUrl =
  process.env.DATABASE_URL ?? 'postgres://postgres:postgres@127.0.0.1:54329/postgres';
const client = new pg.Client({ connectionString: databaseUrl });

try {
  await client.connect();
  // Same function the hourly pg_cron job runs (migration 0032_retention_reports.sql).
  const { rows } = await client.query('SELECT public.run_retention($1) AS counts', [apply]);
  const counts = rows[0]?.counts ?? {};
  const mode = apply ? 'applied' : 'dry-run';
  console.log(
    `retention ${mode}: audio=${counts.audio ?? 0} transcripts=${counts.transcripts ?? 0} ` +
      `recommendations=${counts.recommendations ?? 0} items=${counts.items ?? 0} ` +
      `aiCalls=${counts.aiCalls ?? 0} reports=${counts.reports ?? 0}`,
  );
} catch (error) {
  console.error(`retention failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
