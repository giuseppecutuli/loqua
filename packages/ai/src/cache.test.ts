import { describe, expect, it } from 'vitest';

import { BoundedTtlCache } from './cache.js';
import type { CacheEntry } from './types.js';

const entry = (data: string) => ({ data, meta: {} }) as unknown as CacheEntry;

describe('bounded TTL cache', () => {
  it('forgets entries after the TTL', () => {
    let time = 0;
    const cache = new BoundedTtlCache({ maxEntries: 10, ttlMs: 100, now: () => time });
    cache.set('a', entry('1'));
    time = 99;
    expect(cache.get('a')?.data).toBe('1');
    time = 100;
    expect(cache.get('a')).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  it('evicts the least recently used entry when full', () => {
    const cache = new BoundedTtlCache({ maxEntries: 2, ttlMs: 100, now: () => 0 });
    cache.set('a', entry('1'));
    cache.set('b', entry('2'));
    cache.get('a');
    cache.set('c', entry('3'));
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')?.data).toBe('1');
    expect(cache.size).toBe(2);
  });
});
