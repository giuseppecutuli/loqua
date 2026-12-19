import { describe, expect, it } from 'vitest';

import type { GamificationQuest } from '../src/gamification.js';
import { nextQuest, sessionEncouragement } from '../src/session-summary.js';

function quest(id: string, progress: number, target: number): GamificationQuest {
  return {
    id,
    titleKey: id,
    progress,
    target,
    completed: progress >= target,
    xp: 10,
  };
}

describe('sessionEncouragement', () => {
  it('celebrates a perfect session', () => {
    expect(sessionEncouragement(6, 6)).toBe('perfect');
  });

  it('praises a mostly correct session', () => {
    expect(sessionEncouragement(5, 6)).toBe('great');
    expect(sessionEncouragement(7, 10)).toBe('great');
  });

  it('frames many mistakes as learning, never as failure', () => {
    expect(sessionEncouragement(2, 6)).toBe('keep_going');
    expect(sessionEncouragement(0, 6)).toBe('keep_going');
  });

  it('handles an empty session without dividing by zero', () => {
    expect(sessionEncouragement(0, 0)).toBe('keep_going');
  });
});

describe('nextQuest', () => {
  it('picks the incomplete quest closest to completion', () => {
    const quests = [
      quest('daily.correct', 2, 8),
      quest('daily.fast', 2, 3),
      quest('daily.streak', 1, 1),
    ];
    expect(nextQuest(quests)?.id).toBe('daily.fast');
  });

  it('breaks ties by list order', () => {
    const quests = [quest('a', 1, 2), quest('b', 2, 3)];
    expect(nextQuest(quests)?.id).toBe('a');
  });

  it('returns null when every quest is done', () => {
    expect(nextQuest([quest('a', 3, 3), quest('b', 1, 1)])).toBeNull();
    expect(nextQuest([])).toBeNull();
  });
});
