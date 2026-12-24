import { describe, expect, it } from 'vitest';

import { buildErrorTopics } from '../src/error-topics.js';

const at = (day: number, hour = 10) =>
  new Date(Date.UTC(2026, 10, day, hour)).toISOString();
const on = (topic: string, ...days: number[]) =>
  days.map((day) => ({ topic, createdAt: at(day) }));
const topics = (
  errors: { topic: string; createdAt: string }[],
  successes: { topic: string; createdAt: string }[],
) => buildErrorTopics({ errors, successes, timeZone: 'UTC' });

describe('error topics', () => {
  it('moves from open to practising to overcome on different days', () => {
    expect(topics(on('a', 1), [])[0]).toMatchObject({ stage: 'open', correctDays: 0 });
    expect(topics(on('a', 1), on('a', 2))[0]).toMatchObject({ stage: 'practising' });
    expect(topics(on('a', 1), on('a', 2, 4))[0]).toMatchObject({ stage: 'overcome' });
  });

  it('counts several right answers on one day once', () => {
    const sameDay = [8, 9, 20].map((hour) => ({ topic: 'a', createdAt: at(3, hour) }));
    expect(topics(on('a', 1), sameDay)[0]).toMatchObject({ stage: 'practising', correctDays: 1 });
  });

  it('reopens a topic at the next mistake and ignores what came before', () => {
    expect(topics(on('a', 1, 6), on('a', 2, 4))[0]).toMatchObject({
      stage: 'open',
      count: 2,
      lastErrorAt: at(6),
    });
  });

  it('puts active topics first, the most frequent on top', () => {
    const list = topics(
      [...on('solved', 1, 1, 1), ...on('rare', 2), ...on('often', 2, 3)],
      on('solved', 3, 5),
    );
    expect(list.map((entry) => entry.topic)).toEqual(['often', 'rare', 'solved']);
  });
});
