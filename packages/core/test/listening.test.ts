import { describe, expect, it } from 'vitest';

import { accentsFor, playbackFor } from '../src/listening.js';

const accentsHeard = (level: 'A1' | 'A2' | 'B1' | 'C1') =>
  new Set(Array.from({ length: 60 }, (_, index) => playbackFor('en', level, `item-${index}`).accent));

describe('playbackFor', () => {
  it('adds accents and speed as listening improves', () => {
    expect([...accentsHeard('A1')]).toEqual(['US']);
    expect([...accentsHeard('A2')]).toEqual(['US']);
    expect(accentsHeard('B1').size).toBe(2);
    expect(accentsHeard('C1').size).toBe(accentsFor('en').length);
    expect(playbackFor('en', 'A1', 'x').rate).toBeLessThan(playbackFor('en', 'B1', 'x').rate);
  });

  it('plays one question always the same way', () => {
    expect(playbackFor('en', 'C1', 'item-1')).toEqual(playbackFor('en', 'C1', 'item-1'));
  });

  it('has no accent for a language without variants', () => {
    expect(playbackFor('xx', 'B1', 'item-1').accent).toBeNull();
  });
});
