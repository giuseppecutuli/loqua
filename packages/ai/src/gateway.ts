import { canonicalize, sha256Hex } from '@loqua/core';

import { estimateCostUsd, isPricedModel, MODEL_BY_TIER } from './cost.js';
import { getPrompt, type RegisteredPrompt } from './registry.js';
import type {
  AiCache,
  AiMeta,
  AiProvider,
  AiRequest,
  AiResult,
  BudgetGuard,
  CostSink,
  ModelTier,
} from './types.js';

export type GatewayErrorCode =
  | 'unknown_prompt'
  | 'invalid_input'
  | 'budget_blocked'
  | 'provider_error'
  | 'schema_error';

export class AiGatewayError extends Error {
  constructor(
    readonly code: GatewayErrorCode,
    message: string,
    readonly meta?: AiMeta,
  ) {
    super(message);
    this.name = 'AiGatewayError';
  }
}

export interface GatewayOptions {
  readonly provider: AiProvider;
  readonly cache?: AiCache;
  readonly costSink?: CostSink;
  readonly budget?: BudgetGuard;
  readonly models?: Partial<Record<ModelTier, string>>;
  readonly now?: () => number;
}

export interface AiGateway {
  call<TInput, TOutput>(request: AiRequest<TInput, TOutput>): Promise<AiResult<TOutput>>;
}

/** Output assumed by the pre-call budget check; the real usage is recorded afterwards. */
const ESTIMATED_TOKENS_OUT = 1_000;

export function createGateway(options: GatewayOptions): AiGateway {
  const now = options.now ?? (() => Date.now());

  return {
    async call<TInput, TOutput>(request: AiRequest<TInput, TOutput>): Promise<AiResult<TOutput>> {
      let prompt: RegisteredPrompt;
      try {
        prompt = getPrompt(request.promptId, request.promptVersion);
      } catch {
        throw new AiGatewayError(
          'unknown_prompt',
          `Unknown prompt ${request.promptId}@${request.promptVersion}`,
        );
      }

      let input: unknown;
      try {
        input = prompt.parseInput(request.input);
      } catch (error) {
        throw new AiGatewayError(
          'invalid_input',
          error instanceof Error ? error.message : 'Invalid prompt input',
        );
      }

      const model = options.models?.[request.tier] ?? MODEL_BY_TIER[request.tier];
      const user = prompt.renderUser(input);
      const cacheKey =
        request.cacheKey ??
        (await sha256Hex(
          canonicalize({ promptId: request.promptId, promptVersion: request.promptVersion, input }),
        ));

      // Scoped per learner and prompt: a caller-supplied key must never reach another learner's data.
      const cache = prompt.cacheable ? options.cache : undefined;
      const storageKey = [request.userId ?? '', request.promptId, request.promptVersion, cacheKey].join('|');

      const cached = await cache?.get(storageKey);
      if (cached) {
        const parsed = request.schema.safeParse(cached.data);
        if (parsed.success) {
          return {
            data: parsed.data,
            meta: { ...cached.meta, cached: true, status: 'cached', costUsd: 0 },
          };
        }
      }

      const estimatedTokensIn = Math.ceil((prompt.systemPrompt.length + user.length) / 4);
      const estimatedUsd = estimateCostUsd(
        model,
        estimatedTokensIn,
        Math.min(prompt.maxOutputTokens, ESTIMATED_TOKENS_OUT),
      );
      if (options.budget && !(await options.budget.canSpend(estimatedUsd, request.userId ?? null))) {
        const blockedMeta: AiMeta = {
          provider: options.provider.name,
          model,
          promptId: request.promptId,
          promptVersion: request.promptVersion,
          tokensIn: 0,
          tokensOut: 0,
          costUsd: 0,
          latencyMs: 0,
          cached: false,
          repairs: 0,
          status: 'budget_blocked',
        };
        await options.costSink?.record({
          ...blockedMeta,
          userId: request.userId ?? null,
          inputHash: cacheKey,
          tier: request.tier,
        });
        throw new AiGatewayError('budget_blocked', 'Daily AI budget exceeded', blockedMeta);
      }

      const maxRepairs = request.maxRepairs ?? 2;
      const attempts = maxRepairs + 1;
      const startedAt = now();
      let tokensIn = 0;
      let tokensOut = 0;
      let tokensInCached = 0;
      let costUsd = 0;
      let previousError: string | undefined;
      let providerName = options.provider.name;
      let responseModel = model;

      for (let attempt = 0; attempt < attempts; attempt += 1) {
        let response;
        try {
          response = await options.provider.complete({
            system: prompt.systemPrompt,
            user,
            model,
            tier: request.tier,
            temperature: prompt.temperature,
            maxOutputTokens: prompt.maxOutputTokens,
            attempt,
            previousError,
            signal: request.signal,
          });
        } catch (error) {
          const meta: AiMeta = {
            provider: providerName,
            model: responseModel,
            promptId: request.promptId,
            promptVersion: request.promptVersion,
            tokensIn,
            tokensOut,
            tokensInCached,
            costUsd,
            latencyMs: now() - startedAt,
            cached: false,
            repairs: attempt,
            status: 'provider_error',
          };
          // Earlier attempts were billed even though this one failed.
          if (costUsd > 0) await options.budget?.record(costUsd, request.userId ?? null);
          await options.costSink?.record({
            ...meta,
            userId: request.userId ?? null,
            inputHash: cacheKey,
            tier: request.tier,
          });
          throw new AiGatewayError(
            'provider_error',
            error instanceof Error ? error.message : 'Provider failed',
            meta,
          );
        }

        providerName = response.provider;
        responseModel = response.model;
        tokensIn += response.tokensIn;
        tokensOut += response.tokensOut;
        tokensInCached += response.tokensInCached ?? 0;
        // Providers may answer with a versioned model name; it must never be priced as free.
        costUsd += estimateCostUsd(
          isPricedModel(response.model) ? response.model : model,
          response.tokensIn,
          response.tokensOut,
          { cachedTokensIn: response.tokensInCached, at: new Date(now()) },
        );

        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(response.text);
        } catch {
          previousError = 'Response is not valid JSON';
          continue;
        }

        const parsed = request.schema.safeParse(parsedJson);
        if (!parsed.success) {
          previousError = parsed.error.issues
            .slice(0, 5)
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join('; ');
          continue;
        }

        const meta: AiMeta = {
          provider: providerName,
          model: responseModel,
          promptId: request.promptId,
          promptVersion: request.promptVersion,
          tokensIn,
          tokensOut,
          tokensInCached,
          costUsd,
          latencyMs: now() - startedAt,
          cached: false,
          repairs: attempt,
          status: 'ok',
        };
        await options.budget?.record(costUsd, request.userId ?? null);
        await options.costSink?.record({
          ...meta,
          userId: request.userId ?? null,
          inputHash: cacheKey,
          tier: request.tier,
        });
        await cache?.set(storageKey, { data: parsed.data, meta });
        return { data: parsed.data, meta };
      }

      const failedMeta: AiMeta = {
        provider: providerName,
        model: responseModel,
        promptId: request.promptId,
        promptVersion: request.promptVersion,
        tokensIn,
        tokensOut,
        tokensInCached,
        costUsd,
        latencyMs: now() - startedAt,
        cached: false,
        repairs: maxRepairs,
        status: 'schema_error',
      };
      await options.budget?.record(costUsd, request.userId ?? null);
      await options.costSink?.record({
        ...failedMeta,
        userId: request.userId ?? null,
        inputHash: cacheKey,
        tier: request.tier,
      });
      throw new AiGatewayError(
        'schema_error',
        previousError ?? 'Model output did not match the schema',
        failedMeta,
      );
    },
  };
}
