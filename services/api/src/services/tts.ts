import { createHash } from 'node:crypto';

import { estimateCostUsd, type BudgetGuard, type CostSink } from '@loqua/ai';
import type { TtsAudioStore } from '@loqua/db-postgres';

/** Provider-agnostic speech synthesizer (ElevenLabs in production, fakes in tests). */
export interface TtsSynthesizer {
  readonly provider: string;
  readonly model: string;
  /** Provider voice for a target language, or null when the language has no native voice. */
  resolveVoice(targetLang: string, voice: string): string | null;
  synthesize(input: {
    readonly text: string;
    readonly voiceId: string;
  }): Promise<{ readonly audio: Uint8Array; readonly contentType: string }>;
}

export interface TtsUsage {
  readonly budget: BudgetGuard;
  readonly costSink: CostSink;
}

export type TtsErrorCode = 'unsupported_language' | 'budget_exceeded' | 'provider_error';

export class TtsError extends Error {
  readonly code: TtsErrorCode;

  constructor(code: TtsErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'TtsError';
    this.code = code;
  }
}

export const TTS_PROMPT_ID = 'tts.synthesize';

/** Normalizes whitespace so trivially different copies of one sentence share a cache entry. */
export function normalizeSpeechText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function ttsCacheKey(text: string, targetLang: string, voice: string): string {
  return createHash('sha256')
    .update(
      `${targetLang.trim().toLowerCase()}\u0000${voice.trim()}\u0000${normalizeSpeechText(text)}`,
    )
    .digest('hex');
}

export interface SpeechRequest {
  readonly text: string;
  readonly targetLang: string;
  readonly voice: string;
  /** null for offline batches not made on behalf of a learner. */
  readonly userId: string | null;
}

export interface SpeechDeps {
  readonly synthesizer: TtsSynthesizer;
  /** Cheaper model for text that has no stored audio yet (chat replies, learner sentences). */
  readonly liveSynthesizer?: TtsSynthesizer;
  readonly store: TtsAudioStore;
  readonly usage?: TtsUsage;
}

export interface SpeechResult {
  readonly audio: Uint8Array;
  readonly contentType: string;
  readonly cached: boolean;
  readonly characters: number;
}

export interface ResolvedSpeech {
  readonly key: string;
  readonly text: string;
  readonly voiceId: string;
}

export function resolveSpeech(
  synthesizer: TtsSynthesizer,
  input: Pick<SpeechRequest, 'text' | 'targetLang' | 'voice'>,
): ResolvedSpeech {
  const voiceId = synthesizer.resolveVoice(input.targetLang, input.voice);
  if (!voiceId) throw new TtsError('unsupported_language', 'No native voice for this language');
  const text = normalizeSpeechText(input.text);
  const key = ttsCacheKey(
    text,
    input.targetLang,
    `${synthesizer.provider}:${synthesizer.model}:${voiceId}`,
  );
  return { key, text, voiceId };
}

/**
 * Cache-first speech synthesis. Audio is content (not learner data): one entry per sentence and
 * voice, shared by every learner and persisted, so each sentence is paid for once.
 */
export async function synthesizeSpeech(
  input: SpeechRequest,
  deps: SpeechDeps,
): Promise<SpeechResult> {
  const stored = resolveSpeech(deps.synthesizer, input);
  const synthesizer = deps.liveSynthesizer ?? deps.synthesizer;
  const resolved = resolveSpeech(synthesizer, input);
  const cached =
    (await deps.store.get(stored.key)) ??
    (resolved.key === stored.key ? null : await deps.store.get(resolved.key));
  if (cached) {
    return {
      audio: cached.audio,
      contentType: cached.contentType,
      cached: true,
      characters: cached.characters,
    };
  }

  const characters = resolved.text.length;
  const { model, provider } = synthesizer;
  const costUsd = estimateCostUsd(model, characters, 0);
  if (deps.usage && !(await deps.usage.budget.canSpend(costUsd, input.userId))) {
    throw new TtsError('budget_exceeded', 'Daily AI budget reached');
  }

  const started = Date.now();
  let synthesized: { readonly audio: Uint8Array; readonly contentType: string };
  try {
    synthesized = await synthesizer.synthesize({
      text: resolved.text,
      voiceId: resolved.voiceId,
    });
  } catch (error) {
    await deps.usage?.costSink.record({
      userId: input.userId,
      provider,
      model,
      promptId: TTS_PROMPT_ID,
      promptVersion: 1,
      tokensIn: characters,
      tokensOut: 0,
      costUsd: 0,
      latencyMs: Date.now() - started,
      cached: false,
      repairs: 0,
      status: 'provider_error',
      inputHash: resolved.key,
      tier: 'tts',
    });
    throw new TtsError('provider_error', 'TTS provider failed', { cause: error });
  }

  await deps.store.put({
    key: resolved.key,
    targetLang: input.targetLang.trim().toLowerCase(),
    provider,
    model,
    voice: resolved.voiceId,
    contentType: synthesized.contentType,
    audio: synthesized.audio,
    characters,
  });
  if (deps.usage) {
    // The cost sink also books the spend against the daily budget (as for the AI gateway).
    await deps.usage.costSink.record({
      userId: input.userId,
      provider,
      model,
      promptId: TTS_PROMPT_ID,
      promptVersion: 1,
      tokensIn: characters,
      tokensOut: 0,
      costUsd,
      latencyMs: Date.now() - started,
      cached: false,
      repairs: 0,
      status: 'ok',
      inputHash: resolved.key,
      tier: 'tts',
    });
  }
  return { ...synthesized, cached: false, characters };
}
