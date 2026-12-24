import { createHash } from 'node:crypto';

import { estimateCostUsd, MODEL_BY_TIER, type BudgetGuard, type CostSink } from '@loqua/ai';

export interface Transcription {
  readonly text: string;
  readonly durationSec: number;
  readonly languageCode: string | null;
}

export type ProviderTranscriber = (
  audio: Uint8Array,
  languageCode?: string,
) => Promise<Transcription>;

/** Transcribes on behalf of a learner, whose daily budget pays for it. */
export type Transcriber = (
  audio: Uint8Array,
  languageCode: string,
  userId: string,
) => Promise<Transcription>;

export interface SttUsage {
  readonly budget: BudgetGuard;
  readonly costSink: CostSink;
}

export class SttBudgetError extends Error {
  override readonly name = 'SttBudgetError';
}

const STT_PROVIDER = 'assemblyai';
const STREAMING_MODEL = 'assemblyai-streaming';
/** A typical answer; the real length is only known once it is transcribed. */
const EXPECTED_SECONDS = 30;

async function assertBudget(usage: SttUsage, model: string, userId: string): Promise<void> {
  if (!(await usage.budget.canSpend(estimateCostUsd(model, EXPECTED_SECONDS, 0), userId))) {
    throw new SttBudgetError('Daily AI budget reached');
  }
}

async function book(
  usage: SttUsage,
  entry: {
    readonly userId: string;
    readonly model: string;
    readonly promptId: string;
    readonly seconds: number;
    readonly latencyMs: number;
    readonly inputHash: string;
  },
): Promise<void> {
  await usage.costSink.record({
    userId: entry.userId,
    provider: STT_PROVIDER,
    model: entry.model,
    promptId: entry.promptId,
    promptVersion: 1,
    tokensIn: entry.seconds,
    tokensOut: 0,
    costUsd: estimateCostUsd(entry.model, entry.seconds, 0),
    latencyMs: entry.latencyMs,
    cached: false,
    repairs: 0,
    status: 'ok',
    inputHash: entry.inputHash,
    tier: 'stt',
  });
}

export function meterTranscriber(transcribe: ProviderTranscriber, usage?: SttUsage): Transcriber {
  return async (audio, languageCode, userId) => {
    if (usage) await assertBudget(usage, MODEL_BY_TIER.stt, userId);
    const started = Date.now();
    const result = await transcribe(audio, languageCode);
    if (usage) {
      await book(usage, {
        userId,
        model: MODEL_BY_TIER.stt,
        promptId: 'stt.transcribe',
        seconds: Math.ceil(result.durationSec),
        latencyMs: Date.now() - started,
        inputHash: createHash('sha256').update(audio).digest('hex'),
      });
    }
    return result;
  };
}

/**
 * Live audio goes from the app straight to the provider, so its real length is unknown here:
 * each token is booked as one typical answer.
 */
export async function meterStream<Result>(
  issue: () => Promise<Result>,
  userId: string,
  usage?: SttUsage,
): Promise<Result> {
  if (usage) await assertBudget(usage, STREAMING_MODEL, userId);
  const started = Date.now();
  const result = await issue();
  if (usage) {
    await book(usage, {
      userId,
      model: STREAMING_MODEL,
      promptId: 'stt.stream',
      seconds: EXPECTED_SECONDS,
      latencyMs: Date.now() - started,
      inputHash: createHash('sha256').update(`${userId}:${started}`).digest('hex'),
    });
  }
  return result;
}
