export const ASSEMBLYAI_BASE_URL = 'https://api.assemblyai.com';

export type AssemblyAiErrorCode =
  'transcription_failed' | 'timeout' | 'empty_transcript' | 'provider_error';

export class AssemblyAiError extends Error {
  readonly code: AssemblyAiErrorCode;

  constructor(code: AssemblyAiErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'AssemblyAiError';
    this.code = code;
  }
}

export interface AssemblyAiTranscribeParams {
  readonly audio: Uint8Array;
  readonly languageCode?: string;
}

export interface AssemblyAiTranscriptResult {
  readonly text?: string | null;
  readonly audio_duration?: number | null;
  readonly language_code?: string | null;
  readonly status: string;
}

export interface AssemblyAiClientLike {
  readonly transcripts: {
    transcribe(
      params: { audio: Uint8Array; language_code?: string },
      options?: { pollingInterval?: number; pollingTimeout?: number },
    ): Promise<AssemblyAiTranscriptResult>;
  };
}

export interface AssemblyAiTranscriberOptions {
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly client?: AssemblyAiClientLike;
  readonly pollIntervalMs?: number;
  readonly timeoutMs?: number;
}

export interface TranscribeInput {
  readonly audio: Uint8Array;
  readonly languageCode?: string;
  readonly signal?: AbortSignal;
}

export interface TranscribeResult {
  readonly text: string;
  readonly durationSec: number;
  readonly languageCode: string | null;
}

function readField(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;
}

function optionalString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function optionalNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Minimal REST client (upload -> transcript -> poll). Uses plain fetch so it runs in Node and
 * in Deno-based Edge Functions; the official SDK pulls in a Node WebSocket library.
 */
export function createAssemblyAiRestClient(options: {
  readonly apiKey: string;
  readonly baseUrl?: string;
  readonly fetch?: typeof fetch;
}): AssemblyAiClientLike {
  const base = options.baseUrl ?? ASSEMBLYAI_BASE_URL;
  const doFetch = options.fetch ?? fetch;
  const call = async (path: string, init: RequestInit): Promise<unknown> => {
    const response = await doFetch(`${base}${path}`, {
      ...init,
      headers: { authorization: options.apiKey, ...init.headers },
    });
    if (!response.ok) {
      throw new AssemblyAiError('provider_error', `AssemblyAI ${path} ${response.status}`);
    }
    return response.json();
  };
  const toResult = (body: unknown): AssemblyAiTranscriptResult => ({
    status: optionalString(readField(body, 'status')) ?? 'error',
    text: optionalString(readField(body, 'text')),
    audio_duration: optionalNumber(readField(body, 'audio_duration')),
    language_code: optionalString(readField(body, 'language_code')),
  });
  return {
    transcripts: {
      async transcribe(params, pollOptions) {
        const upload = await call('/v2/upload', {
          method: 'POST',
          headers: { 'content-type': 'application/octet-stream' },
          body: new Blob([new Uint8Array(params.audio)]),
        });
        const uploadUrl = optionalString(readField(upload, 'upload_url'));
        if (!uploadUrl)
          throw new AssemblyAiError('provider_error', 'AssemblyAI upload_url missing');
        const created = await call('/v2/transcript', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            audio_url: uploadUrl,
            ...(params.language_code ? { language_code: params.language_code } : {}),
          }),
        });
        const id = optionalString(readField(created, 'id'));
        if (!id) throw new AssemblyAiError('provider_error', 'AssemblyAI transcript id missing');
        const interval = pollOptions?.pollingInterval ?? 3000;
        const deadline = Date.now() + (pollOptions?.pollingTimeout ?? 120_000);
        let result = toResult(created);
        while (result.status === 'queued' || result.status === 'processing') {
          if (Date.now() > deadline) {
            throw new AssemblyAiError('timeout', 'AssemblyAI transcription timed out');
          }
          await sleep(interval);
          result = toResult(
            await call(`/v2/transcript/${encodeURIComponent(id)}`, { method: 'GET' }),
          );
        }
        return result;
      },
    },
  };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new AssemblyAiError('timeout', 'AssemblyAI transcription timed out'));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export class AssemblyAiTranscriber {
  readonly name = 'assemblyai';
  private readonly client: AssemblyAiClientLike;
  private readonly pollIntervalMs: number;
  private readonly timeoutMs: number;

  constructor(options: AssemblyAiTranscriberOptions) {
    this.pollIntervalMs = options.pollIntervalMs ?? 3000;
    this.timeoutMs = options.timeoutMs ?? 120_000;
    if (options.client) {
      this.client = options.client;
      return;
    }
    if (!options.apiKey) {
      throw new Error('AssemblyAI apiKey or client is required');
    }
    this.client = createAssemblyAiRestClient({
      apiKey: options.apiKey,
      ...(options.baseUrl ? { baseUrl: options.baseUrl } : {}),
    });
  }

  async transcribe(input: TranscribeInput): Promise<TranscribeResult> {
    if (input.signal?.aborted) {
      throw new AssemblyAiError('transcription_failed', 'Transcription aborted', {
        cause: input.signal.reason,
      });
    }

    try {
      const transcript = await withTimeout(
        this.client.transcripts.transcribe(
          {
            audio: input.audio,
            ...(input.languageCode ? { language_code: input.languageCode } : {}),
          },
          {
            pollingInterval: this.pollIntervalMs,
            pollingTimeout: this.timeoutMs,
          },
        ),
        this.timeoutMs,
      );

      if (transcript.status !== 'completed') {
        throw new AssemblyAiError(
          'transcription_failed',
          `AssemblyAI returned status ${transcript.status}`,
        );
      }
      const text = (transcript.text ?? '').trim();
      if (text.length === 0) {
        throw new AssemblyAiError('empty_transcript', 'AssemblyAI returned an empty transcript');
      }
      return {
        text,
        durationSec: transcript.audio_duration ?? 0,
        languageCode: transcript.language_code ?? null,
      };
    } catch (error) {
      if (error instanceof AssemblyAiError) throw error;
      if (error instanceof Error && /timed? ?out/i.test(error.message)) {
        throw new AssemblyAiError('timeout', 'AssemblyAI transcription timed out', {
          cause: error,
        });
      }
      throw new AssemblyAiError(
        'transcription_failed',
        error instanceof Error ? error.message : 'AssemblyAI transcription failed',
        { cause: error },
      );
    }
  }
}

export const ASSEMBLYAI_STREAMING_HOST = 'streaming.assemblyai.com';

export interface StreamingTokenOptions {
  readonly apiKey: string;
  /** Window to open the socket; keep it short, a token can open more than one session. */
  readonly expiresInSeconds: number;
  readonly maxSessionSeconds: number;
  readonly fetch?: typeof fetch;
}

/**
 * Mints a temporary streaming token so the client connects to AssemblyAI directly and the
 * API key never leaves the server.
 */
export async function issueAssemblyAiStreamingToken(
  options: StreamingTokenOptions,
): Promise<string> {
  const doFetch = options.fetch ?? fetch;
  const url = new URL(`https://${ASSEMBLYAI_STREAMING_HOST}/v3/token`);
  url.searchParams.set('expires_in_seconds', String(options.expiresInSeconds));
  url.searchParams.set('max_session_duration_seconds', String(options.maxSessionSeconds));
  const response = await doFetch(url, { headers: { authorization: options.apiKey } });
  if (!response.ok)
    throw new AssemblyAiError('provider_error', `streaming token ${response.status}`);
  const body: unknown = await response.json();
  const token = typeof body === 'object' && body !== null ? Reflect.get(body, 'token') : null;
  if (typeof token !== 'string' || token.length === 0) {
    throw new AssemblyAiError('provider_error', 'streaming token missing');
  }
  return token;
}

export function assemblyAiStreamingUrl(input: {
  readonly token: string;
  readonly sampleRate: number;
  readonly languageCode: string;
}): string {
  const url = new URL(`wss://${ASSEMBLYAI_STREAMING_HOST}/v3/ws`);
  url.searchParams.set('sample_rate', String(input.sampleRate));
  url.searchParams.set('encoding', 'pcm_s16le');
  url.searchParams.set('format_turns', 'true');
  if (!input.languageCode.startsWith('en')) {
    url.searchParams.set('speech_model', 'universal-streaming-multilingual');
  }
  url.searchParams.set('token', input.token);
  return url.toString();
}
