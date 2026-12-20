import type { TtsAudioRecord, TtsAudioStore } from '@loqua/db-postgres';

export type { TtsAudioRecord, TtsAudioStore } from '@loqua/db-postgres';

export class InMemoryTtsAudioStore implements TtsAudioStore {
  private readonly entries = new Map<string, TtsAudioRecord>();

  async get(key: string): Promise<TtsAudioRecord | null> {
    return this.entries.get(key) ?? null;
  }

  async has(key: string): Promise<boolean> {
    return this.entries.has(key);
  }

  async put(record: TtsAudioRecord): Promise<void> {
    this.entries.set(record.key, record);
  }

  size(): number {
    return this.entries.size;
  }
}
