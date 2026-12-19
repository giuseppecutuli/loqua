import { describe, expect, it } from 'vitest';

import {
  AssemblyAiError,
  assemblyAiStreamingUrl,
  createAssemblyAiRestClient,
  issueAssemblyAiStreamingToken,
} from './assemblyai.js';

function fakeFetch(status: number, body: unknown, seen: Request[] = []): typeof fetch {
  return async (input, init) => {
    seen.push(new Request(input, init));
    return new Response(JSON.stringify(body), { status });
  };
}

describe('AssemblyAI direct streaming', () => {
  it('mints a short-lived token with the key in the header, never in the URL', async () => {
    const seen: Request[] = [];
    const token = await issueAssemblyAiStreamingToken({
      apiKey: 'secret-key',
      expiresInSeconds: 60,
      maxSessionSeconds: 120,
      fetch: fakeFetch(200, { token: 'tmp-123' }, seen),
    });
    expect(token).toBe('tmp-123');
    const request = seen[0];
    expect(request?.headers.get('authorization')).toBe('secret-key');
    const url = new URL(request?.url ?? '');
    expect(url.host).toBe('streaming.assemblyai.com');
    expect(url.searchParams.get('expires_in_seconds')).toBe('60');
    expect(url.searchParams.get('max_session_duration_seconds')).toBe('120');
    expect(url.toString()).not.toContain('secret-key');
  });

  it('fails with a typed error when the provider refuses', async () => {
    await expect(
      issueAssemblyAiStreamingToken({
        apiKey: 'k',
        expiresInSeconds: 60,
        maxSessionSeconds: 120,
        fetch: fakeFetch(401, { error: 'unauthorized' }),
      }),
    ).rejects.toBeInstanceOf(AssemblyAiError);
  });

  it('builds the socket URL for pcm16 audio and picks the multilingual model off English', () => {
    const en = new URL(
      assemblyAiStreamingUrl({ token: 't', sampleRate: 16_000, languageCode: 'en' }),
    );
    expect(en.protocol).toBe('wss:');
    expect(en.searchParams.get('encoding')).toBe('pcm_s16le');
    expect(en.searchParams.get('sample_rate')).toBe('16000');
    expect(en.searchParams.get('speech_model')).toBeNull();
    const es = new URL(
      assemblyAiStreamingUrl({ token: 't', sampleRate: 16_000, languageCode: 'es' }),
    );
    expect(es.searchParams.get('speech_model')).toBe('universal-streaming-multilingual');
  });
});

describe('AssemblyAI REST client', () => {
  it('uploads, creates the transcript and polls until completed', async () => {
    const paths: string[] = [];
    const replies: unknown[] = [
      { upload_url: 'https://cdn.example.test/a.wav' },
      { id: 'tr_1', status: 'queued' },
      { id: 'tr_1', status: 'processing' },
      { id: 'tr_1', status: 'completed', text: 'Hello there', audio_duration: 2 },
    ];
    const client = createAssemblyAiRestClient({
      apiKey: 'k',
      fetch: async (input) => {
        paths.push(new URL(String(input)).pathname);
        return new Response(JSON.stringify(replies.shift()), { status: 200 });
      },
    });
    const result = await client.transcripts.transcribe(
      { audio: new Uint8Array([1, 2]), language_code: 'en' },
      { pollingInterval: 1, pollingTimeout: 5_000 },
    );
    expect(paths).toEqual([
      '/v2/upload',
      '/v2/transcript',
      '/v2/transcript/tr_1',
      '/v2/transcript/tr_1',
    ]);
    expect(result).toMatchObject({ status: 'completed', text: 'Hello there', audio_duration: 2 });
  });
});
