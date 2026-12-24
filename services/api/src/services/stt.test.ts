import { InMemoryCostSink } from '@loqua/ai';
import { describe, expect, it, vi } from 'vitest';

import { meterStream, meterTranscriber, SttBudgetError } from './stt.js';

const audio = new Uint8Array([1, 2, 3]);
const spoken = { text: 'Hello', durationSec: 3600, languageCode: 'en' };

function usage(allowed: boolean) {
  const costSink = new InMemoryCostSink();
  return { costSink, budget: { canSpend: vi.fn(() => allowed), record: vi.fn() } };
}

describe('speech-to-text costs', () => {
  it('books the length of the recording on the learner', async () => {
    const metered = usage(true);
    const result = await meterTranscriber(async () => spoken, metered)(audio, 'en', 'user-1');
    expect(result.text).toBe('Hello');
    expect(metered.costSink.entries).toHaveLength(1);
    expect(metered.costSink.entries[0]).toMatchObject({ userId: 'user-1', tier: 'stt' });
    expect(metered.costSink.entries[0]?.costUsd).toBeCloseTo(0.21);
  });

  it('never calls the provider once the budget is used up', async () => {
    const provider = vi.fn(async () => spoken);
    const metered = usage(false);
    await expect(meterTranscriber(provider, metered)(audio, 'en', 'user-1')).rejects.toThrow(
      SttBudgetError,
    );
    await expect(meterStream(provider, 'user-1', metered)).rejects.toThrow(SttBudgetError);
    expect(provider).not.toHaveBeenCalled();
  });

  it('books live audio when the token is issued', async () => {
    const metered = usage(true);
    expect(await meterStream(async () => 'token', 'user-1', metered)).toBe('token');
    expect(metered.costSink.entries[0]?.costUsd).toBeGreaterThan(0);
  });
});
