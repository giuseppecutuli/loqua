import { Buffer } from 'node:buffer';

import type { TtsAudioRecord, TtsAudioStore } from '@loqua/db-postgres';

/**
 * Offline-tool store for `tts_audio` over the Supabase Data API with the secret key, for hosted
 * projects where no direct Postgres URL is available. Never used by the API or the client.
 */
export class SupabaseRestTtsAudioStore implements TtsAudioStore {
  private readonly endpoint: string;

  constructor(
    supabaseUrl: string,
    private readonly secretKey: string,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.endpoint = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/tts_audio`;
  }

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    return { apikey: this.secretKey, authorization: `Bearer ${this.secretKey}`, ...extra };
  }

  private async rows(query: string): Promise<unknown[]> {
    const response = await fetch(`${this.endpoint}?${query}`, { headers: this.headers() });
    if (!response.ok) throw new Error(`tts_audio read failed: HTTP ${response.status}`);
    const body: unknown = await response.json();
    return Array.isArray(body) ? body : [];
  }

  async has(key: string): Promise<boolean> {
    return (await this.rows(`select=key&key=eq.${encodeURIComponent(key)}`)).length > 0;
  }

  async get(key: string): Promise<TtsAudioRecord | null> {
    const [row] = await this.rows(`select=*&key=eq.${encodeURIComponent(key)}`);
    if (typeof row !== 'object' || row === null) return null;
    const field = (name: string): unknown => Reflect.get(row, name);
    const hex = String(field('audio') ?? '').replace(/^\\x/, '');
    return {
      key,
      targetLang: String(field('target_lang')),
      provider: String(field('provider')),
      model: String(field('model')),
      voice: String(field('voice')),
      contentType: String(field('content_type')),
      audio: new Uint8Array(Buffer.from(hex, 'hex')),
      characters: Number(field('characters')),
    };
  }

  async put(record: TtsAudioRecord): Promise<void> {
    const timestamp = this.now().toISOString();
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: this.headers({
        'content-type': 'application/json',
        prefer: 'resolution=merge-duplicates,return=minimal',
      }),
      body: JSON.stringify({
        key: record.key,
        target_lang: record.targetLang,
        provider: record.provider,
        model: record.model,
        voice: record.voice,
        content_type: record.contentType,
        audio: `\\x${Buffer.from(record.audio).toString('hex')}`,
        characters: record.characters,
        created_at: timestamp,
        updated_at: timestamp,
      }),
    });
    if (!response.ok) throw new Error(`tts_audio write failed: HTTP ${response.status}`);
  }
}
