import type { Pool } from 'pg';

export interface TtsAudioRecord {
  readonly key: string;
  readonly targetLang: string;
  readonly provider: string;
  readonly model: string;
  readonly voice: string;
  readonly contentType: string;
  readonly audio: Uint8Array;
  readonly characters: number;
}

/** Persistent cache of synthesized speech. Content data: shared, never per learner. */
export interface TtsAudioStore {
  get(key: string): Promise<TtsAudioRecord | null>;
  has(key: string): Promise<boolean>;
  put(record: TtsAudioRecord): Promise<void>;
}

interface TtsAudioRow {
  readonly key: string;
  readonly target_lang: string;
  readonly provider: string;
  readonly model: string;
  readonly voice: string;
  readonly content_type: string;
  readonly audio: Uint8Array;
  readonly characters: number;
}

export class PostgresTtsAudioStore implements TtsAudioStore {
  constructor(
    private readonly pool: Pool,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async get(key: string): Promise<TtsAudioRecord | null> {
    const result = await this.pool.query<TtsAudioRow>(
      `SELECT key, target_lang, provider, model, voice, content_type, audio, characters
         FROM public.tts_audio WHERE key = $1`,
      [key],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      key: row.key,
      targetLang: row.target_lang,
      provider: row.provider,
      model: row.model,
      voice: row.voice,
      contentType: row.content_type,
      audio: new Uint8Array(row.audio),
      characters: row.characters,
    };
  }

  async has(key: string): Promise<boolean> {
    const result = await this.pool.query('SELECT 1 FROM public.tts_audio WHERE key = $1', [key]);
    return (result.rowCount ?? 0) > 0;
  }

  async put(record: TtsAudioRecord): Promise<void> {
    const timestamp = this.now().toISOString();
    await this.pool.query(
      `INSERT INTO public.tts_audio
         (key, target_lang, provider, model, voice, content_type, audio, characters, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9)
       ON CONFLICT (key) DO UPDATE
       SET audio = EXCLUDED.audio,
           content_type = EXCLUDED.content_type,
           updated_at = EXCLUDED.updated_at`,
      [
        record.key,
        record.targetLang,
        record.provider,
        record.model,
        record.voice,
        record.contentType,
        Buffer.from(record.audio),
        record.characters,
        timestamp,
      ],
    );
  }
}
