import type { BudgetGuard, CostLogEntry, CostSink, ModelTier } from './types.js';

interface ModelPrice {
  readonly input: number;
  readonly output: number;
  /** Input tokens the provider served from its own prompt cache. */
  readonly cachedInput?: number;
  /** Applied to every rate during the provider's peak hours. */
  readonly peakMultiplier?: number;
}

// DeepSeek list prices, checked 2026-12-21: https://api-docs.deepseek.com/quick_start/pricing
const DEEPSEEK_FLASH: ModelPrice = {
  input: 0.15,
  cachedInput: 0.003,
  output: 0.6,
  peakMultiplier: 2,
};

const PRICING_PER_MILLION: Readonly<Record<string, ModelPrice>> = {
  'deepseek-flash': DEEPSEEK_FLASH,
  'deepseek-v4-flash': DEEPSEEK_FLASH,
  'deepseek-v4-pro': { input: 0.66, cachedInput: 0.022, output: 1.98, peakMultiplier: 2 },
  'gemini-2.5-flash-lite': { input: 0.1, output: 0.4 },
  'gemini-2.5-flash': { input: 0.3, output: 2.5 },
  'gemini-2.5-pro': { input: 1.25, output: 10 },
  'gpt-5-mini': { input: 0.25, output: 2 },
  // Speech-to-text is billed by the second: tokensIn carries the seconds of audio.
  // List prices, 2026-12: $0.21 an hour for recordings, $0.15 an hour for live streams.
  'assemblyai-universal': { input: 0.21 / 3600 * 1_000_000, output: 0 },
  'assemblyai-streaming': { input: 0.15 / 3600 * 1_000_000, output: 0 },
  'browser-speech': { input: 0, output: 0 },
  // TTS is billed per character: tokensIn carries the character count.
  eleven_multilingual_v2: { input: 180, output: 0 },
  eleven_flash_v2_5: { input: 90, output: 0 },
};

export const MODEL_BY_TIER: Record<ModelTier, string> = {
  fast: 'deepseek-flash',
  balanced: 'deepseek-flash',
  reason: 'deepseek-flash',
  stt: 'assemblyai-universal',
  tts: 'eleven_multilingual_v2',
};

/** DeepSeek doubles its rates on weekdays, 01:00-04:00 and 06:00-10:00 UTC. */
export function isDeepSeekPeak(at: Date): boolean {
  const day = at.getUTCDay();
  if (day === 0 || day === 6) return false;
  const hour = at.getUTCHours();
  return (hour >= 1 && hour < 4) || (hour >= 6 && hour < 10);
}

export function isPricedModel(model: string): boolean {
  return Object.hasOwn(PRICING_PER_MILLION, model);
}

export interface CostOptions {
  /** Part of tokensIn that the provider billed as prompt-cache hits. */
  readonly cachedTokensIn?: number;
  /** When the call ran; without it the peak rate is assumed, so estimates are never too low. */
  readonly at?: Date;
}

export function estimateCostUsd(
  model: string,
  tokensIn: number,
  tokensOut: number,
  options: CostOptions = {},
): number {
  const price = PRICING_PER_MILLION[model];
  if (!price) return 0;
  const cached = Math.min(tokensIn, Math.max(0, options.cachedTokensIn ?? 0));
  const multiplier =
    price.peakMultiplier && (!options.at || isDeepSeekPeak(options.at)) ? price.peakMultiplier : 1;
  const cost =
    ((tokensIn - cached) * price.input +
      cached * (price.cachedInput ?? price.input) +
      tokensOut * price.output) /
    1_000_000;
  return Number((cost * multiplier).toFixed(8));
}

export class InMemoryCostSink implements CostSink {
  readonly entries: CostLogEntry[] = [];

  record(entry: CostLogEntry): void {
    this.entries.push(entry);
  }

  totalUsd(): number {
    return this.entries.reduce((total, entry) => total + entry.costUsd, 0);
  }
}

/** Single-process budget for tests, scripts and local dev; a global limit, users not split. */
export class InMemoryDailyBudget implements BudgetGuard {
  private readonly spendByDay = new Map<string, number>();

  constructor(
    private readonly limitUsd: number,
    private readonly dayKey: () => string = () => new Date().toISOString().slice(0, 10),
  ) {}

  canSpend(estimatedUsd: number): boolean {
    const current = this.spendByDay.get(this.dayKey()) ?? 0;
    return current + estimatedUsd <= this.limitUsd;
  }

  record(costUsd: number): void {
    const key = this.dayKey();
    this.spendByDay.set(key, (this.spendByDay.get(key) ?? 0) + costUsd);
  }
}
