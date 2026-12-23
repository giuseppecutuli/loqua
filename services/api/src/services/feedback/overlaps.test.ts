import { describe, expect, it } from 'vitest';

import { dropOverlaps } from './overlaps.js';

const spans = (...values: string[]) => values.map((span) => ({ span }));

describe('dropOverlaps', () => {
  it('keeps one correction for the same words', () => {
    expect(dropOverlaps(spans('I have went', 'went', 'for buy'))).toEqual(spans('I have went', 'for buy'));
    expect(dropOverlaps(spans('went', 'I have went'))).toEqual(spans('went'));
    expect(dropOverlaps(spans('went', 'went'))).toEqual(spans('went'));
  });

  it('compares whole words only', () => {
    expect(dropOverlaps(spans('a', 'have', 'go', 'good'))).toHaveLength(4);
  });
});
