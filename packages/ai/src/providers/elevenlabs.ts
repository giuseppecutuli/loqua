export const ELEVENLABS_BASE_URL = 'https://api.elevenlabs.io';
export const ELEVENLABS_DEFAULT_MODEL = 'eleven_multilingual_v2';
/** Half the credits per character; used for any text without a stored recording. */
export const ELEVENLABS_DEFAULT_LIVE_MODEL = 'eleven_flash_v2_5';
const OUTPUT_FORMAT = 'mp3_44100_64';

/**
 * Native-speaker premade voices per target language, and per accent as <language>-<region>. Adding
 * a language or an accent is data, not code. Overridable per deployment through the synthesizer options.
 */
export const ELEVENLABS_DEFAULT_VOICES: Readonly<Record<string, string>> = {
  en: 'EXAVITQu4vr4xnSDxMaL',
  'en-gb': 'JBFqnCBsd6RMkjVDRZzb',
  'en-au': 'IKne3meq5aSn9XLyUdCD',
};

export type ElevenLabsErrorCode = 'quota_exceeded' | 'provider_error' | 'empty_audio' | 'timeout';

export class ElevenLabsError extends Error {
  readonly code: ElevenLabsErrorCode;
  readonly status: number | null;

  constructor(code: ElevenLabsErrorCode, message: string, status: number | null = null) {
    super(message);
    this.name = 'ElevenLabsError';
    this.code = code;
    this.status = status;
  }
}

export interface ElevenLabsSynthesizerOptions {
  readonly apiKey: string;
  readonly model?: string;
  readonly baseUrl?: string;
  readonly voices?: Readonly<Record<string, string>>;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
}

export interface SpeechSynthesisResult {
  readonly audio: Uint8Array;
  readonly contentType: string;
}

function detailStatus(body: unknown): string | null {
  if (typeof body !== 'object' || body === null) return null;
  const detail: unknown = Reflect.get(body, 'detail');
  if (typeof detail !== 'object' || detail === null) return null;
  const status: unknown = Reflect.get(detail, 'status');
  return typeof status === 'string' ? status : null;
}

/** Plain-fetch ElevenLabs text-to-speech client; runs in Node and in the Edge runtime. */
export class ElevenLabsSynthesizer {
  readonly provider = 'elevenlabs';
  readonly model: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly voices: Readonly<Record<string, string>>;
  private readonly timeoutMs: number;
  private readonly doFetch: typeof fetch;

  constructor(options: ElevenLabsSynthesizerOptions) {
    this.apiKey = options.apiKey;
    this.model = options.model ?? ELEVENLABS_DEFAULT_MODEL;
    this.baseUrl = (options.baseUrl ?? ELEVENLABS_BASE_URL).replace(/\/$/, '');
    this.voices = { ...ELEVENLABS_DEFAULT_VOICES, ...options.voices };
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.doFetch = options.fetchImpl ?? fetch;
  }

  /** Voice id for a language or one of its accents; null when that one is not configured. */
  resolveVoice(targetLang: string, voice: string): string | null {
    const language = targetLang.trim().toLowerCase();
    const key = voice === 'default' ? language : `${language}-${voice.trim().toLowerCase()}`;
    return this.voices[key] ?? null;
  }

  async synthesize(input: {
    readonly text: string;
    readonly voiceId: string;
  }): Promise<SpeechSynthesisResult> {
    const url = `${this.baseUrl}/v1/text-to-speech/${encodeURIComponent(input.voiceId)}?output_format=${OUTPUT_FORMAT}`;
    let response: Response;
    try {
      response = await this.doFetch(url, {
        method: 'POST',
        headers: {
          'xi-api-key': this.apiKey,
          'content-type': 'application/json',
          accept: 'audio/mpeg',
        },
        body: JSON.stringify({ text: input.text, model_id: this.model }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError';
      throw new ElevenLabsError(
        timedOut ? 'timeout' : 'provider_error',
        'ElevenLabs request failed',
      );
    }

    if (!response.ok) {
      const body: unknown = await response.json().catch(() => null);
      const quota = detailStatus(body) === 'quota_exceeded';
      throw new ElevenLabsError(
        quota ? 'quota_exceeded' : 'provider_error',
        quota ? 'ElevenLabs credits exhausted' : `ElevenLabs returned HTTP ${response.status}`,
        response.status,
      );
    }

    const audio = new Uint8Array(await response.arrayBuffer());
    if (audio.length === 0)
      throw new ElevenLabsError('empty_audio', 'ElevenLabs returned no audio');
    return { audio, contentType: response.headers.get('content-type') ?? 'audio/mpeg' };
  }
}
