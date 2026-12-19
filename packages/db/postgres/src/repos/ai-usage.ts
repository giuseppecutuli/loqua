import { generateUuidV7 } from '@loqua/core';
import type { Pool } from 'pg';

/** Structural copy of the gateway's cost log entry, so this package does not import @loqua/ai. */
export interface AiCallRecord {
  readonly userId: string | null;
  readonly promptId: string;
  readonly promptVersion: number;
  readonly provider: string;
  readonly model: string;
  readonly tier: string;
  readonly status: string;
  readonly tokensIn: number;
  readonly tokensOut: number;
  readonly costUsd: number;
  readonly latencyMs: number;
  readonly cached: boolean;
  readonly repairs: number;
  readonly inputHash: string;
}

export interface AiUsageLimits {
  /** Per-learner daily budget (docs/06-ai-harness.md §10.1). */
  readonly perUserUsd: number;
  /** Ceiling across all learners for one UTC day. */
  readonly globalUsd: number;
}

export const GLOBAL_AI_SCOPE = 'global';

/**
 * Cost sink and budget guard backed by Postgres, so spend survives restarts and is shared by
 * every API instance (Node server or Edge Function isolates).
 */
export class PostgresAiUsageStore {
  constructor(
    private readonly pool: Pool,
    private readonly limits: AiUsageLimits,
    private readonly now: () => Date = () => new Date(),
  ) {}

  private day(): string {
    return this.now().toISOString().slice(0, 10);
  }

  async canSpend(estimatedUsd: number, userId?: string | null): Promise<boolean> {
    const scopes = userId ? [GLOBAL_AI_SCOPE, userId] : [GLOBAL_AI_SCOPE];
    const result = await this.pool.query<{ scope: string; cost_usd: number }>(
      `SELECT scope, cost_usd FROM public.ai_usage_daily WHERE day = $1 AND scope = ANY($2::text[])`,
      [this.day(), scopes],
    );
    const spent = new Map(result.rows.map((row) => [row.scope, Number(row.cost_usd)]));
    if ((spent.get(GLOBAL_AI_SCOPE) ?? 0) + estimatedUsd > this.limits.globalUsd) return false;
    if (userId && (spent.get(userId) ?? 0) + estimatedUsd > this.limits.perUserUsd) return false;
    return true;
  }

  /** Spend is materialized by record(entry) below; the gateway's budget hook has nothing to add. */
  record(_costUsd: number, _userId?: string | null): void {}

  async recordCall(entry: AiCallRecord): Promise<void> {
    const createdAt = this.now().toISOString();
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO public.ai_calls
           (id, user_id, prompt_id, prompt_version, provider, model, tier, status, tokens_in,
            tokens_out, cost_usd, latency_ms, cached, repairs, input_hash, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [
          generateUuidV7(),
          entry.userId,
          entry.promptId,
          entry.promptVersion,
          entry.provider,
          entry.model,
          entry.tier,
          entry.status,
          entry.tokensIn,
          entry.tokensOut,
          entry.costUsd,
          entry.latencyMs,
          entry.cached,
          entry.repairs,
          entry.inputHash,
          createdAt,
        ],
      );
      const scopes = entry.userId ? [GLOBAL_AI_SCOPE, entry.userId] : [GLOBAL_AI_SCOPE];
      for (const scope of scopes) {
        await client.query(
          `INSERT INTO public.ai_usage_daily (day, scope, cost_usd, calls, created_at, updated_at)
           VALUES ($1, $2, $3, 1, $4, $4)
           ON CONFLICT (day, scope) DO UPDATE
             SET cost_usd = public.ai_usage_daily.cost_usd + EXCLUDED.cost_usd,
                 calls = public.ai_usage_daily.calls + 1,
                 updated_at = EXCLUDED.updated_at`,
          [this.day(), scope, entry.costUsd, createdAt],
        );
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }
}
