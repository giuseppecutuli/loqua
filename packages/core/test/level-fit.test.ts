import { describe, expect, it } from 'vitest';

import { orderByLevelFit } from '../src/level-fit.js';
import type { CefrLevel } from '../src/skills.js';

const items = (['A1', 'A2', 'B1', 'B2', 'C1'] as const).map((level: CefrLevel) => ({
  id: level.toLowerCase(),
  level,
}));

describe('orderByLevelFit', () => {
  it('puts the learner level first, then one level of stretch, then easier', () => {
    expect(orderByLevelFit(items, 'B1').map((item) => item.level)).toEqual([
      'B1',
      'B2',
      'A2',
      'C1',
      'A1',
    ]);
  });

  it('keeps the original order inside the same level', () => {
    const twins = [
      { id: 'cafe', level: 'A1' as const },
      { id: 'doctor', level: 'A2' as const },
      { id: 'shop', level: 'A1' as const },
    ];
    expect(orderByLevelFit(twins, 'A1').map((item) => item.id)).toEqual(['cafe', 'shop', 'doctor']);
  });

  it('returns the input order when the level is unknown', () => {
    expect(orderByLevelFit(items, null)).toEqual(items);
  });

  it('does not mutate the input', () => {
    const copy = [...items];
    orderByLevelFit(items, 'C1');
    expect(items).toEqual(copy);
  });
});
