import { conversationScenarioListSchema } from '@loqua/core';
import { CONVERSATION_SCENARIOS, type ConversationScenario } from '@loqua/content';
import { describe, expect, it } from 'vitest';

import { listScenarios, RECOMMENDED_SCENARIOS } from './scenarios.js';

const template = CONVERSATION_SCENARIOS[0];
if (!template) throw new Error('no authored scenarios');
const topics = ['food', 'travel', 'work', 'social', 'home', 'health'] as const;
const bank: ConversationScenario[] = (['A1', 'A2', 'B1', 'B2', 'C1'] as const).flatMap((level) =>
  Array.from({ length: 40 }, (_, index) => ({
    ...template,
    id: `en.scenario.test.${level.toLowerCase()}.s${index}`,
    level,
    title: `Scenario ${String(index).padStart(2, '0')}`,
    topic: topics[index % topics.length] ?? 'food',
  })),
);
const context = {
  userId: 'u1',
  learnerLevel: 'B1' as const,
  recentIds: [],
  now: new Date('2026-12-20T09:00:00Z'),
};

describe('listScenarios', () => {
  it('returns a small daily set, never the whole bank, with facets', () => {
    const list = conversationScenarioListSchema.parse(listScenarios(bank, {}, context));
    expect(list.mode).toBe('recommended');
    expect(list.scenarios).toHaveLength(RECOMMENDED_SCENARIOS);
    expect(list.nextCursor).toBeNull();
    expect(list.levels.map((entry) => entry.level)).toEqual(['A1', 'A2', 'B1', 'B2', 'C1']);
    expect(list.topics.reduce((n, entry) => n + entry.count, 0)).toBe(40);
  });

  it('pages a level/topic filter with a cursor', () => {
    const first = listScenarios(bank, { level: 'A2', topic: 'food', limit: 3 }, context);
    expect(first.mode).toBe('browse');
    expect(first.total).toBe(7);
    expect(first.scenarios.every((s) => s.level === 'A2' && s.topic === 'food')).toBe(true);
    expect(first.nextCursor).toBe(3);
    const last = listScenarios(bank, { level: 'A2', topic: 'food', cursor: 6, limit: 3 }, context);
    expect(last.scenarios).toHaveLength(1);
    expect(last.nextCursor).toBeNull();
  });

  it('puts recently practised scenarios last when browsing', () => {
    const recent = 'en.scenario.test.a1.s0';
    const page = listScenarios(
      bank,
      { level: 'A1', limit: 50 },
      { ...context, recentIds: [recent] },
    );
    expect(page.scenarios.at(-1)?.id).toBe(recent);
  });
});
