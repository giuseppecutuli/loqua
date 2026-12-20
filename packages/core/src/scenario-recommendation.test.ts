import { describe, expect, it } from 'vitest';

import { recommendScenarios, type RecommendableScenario } from './scenario-recommendation.js';
import type { CefrLevel } from './skills.js';

const TOPICS = ['food', 'travel', 'work', 'social', 'home', 'health'];
const LEVELS: readonly CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

const bank: RecommendableScenario[] = LEVELS.flatMap((level) =>
  Array.from({ length: 30 }, (_, index) => ({
    id: `${level}-${index}`,
    level,
    topic: TOPICS[index % TOPICS.length] ?? 'food',
  })),
);

describe('recommendScenarios', () => {
  it('returns the requested number, mostly at the learner level with an i+1 stretch', () => {
    const picks = recommendScenarios(bank, {
      learnerLevel: 'B1',
      recentIds: [],
      seed: 'u1|2026-12-20',
      limit: 12,
    });
    expect(picks).toHaveLength(12);
    const levels = picks.map((pick) => pick.level);
    expect(levels.filter((level) => level === 'B1').length).toBeGreaterThanOrEqual(8);
    expect(levels.every((level) => level === 'B1' || level === 'B2' || level === 'A2')).toBe(true);
  });

  it('spreads topics instead of showing one category', () => {
    const picks = recommendScenarios(bank, {
      learnerLevel: 'A2',
      recentIds: [],
      seed: 's',
      limit: 12,
    });
    const perTopic = new Map<string, number>();
    for (const pick of picks) perTopic.set(pick.topic, (perTopic.get(pick.topic) ?? 0) + 1);
    expect(Math.max(...perTopic.values())).toBeLessThanOrEqual(3);
  });

  it('skips scenarios practised recently', () => {
    const recent = bank
      .filter((scenario) => scenario.level === 'C1')
      .slice(0, 25)
      .map((s) => s.id);
    const picks = recommendScenarios(bank, {
      learnerLevel: 'C1',
      recentIds: recent,
      seed: 's',
      limit: 12,
    });
    expect(picks.some((pick) => recent.includes(pick.id))).toBe(false);
  });

  it('is stable for a seed and rotates when the seed changes', () => {
    const options = { learnerLevel: 'B1' as const, recentIds: [], limit: 12 };
    const today = recommendScenarios(bank, { ...options, seed: 'u1|2026-12-20' }).map((s) => s.id);
    const again = recommendScenarios(bank, { ...options, seed: 'u1|2026-12-20' }).map((s) => s.id);
    const tomorrow = recommendScenarios(bank, { ...options, seed: 'u1|2026-12-21' }).map(
      (s) => s.id,
    );
    expect(again).toEqual(today);
    expect(tomorrow).not.toEqual(today);
  });

  it('starts beginners at A1-A2 when no level is known', () => {
    const picks = recommendScenarios(bank, {
      learnerLevel: null,
      recentIds: [],
      seed: 's',
      limit: 10,
    });
    expect(picks.every((pick) => pick.level === 'A1' || pick.level === 'A2')).toBe(true);
  });

  it('falls back to already practised scenarios rather than returning too few', () => {
    const tiny = bank.filter((scenario) => scenario.level === 'A1').slice(0, 4);
    const picks = recommendScenarios(tiny, {
      learnerLevel: 'A1',
      recentIds: tiny.map((s) => s.id),
      seed: 's',
      limit: 3,
    });
    expect(picks).toHaveLength(3);
  });
});
