import { describe, expect, it } from 'vitest';

import { estimateCostUsd, isDeepSeekPeak, isPricedModel, MODEL_BY_TIER } from './cost.js';

const OFF_PEAK = new Date('2026-12-21T19:00:00.000Z');
const PEAK = new Date('2026-12-21T07:00:00.000Z');
const WEEKEND = new Date('2026-12-20T07:00:00.000Z');

describe('text model pricing', () => {
  it('prices every text tier', () => {
    for (const tier of ['fast', 'balanced', 'reason'] as const) {
      expect(isPricedModel(MODEL_BY_TIER[tier])).toBe(true);
    }
  });

  it('knows the weekday peak windows in UTC', () => {
    expect(isDeepSeekPeak(PEAK)).toBe(true);
    expect(isDeepSeekPeak(OFF_PEAK)).toBe(false);
    expect(isDeepSeekPeak(WEEKEND)).toBe(false);
    expect(isDeepSeekPeak(new Date('2026-12-21T04:00:00.000Z'))).toBe(false);
    expect(isDeepSeekPeak(new Date('2026-12-21T10:00:00.000Z'))).toBe(false);
  });

  it('charges the peak rate, and assumes it when the time is unknown', () => {
    expect(estimateCostUsd('deepseek-flash', 1_000_000, 0, { at: OFF_PEAK })).toBe(0.15);
    expect(estimateCostUsd('deepseek-flash', 0, 1_000_000, { at: OFF_PEAK })).toBe(0.6);
    expect(estimateCostUsd('deepseek-flash', 1_000_000, 0, { at: PEAK })).toBe(0.3);
    expect(estimateCostUsd('deepseek-flash', 1_000_000, 0)).toBe(0.3);
  });

  it('bills provider-cached input tokens at the cache-hit rate', () => {
    expect(
      estimateCostUsd('deepseek-flash', 1_000_000, 0, { at: OFF_PEAK, cachedTokensIn: 1_000_000 }),
    ).toBe(0.003);
    // More cached tokens than input tokens can never make the call cheaper than all-cached.
    expect(
      estimateCostUsd('deepseek-flash', 1_000_000, 0, { at: OFF_PEAK, cachedTokensIn: 9_000_000 }),
    ).toBe(0.003);
  });
});
