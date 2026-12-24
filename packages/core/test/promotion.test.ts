import { describe, expect, it } from 'vitest';

import { decayedSe, updateEloEstimate } from '../src/assessment.js';
import { levelReached } from '../src/promotion.js';

const skill = (theta: number, se = 0.2, nObs = 20) => ({ theta, se, nObs });

describe('levelReached', () => {
  it('moves up one level when the low end of the estimate is above the cut', () => {
    expect(levelReached('A2', [skill(-0.2), skill(0), skill(-0.1)])).toBe('B1');
    expect(levelReached('A2', [skill(3), skill(3), skill(3)])).toBe('B1');
  });

  it('waits while the estimate is uncertain or below the cut', () => {
    expect(levelReached('A2', [skill(-0.2, 0.5), skill(-0.1, 0.5), skill(-0.2, 0.5)])).toBeNull();
    expect(levelReached('A2', [skill(-0.6), skill(-0.6), skill(-0.6)])).toBeNull();
  });

  it('needs three measured skills and none behind', () => {
    expect(levelReached('A2', [skill(1), skill(1), skill(1, 0.2, 4)])).toBeNull();
    expect(levelReached('A2', [skill(2), skill(2), skill(2), skill(-1.7)])).toBeNull();
  });

  it('stops at the last level', () => {
    expect(levelReached('C1', [skill(4), skill(4), skill(4)])).toBeNull();
  });
});

describe('estimates over time', () => {
  const now = new Date('2026-11-30T00:00:00.000Z');
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

  it('grows less certain without practice, up to not knowing', () => {
    expect(decayedSe(0.3, daysAgo(0), now)).toBe(0.3);
    expect(decayedSe(0.3, daysAgo(20), now)).toBe(0.5);
    expect(decayedSe(0.3, daysAgo(400), now)).toBe(1);
    expect(decayedSe(0.3, null, now)).toBe(0.3);
  });

  it('moves faster after a long break', () => {
    const fresh = updateEloEstimate(skill(0, 0.2182), 0, true);
    const stale = updateEloEstimate(skill(0, 0.8), 0, true);
    expect(stale.theta).toBeGreaterThan(fresh.theta);
    expect(stale.nObs).toBe(fresh.nObs);
  });
});
