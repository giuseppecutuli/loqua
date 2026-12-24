import { describe, expect, it } from 'vitest';

import { ElevenLabsError, ElevenLabsSynthesizer, ELEVENLABS_DEFAULT_VOICES } from './elevenlabs.js';

function fakeFetch(response: Response, calls: { url: string; init: RequestInit }[]): typeof fetch {
  return async (input, init) => {
    calls.push({ url: String(input), init: init ?? {} });
    return response;
  };
}

describe('ElevenLabsSynthesizer', () => {
  it('resolves a native default voice per target language', () => {
    const tts = new ElevenLabsSynthesizer({ apiKey: 'k' });
    expect(tts.resolveVoice('en', 'default')).toBe(ELEVENLABS_DEFAULT_VOICES.en);
    expect(tts.resolveVoice('EN', 'default')).toBe(ELEVENLABS_DEFAULT_VOICES.en);
    expect(tts.resolveVoice('xx', 'default')).toBeNull();
    expect(tts.resolveVoice('en', 'GB')).toBe(ELEVENLABS_DEFAULT_VOICES['en-gb']);
    expect(tts.resolveVoice('en', 'ZZ')).toBeNull();
  });

  it('lets configuration override the voice for a language', () => {
    const tts = new ElevenLabsSynthesizer({ apiKey: 'k', voices: { en: 'custom-voice' } });
    expect(tts.resolveVoice('en', 'default')).toBe('custom-voice');
  });

  it('posts text to the voice endpoint and returns mp3 bytes', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const audio = new Uint8Array([73, 68, 51, 4]);
    const tts = new ElevenLabsSynthesizer({
      apiKey: 'secret',
      model: 'eleven_multilingual_v2',
      fetchImpl: fakeFetch(
        new Response(audio, { status: 200, headers: { 'content-type': 'audio/mpeg' } }),
        calls,
      ),
    });
    const result = await tts.synthesize({ text: 'Hello there.', voiceId: 'voice-1' });
    expect([...result.audio]).toEqual([...audio]);
    expect(result.contentType).toBe('audio/mpeg');
    expect(calls[0]?.url).toContain('/v1/text-to-speech/voice-1?output_format=mp3_44100_64');
    const headers = new Headers(calls[0]?.init.headers);
    expect(headers.get('xi-api-key')).toBe('secret');
    expect(JSON.parse(String(calls[0]?.init.body))).toMatchObject({
      text: 'Hello there.',
      model_id: 'eleven_multilingual_v2',
    });
  });

  it('maps exhausted credits to a quota error', async () => {
    const tts = new ElevenLabsSynthesizer({
      apiKey: 'k',
      fetchImpl: fakeFetch(
        Response.json({ detail: { status: 'quota_exceeded' } }, { status: 401 }),
        [],
      ),
    });
    await expect(tts.synthesize({ text: 'Hi', voiceId: 'v' })).rejects.toMatchObject({
      code: 'quota_exceeded',
    });
  });

  it('maps other failures to a provider error without leaking the body', async () => {
    const tts = new ElevenLabsSynthesizer({
      apiKey: 'k',
      fetchImpl: fakeFetch(new Response('boom', { status: 500 }), []),
    });
    const error = await tts.synthesize({ text: 'Hi', voiceId: 'v' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ElevenLabsError);
    expect(error).toMatchObject({ code: 'provider_error' });
  });

  it('rejects an empty audio payload', async () => {
    const tts = new ElevenLabsSynthesizer({
      apiKey: 'k',
      fetchImpl: fakeFetch(new Response(new Uint8Array(), { status: 200 }), []),
    });
    await expect(tts.synthesize({ text: 'Hi', voiceId: 'v' })).rejects.toMatchObject({
      code: 'empty_audio',
    });
  });
});
