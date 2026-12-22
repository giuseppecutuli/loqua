import { Buffer } from 'node:buffer';

import { Hono } from 'hono';
import { z } from 'zod';

import type { AppEnv } from '../auth.js';
import { errorResponse } from '../http.js';
import type { TtsAudioStore } from '../repos/tts-audio.js';
import { synthesizeSpeech, TtsError, type TtsSynthesizer, type TtsUsage } from '../services/tts.js';

export interface TtsRoutesDeps {
  readonly tts?: TtsSynthesizer;
  readonly liveTts?: TtsSynthesizer;
  readonly store: TtsAudioStore;
  readonly usage?: TtsUsage;
}

/** Long enough for placement listening passages; the bank validator caps audioText at 3000. */
export const TTS_MAX_CHARACTERS = 3000;

const ttsInputSchema = z.object({
  text: z.string().trim().min(1).max(TTS_MAX_CHARACTERS),
  targetLang: z.string().trim().min(2).max(10),
  voice: z.string().trim().min(1).max(80).optional(),
});

function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64');
}

export function createTtsRoutes(deps: TtsRoutesDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.post('/', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = ttsInputSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(errorResponse('invalid_request', 'Invalid TTS payload'), 400);
    }
    if (!deps.tts) {
      return c.json(errorResponse('tts_unavailable', 'Server TTS is not configured'), 503);
    }
    try {
      const result = await synthesizeSpeech(
        {
          text: parsed.data.text,
          targetLang: parsed.data.targetLang,
          voice: parsed.data.voice ?? 'default',
          userId: c.get('user').id,
        },
        {
          synthesizer: deps.tts,
          liveSynthesizer: deps.liveTts,
          store: deps.store,
          usage: deps.usage,
        },
      );
      return c.json({
        audioBase64: toBase64(result.audio),
        contentType: result.contentType,
        cached: result.cached,
      });
    } catch (error) {
      if (error instanceof TtsError && error.code === 'unsupported_language') {
        return c.json(errorResponse('tts_unsupported_language', 'No voice for this language'), 422);
      }
      if (error instanceof TtsError && error.code === 'budget_exceeded') {
        return c.json(errorResponse('budget_exceeded', 'Daily AI budget reached'), 429);
      }
      return c.json(errorResponse('provider_error', 'TTS synthesis failed'), 502);
    }
  });

  return app;
}
