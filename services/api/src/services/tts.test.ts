import { InMemoryCostSink, type BudgetGuard } from '@loqua/ai';
import { describe, expect, it } from 'vitest';

import { InMemoryTtsAudioStore } from '../repos/tts-audio.js';
import {
  normalizeSpeechText,
  synthesizeSpeech,
  TtsError,
  ttsCacheKey,
  type TtsSynthesizer,
} from './tts.js';

function fakeSynthesizer(counter: { calls: number }): TtsSynthesizer {
  return {
    provider: 'fake',
    model: 'eleven_multilingual_v2',
    resolveVoice: (targetLang) => (targetLang.toLowerCase() === 'en' ? 'voice-en' : null),
    synthesize: async ({ text }) => {
      counter.calls += 1;
      return { audio: new TextEncoder().encode(text), contentType: 'audio/mpeg' };
    },
  };
}

function budget(allow: boolean): BudgetGuard & { asked: number[] } {
  const asked: number[] = [];
  return {
    asked,
    canSpend: (usd) => {
      asked.push(usd);
      return allow;
    },
    record: () => undefined,
  };
}

const request = {
  text: 'Check-out is at eleven.',
  targetLang: 'en',
  voice: 'default',
  userId: 'u1',
};

describe('synthesizeSpeech', () => {
  it('pays for a sentence once and serves later requests from the persistent cache', async () => {
    const counter = { calls: 0 };
    const store = new InMemoryTtsAudioStore();
    const costSink = new InMemoryCostSink();
    const deps = {
      synthesizer: fakeSynthesizer(counter),
      store,
      usage: { budget: budget(true), costSink },
    };

    const first = await synthesizeSpeech(request, deps);
    const second = await synthesizeSpeech(
      { ...request, text: '  Check-out is   at eleven. ' },
      deps,
    );

    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(counter.calls).toBe(1);
    expect(store.size()).toBe(1);
    expect(costSink.entries).toHaveLength(1);
    expect(costSink.entries[0]).toMatchObject({
      promptId: 'tts.synthesize',
      tier: 'tts',
      status: 'ok',
      userId: 'u1',
      tokensIn: request.text.length,
    });
    expect(costSink.entries[0]?.costUsd).toBeGreaterThan(0);
  });

  it('prefers stored bank audio, then pays the live model for one-off sentences', async () => {
    const bank = { calls: 0 };
    const live = { calls: 0 };
    const store = new InMemoryTtsAudioStore();
    const synthesizer = fakeSynthesizer(bank);
    const liveSynthesizer = { ...fakeSynthesizer(live), model: 'eleven_flash_v2_5' };
    await synthesizeSpeech(request, { synthesizer, store });

    const stored = await synthesizeSpeech(request, { synthesizer, liveSynthesizer, store });
    const reply = { ...request, text: 'What would you like to drink?' };
    const first = await synthesizeSpeech(reply, { synthesizer, liveSynthesizer, store });
    const second = await synthesizeSpeech(reply, { synthesizer, liveSynthesizer, store });

    expect(stored.cached).toBe(true);
    expect([first.cached, second.cached]).toEqual([false, true]);
    expect([bank.calls, live.calls]).toEqual([1, 1]);
  });

  it('blocks synthesis when the daily budget is exhausted, without calling the provider', async () => {
    const counter = { calls: 0 };
    const guard = budget(false);
    const result = synthesizeSpeech(request, {
      synthesizer: fakeSynthesizer(counter),
      store: new InMemoryTtsAudioStore(),
      usage: { budget: guard, costSink: new InMemoryCostSink() },
    });
    await expect(result).rejects.toMatchObject({ code: 'budget_exceeded' });
    expect(counter.calls).toBe(0);
    expect(guard.asked[0]).toBeGreaterThan(0);
  });

  it('refuses languages without a native voice', async () => {
    const error = await synthesizeSpeech(
      { ...request, targetLang: 'xx' },
      { synthesizer: fakeSynthesizer({ calls: 0 }), store: new InMemoryTtsAudioStore() },
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TtsError);
    expect(error).toMatchObject({ code: 'unsupported_language' });
  });

  it('logs failed provider calls at zero cost and stores nothing', async () => {
    const store = new InMemoryTtsAudioStore();
    const costSink = new InMemoryCostSink();
    const synthesizer: TtsSynthesizer = {
      ...fakeSynthesizer({ calls: 0 }),
      synthesize: async () => {
        throw new Error('down');
      },
    };
    await expect(
      synthesizeSpeech(request, { synthesizer, store, usage: { budget: budget(true), costSink } }),
    ).rejects.toMatchObject({ code: 'provider_error' });
    expect(store.size()).toBe(0);
    expect(costSink.entries[0]).toMatchObject({ status: 'provider_error', costUsd: 0 });
  });
});

describe('ttsCacheKey', () => {
  it('separates voices and languages but ignores whitespace noise', () => {
    const base = ttsCacheKey('Hello there', 'en', 'v1');
    expect(ttsCacheKey(' Hello   there ', 'EN', 'v1')).toBe(base);
    expect(ttsCacheKey('Hello there', 'en', 'v2')).not.toBe(base);
    expect(ttsCacheKey('Hello there', 'it', 'v1')).not.toBe(base);
    expect(normalizeSpeechText('a \n b')).toBe('a b');
  });
});
