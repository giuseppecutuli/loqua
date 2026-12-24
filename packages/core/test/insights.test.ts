import { describe, expect, it } from 'vitest';

import { buildWeekInsights, nextWeekDays } from '../src/insights.js';

describe('week insights', () => {
  it('aggregates seven days and a 28-day heatmap', () => {
    const insights = buildWeekInsights({
      now: new Date('2026-11-02T12:00:00.000Z'),
      timeZone: 'UTC',
      attempts: [
        { correct: true, createdAt: '2026-11-02T09:00:00.000Z' },
        { correct: false, createdAt: '2026-11-01T09:00:00.000Z' },
      ],
      xpEvents: [{ amount: 20, createdAt: '2026-11-02T09:00:00.000Z' }],
      errors: [
        {
          createdAt: '2026-10-31T09:00:00.000Z',
          ruleId: 'en.gram.tense.present_perfect',
          errorType: 'tense',
        },
        {
          createdAt: '2026-10-30T09:00:00.000Z',
          ruleId: 'en.gram.tense.present_perfect',
          errorType: 'tense',
        },
      ],
    });
    expect(insights.days).toHaveLength(7);
    expect(insights.heatmap).toHaveLength(28);
    expect(insights.attempts).toBe(2);
    expect(insights.correctRate).toBe(0.5);
    expect(insights.xp).toBe(20);
    expect(insights.errors).toBe(2);
    expect(insights.activeDays).toBe(2);
    expect(insights.errorHeatmap[0]?.count).toBe(2);
    expect(insights.errorHeatmap[0]?.ruleId).toBe('en.gram.tense.present_perfect');
  });

  it('compares with the week before and sets a goal within reach', () => {
    const insights = buildWeekInsights({
      now: new Date('2026-11-14T12:00:00.000Z'),
      timeZone: 'UTC',
      attempts: [
        { correct: true, createdAt: '2026-11-14T09:00:00.000Z' },
        { correct: true, createdAt: '2026-11-05T09:00:00.000Z' },
        { correct: false, createdAt: '2026-11-04T09:00:00.000Z' },
      ],
      xpEvents: [],
      errors: [{ createdAt: '2026-11-04T09:00:00.000Z', ruleId: null, errorType: 'en.lex.a' }],
      // The 13th had only a conversation.
      activeDays: ['2026-11-04', '2026-11-05', '2026-11-13', '2026-11-14'],
    });
    expect(insights.activeDays).toBe(2);
    expect(insights.review).toEqual({
      previous: { activeDays: 2, attempts: 2, correctRate: 0.5 },
      goal: { activeDays: 3, topic: 'en.lex.a' },
    });
  });

  it('never asks for seven days out of seven', () => {
    expect([0, 3, 5, 7].map(nextWeekDays)).toEqual([3, 4, 6, 6]);
  });
});
