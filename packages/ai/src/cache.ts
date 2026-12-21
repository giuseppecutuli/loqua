import type { AiCache, CacheEntry } from './types.js';

export class InMemoryCache implements AiCache {
  private readonly entries = new Map<string, CacheEntry>();

  get(key: string): CacheEntry | undefined {
    return this.entries.get(key);
  }

  set(key: string, entry: CacheEntry): void {
    this.entries.set(key, entry);
  }

  get size(): number {
    return this.entries.size;
  }
}

export interface BoundedTtlCacheOptions {
  readonly maxEntries: number;
  readonly ttlMs: number;
  readonly now?: () => number;
}

/** Process-local LRU with expiry, so repeated requests are free and learner data is short-lived. */
export class BoundedTtlCache implements AiCache {
  private readonly entries = new Map<
    string,
    { readonly entry: CacheEntry; readonly expiresAt: number }
  >();
  private readonly now: () => number;

  constructor(private readonly options: BoundedTtlCacheOptions) {
    this.now = options.now ?? (() => Date.now());
  }

  get(key: string): CacheEntry | undefined {
    const found = this.entries.get(key);
    if (!found) return undefined;
    this.entries.delete(key);
    if (found.expiresAt <= this.now()) return undefined;
    this.entries.set(key, found);
    return found.entry;
  }

  set(key: string, entry: CacheEntry): void {
    this.entries.delete(key);
    this.entries.set(key, { entry, expiresAt: this.now() + this.options.ttlMs });
    const oldest = this.entries.keys().next().value;
    if (this.entries.size > this.options.maxEntries && oldest !== undefined) {
      this.entries.delete(oldest);
    }
  }

  get size(): number {
    return this.entries.size;
  }
}
