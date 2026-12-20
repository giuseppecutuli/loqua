import { describe, expect, it } from 'vitest';

import {
  isNearDuplicate,
  planScenarioGeneration,
  renderGeneratedScenarios,
  reviewSample,
  SCENARIO_DOMAINS,
  SCENARIO_LEVEL_TARGETS,
  SCENARIO_TOPICS,
  scenarioId,
  setScenarioReviewStatus,
  toScenario,
  validateScenarioDraft,
  type ScenarioBatch,
  type ScenarioDraftInput,
} from '../src/index.js';

const draft: ScenarioDraftInput = {
  title: 'Returning a Faulty Kettle',
  setting: 'A small electronics shop on a Saturday afternoon.',
  goal: 'Explain the problem with the kettle and ask for a refund or a replacement.',
  learnerRole: 'Customer',
  tutorRole: 'Shop assistant',
  register: 'neutral',
  targetPhrases: ['I bought this kettle last week.', "It doesn't turn on.", 'Can I get a refund?'],
  openingLine: 'Hi there, how can I help you today?',
  maxTurns: 10,
  safetyNotes: ['Keep receipts and payment details fictional.'],
};

describe('scenario taxonomy', () => {
  it('has unique domain ids, valid topics and ranges', () => {
    const ids = SCENARIO_DOMAINS.map((domain) => domain.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const domain of SCENARIO_DOMAINS) {
      expect(SCENARIO_TOPICS).toContain(domain.topic);
      expect(domain.hints.length).toBeGreaterThan(0);
    }
  });

  it('covers every topic', () => {
    const covered = new Set(SCENARIO_DOMAINS.map((domain) => domain.topic));
    for (const topic of SCENARIO_TOPICS) expect(covered.has(topic)).toBe(true);
  });
});

describe('planScenarioGeneration', () => {
  it('plans exactly the level targets from an empty bank, in calls of at most five', () => {
    const specs = planScenarioGeneration([]);
    for (const [level, target] of Object.entries(SCENARIO_LEVEL_TARGETS)) {
      const total = specs.filter((s) => s.level === level).reduce((n, s) => n + s.count, 0);
      expect(total).toBe(target);
    }
    expect(specs.reduce((n, s) => n + s.count, 0)).toBe(3000);
    for (const spec of specs) {
      expect(spec.count).toBeLessThanOrEqual(5);
      expect(spec.registers).toHaveLength(spec.count);
    }
  });

  it('only uses domains valid at the level', () => {
    const specs = planScenarioGeneration([], { levels: ['A1'] });
    const ids = new Set(specs.map((spec) => spec.domainId));
    expect(ids.has('negotiation')).toBe(false);
    expect(ids.has('cafe_bar')).toBe(true);
  });

  it('subtracts what already exists so runs are resumable', () => {
    const before = planScenarioGeneration([], { levels: ['C1'] });
    const domainId = before[0]?.domainId ?? '';
    const existing = Array.from({ length: 3 }, () => ({ level: 'C1' as const, domain: domainId }));
    const after = planScenarioGeneration(existing, { levels: ['C1'] });
    const sum = (list: typeof before) => list.reduce((n, s) => n + s.count, 0);
    expect(sum(before) - sum(after)).toBe(3);
  });

  it('interleaves cells so neighbouring calls target different domains, each with distinct angles', () => {
    const specs = planScenarioGeneration([]);
    const firstTen = specs.slice(0, 10).map((spec) => `${spec.domainId}|${spec.level}`);
    expect(new Set(firstTen).size).toBe(10);
    for (const spec of specs) {
      expect(spec.angles).toHaveLength(spec.count);
      expect(new Set(spec.angles).size).toBe(spec.count);
    }
  });

  it('flags reworded titles of the same situation', () => {
    expect(
      isNearDuplicate(
        {
          title: 'Wrong Drink at the Table',
          setting: 'A sunny terrace in summer.',
          goal: 'Get the drink you ordered.',
        },
        [
          {
            title: 'The Wrong Drink',
            setting: 'A busy station café at rush hour.',
            goal: 'Send back a coffee you did not order.',
          },
        ],
      ),
    ).toBe(true);
  });

  it('caps the number of calls', () => {
    expect(planScenarioGeneration([], { maxCalls: 7 })).toHaveLength(7);
  });
});

describe('validateScenarioDraft', () => {
  it('accepts a well-formed draft', () => {
    expect(validateScenarioDraft(draft, 'A2', ['neutral'])).toBeNull();
  });

  it('rejects registers that were not requested', () => {
    expect(validateScenarioDraft(draft, 'A2', ['formal'])).toBe('unrequested_register');
  });

  it('rejects phrases too long for beginners', () => {
    const long = {
      ...draft,
      targetPhrases: [
        ...draft.targetPhrases,
        'I would really like to know whether it is possible to get my money back today',
      ],
    };
    expect(validateScenarioDraft(long, 'A1', ['neutral'])).toBe('phrase_too_long_for_level');
    expect(validateScenarioDraft(long, 'C1', ['neutral'])).toBeNull();
  });

  it('rejects unsafe topics and duplicate phrases', () => {
    expect(
      validateScenarioDraft({ ...draft, goal: 'Talk about the election results.' }, 'B2', [
        'neutral',
      ]),
    ).toBe('unsafe_topic');
    expect(
      validateScenarioDraft({ ...draft, targetPhrases: ['Hi.', 'hi.', 'Thanks.'] }, 'A1', [
        'neutral',
      ]),
    ).toBe('duplicate_phrase');
  });

  it('allows peer roles such as two friends', () => {
    expect(
      validateScenarioDraft({ ...draft, learnerRole: 'Friend', tutorRole: 'Friend' }, 'A2', [
        'neutral',
      ]),
    ).toBeNull();
  });
});

describe('isNearDuplicate', () => {
  it('flags same titles and reworded situations, not different ones', () => {
    expect(isNearDuplicate(draft, [{ ...draft, title: 'returning a faulty  kettle!' }])).toBe(true);
    expect(
      isNearDuplicate(draft, [
        {
          title: 'Kettle Problem',
          setting: 'A small electronics shop on Saturday afternoon.',
          goal: 'Explain the problem with the kettle and ask for a refund or replacement.',
        },
      ]),
    ).toBe(true);
    expect(
      isNearDuplicate(draft, [
        {
          title: 'Booking a Table',
          setting: 'A busy Italian restaurant on Friday night.',
          goal: 'Book a table for six people and ask about vegetarian dishes.',
        },
      ]),
    ).toBe(false);
  });
});

describe('scenario ids and conversion', () => {
  it('builds namespaced ids and resolves collisions', () => {
    const taken = new Set(['en.scenario.online_orders.a2.returning_faulty_kettle']);
    expect(scenarioId('en', 'online_orders', 'A2', 'Returning a Faulty Kettle', taken)).toBe(
      'en.scenario.online_orders.a2.returning_faulty_kettle_2',
    );
  });

  it('copies the domain topic onto the scenario', () => {
    const domain = SCENARIO_DOMAINS.find((entry) => entry.id === 'electronics_purchase');
    if (!domain) throw new Error('missing domain');
    const scenario = toScenario(draft, domain, 'A2', 'en', new Set());
    expect(scenario).toMatchObject({
      topic: 'shopping',
      domain: 'electronics_purchase',
      level: 'A2',
      targetLang: 'en',
    });
  });
});

describe('review workflow', () => {
  const domain = SCENARIO_DOMAINS[0];
  if (!domain) throw new Error('no domains');
  const a = toScenario(draft, domain, 'A1', 'en', new Set());
  const b = toScenario(
    { ...draft, title: 'Asking for a Receipt' },
    domain,
    'A1',
    'en',
    new Set([a.id]),
  );
  const batch: ScenarioBatch = {
    batchId: 'b1',
    createdAt: '2026-12-20T00:00:00.000Z',
    model: 'deepseek-chat',
    costUsd: 0,
    items: [
      { status: 'pending', scenario: a },
      { status: 'pending', scenario: b },
    ],
    rejected: [],
  };

  it('approves only the selected pending scenarios', () => {
    const updated = setScenarioReviewStatus(batch, new Set([a.id]), 'approved');
    expect(updated.items.map((entry) => entry.status)).toEqual(['approved', 'pending']);
    expect(batch.items[0]?.status).toBe('pending');
  });

  it('samples every tenth item deterministically', () => {
    const sample = reviewSample(Array.from({ length: 95 }, (_, index) => index));
    expect(sample).toHaveLength(10);
    expect(sample[1]).toBe(10);
  });

  it('renders a sorted, typed module', () => {
    const source = renderGeneratedScenarios([b, a]);
    expect(source).toContain('export const GENERATED_SCENARIOS: readonly ConversationScenario[]');
    // 'asking_for_receipt' sorts before 'returning_faulty_kettle'.
    expect(source.indexOf(b.id)).toBeLessThan(source.indexOf(a.id));
  });
});
