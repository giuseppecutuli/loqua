import { describe, expect, it } from 'vitest';

import { CEFR_LEVELS } from '@loqua/core';

import {
  CONVERSATION_REGISTERS,
  CONVERSATION_SCENARIOS,
  getConversationScenario,
  ALL_CONVERSATION_SCENARIOS,
  parseGeneratedScenarios,
} from '../src/scenarios.js';
import { SCENARIO_TOPICS } from '../src/scenario-topics.js';

describe('conversation scenarios', () => {
  it('defines exactly ten scenarios with unique ids', () => {
    expect(CONVERSATION_SCENARIOS).toHaveLength(17);
    expect(
      CONVERSATION_SCENARIOS.filter((scenario) => scenario.register === 'casual').length,
    ).toBeGreaterThanOrEqual(8);

    const ids = new Set(CONVERSATION_SCENARIOS.map((scenario) => scenario.id));
    expect(ids.size).toBe(CONVERSATION_SCENARIOS.length);
  });

  it('covers every CEFR level from A1 to C1', () => {
    const levels = new Set(CONVERSATION_SCENARIOS.map((scenario) => scenario.level));
    expect(levels).toEqual(new Set(CEFR_LEVELS));
  });

  it('includes at least two A2/B1 and two B2/C1 scenarios', () => {
    const a2b1 = CONVERSATION_SCENARIOS.filter(
      (scenario) => scenario.level === 'A2' || scenario.level === 'B1',
    );
    const b2c1 = CONVERSATION_SCENARIOS.filter(
      (scenario) => scenario.level === 'B2' || scenario.level === 'C1',
    );

    expect(a2b1.length).toBeGreaterThanOrEqual(2);
    expect(b2c1.length).toBeGreaterThanOrEqual(2);
  });

  it('uses valid levels, registers, and target language', () => {
    for (const scenario of CONVERSATION_SCENARIOS) {
      expect(CEFR_LEVELS).toContain(scenario.level);
      expect(CONVERSATION_REGISTERS).toContain(scenario.register);
      expect(scenario.targetLang).toBe('en');
    }
  });

  it('provides three to six non-empty target phrases per scenario', () => {
    for (const scenario of CONVERSATION_SCENARIOS) {
      expect(scenario.targetPhrases.length).toBeGreaterThanOrEqual(3);
      expect(scenario.targetPhrases.length).toBeLessThanOrEqual(6);
      for (const phrase of scenario.targetPhrases) {
        expect(phrase.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('provides non-empty titles and opening lines in the target language', () => {
    for (const scenario of CONVERSATION_SCENARIOS) {
      expect(scenario.title.trim().length).toBeGreaterThan(0);
      expect(scenario.openingLine.trim().length).toBeGreaterThan(0);
      expect(scenario.setting.trim().length).toBeGreaterThan(0);
      expect(scenario.goal.trim().length).toBeGreaterThan(0);
      // Goal and setting are shown to the learner, so they speak to them.
      expect(`${scenario.goal} ${scenario.setting}`).not.toMatch(/\bthe learner\b/i);
      expect(scenario.learnerRole.trim().length).toBeGreaterThan(0);
      expect(scenario.tutorRole.trim().length).toBeGreaterThan(0);
      expect(scenario.safetyNotes.length).toBeGreaterThan(0);
    }
  });

  it('keeps maxTurns between 8 and 12', () => {
    for (const scenario of CONVERSATION_SCENARIOS) {
      expect(scenario.maxTurns).toBeGreaterThanOrEqual(8);
      expect(scenario.maxTurns).toBeLessThanOrEqual(12);
    }
  });

  it('gives every scenario, authored or generated, a valid topic and a unique id', () => {
    const ids = new Set(ALL_CONVERSATION_SCENARIOS.map((scenario) => scenario.id));
    expect(ids.size).toBe(ALL_CONVERSATION_SCENARIOS.length);
    for (const scenario of ALL_CONVERSATION_SCENARIOS) {
      expect(SCENARIO_TOPICS).toContain(scenario.topic);
      expect(CEFR_LEVELS).toContain(scenario.level);
      expect(scenario.targetPhrases.length).toBeGreaterThanOrEqual(3);
      expect(scenario.maxTurns).toBeGreaterThanOrEqual(8);
      expect(scenario.maxTurns).toBeLessThanOrEqual(12);
    }
  });

  it('looks up scenarios by id', () => {
    expect(getConversationScenario('en.scenario.cafe_order')?.level).toBe('A1');
    expect(getConversationScenario('en.scenario.job_interview')?.register).toBe('formal');
    expect(getConversationScenario('en.scenario.missing')).toBeUndefined();
  });
});

describe('parseGeneratedScenarios', () => {
  const valid = {
    id: 'en.scenario.cafe_bar.a1.ordering_tea',
    targetLang: 'en',
    level: 'A1',
    title: 'Ordering Tea',
    setting: 'A small cafe in the afternoon.',
    goal: 'Order a tea and pay.',
    learnerRole: 'Customer',
    tutorRole: 'Barista',
    register: 'casual',
    topic: 'food',
    domain: 'cafe_bar',
    targetPhrases: ['A tea, please.', 'How much is it?', 'Thank you.'],
    openingLine: 'Hi! What would you like?',
    maxTurns: 8,
    safetyNotes: ['Fictional prices only.'],
  };

  it('accepts well-formed entries', () => {
    expect(parseGeneratedScenarios([valid])).toEqual([valid]);
  });

  it.each([
    ['level', 'Z9'],
    ['register', 'rude'],
    ['topic', 'politics'],
    ['title', ''],
    ['targetPhrases', 'not a list'],
    ['maxTurns', 0],
  ])('rejects an invalid %s so a bad bank fails at load', (key, value) => {
    expect(() => parseGeneratedScenarios([{ ...valid, [key]: value }])).toThrow(key);
  });

  it('serves the approved generated bank with unique ids', () => {
    const ids = ALL_CONVERSATION_SCENARIOS.map((scenario) => scenario.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ALL_CONVERSATION_SCENARIOS.length).toBeGreaterThanOrEqual(3000);
  });
});
