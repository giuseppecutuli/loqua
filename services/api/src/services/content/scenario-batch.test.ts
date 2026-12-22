import {
  createGateway,
  InMemoryCostSink,
  InMemoryDailyBudget,
  type AiProvider,
  type ProviderRequest,
  type ProviderResponse,
} from '@loqua/ai';
import { CONVERSATION_SCENARIOS, type ScenarioGenerationSpec } from '@loqua/content';
import { describe, expect, it } from 'vitest';

import { runScenarioBatch } from './scenario-batch.js';

const PLACES = {
  'Ordering Iced Tea': ['A sunny terrace bar in July.', 'Order a cold drink and choose a size.'],
  'Asking for Oat Milk': [
    'A crowded coffee chain near the station.',
    'Ask which plant milks they have and pick one.',
  ],
  'Paying by Phone': [
    'A tiny kiosk that only takes cards.',
    'Pay with your phone after the card reader fails.',
  ],
} as const;

function scenario(
  title: string,
  register = 'casual',
  phrases = ['Can I have a tea?', 'How much is it?', 'Thanks a lot!'],
) {
  const [setting, goal] = (PLACES as Record<string, readonly [string, string]>)[title] ?? [
    `A street market stall selling ${title}.`,
    `Deal with ${title} politely.`,
  ];
  return {
    title,
    setting,
    goal,
    learnerRole: 'Customer',
    tutorRole: 'Barista',
    register,
    targetPhrases: phrases,
    openingLine: 'Hi! What can I get you?',
    maxTurns: 8,
    safetyNotes: ['Keep payment details fictional.'],
  };
}

class ScriptedProvider implements AiProvider {
  readonly name = 'scripted';
  readonly requests: ProviderRequest[] = [];

  constructor(private readonly replies: readonly unknown[]) {}

  async complete(request: ProviderRequest): Promise<ProviderResponse> {
    const reply = this.replies[this.requests.length] ?? this.replies.at(-1);
    this.requests.push(request);
    return {
      text: JSON.stringify(reply),
      provider: 'scripted',
      model: request.model,
      tokensIn: 1000,
      tokensOut: 1500,
    };
  }
}

const language = { targetLang: 'en', nativeLang: 'it', proficiencyFramework: 'CEFR' };
const spec: ScenarioGenerationSpec = {
  domainId: 'cafe_bar',
  level: 'A1',
  count: 3,
  registers: ['casual', 'neutral', 'casual'],
  angles: ['a first-time experience', 'a polite complaint', 'a phone or video call'],
};

function run(provider: AiProvider, specs: readonly ScenarioGenerationSpec[], maxUsd = 5) {
  return runScenarioBatch({
    ai: createGateway({
      provider,
      costSink: new InMemoryCostSink(),
      budget: new InMemoryDailyBudget(maxUsd),
    }),
    specs,
    existing: CONVERSATION_SCENARIOS,
    language,
    batchId: 'scenario-test',
    model: 'deepseek-flash',
    concurrency: 2,
    now: () => new Date('2026-12-20T10:00:00.000Z'),
  });
}

describe('runScenarioBatch', () => {
  it('keeps valid drafts as pending, with topic, domain and namespaced ids', async () => {
    const provider = new ScriptedProvider([
      {
        scenarios: [
          scenario('Ordering Iced Tea'),
          scenario('Asking for Oat Milk', 'neutral'),
          scenario('Paying by Phone'),
        ],
        batchSelfCheck: { allDistinct: true, levelConsistent: true, notes: '' },
      },
    ]);
    const batch = await run(provider, [spec]);
    expect(batch.items).toHaveLength(3);
    expect(batch.items.every((entry) => entry.status === 'pending')).toBe(true);
    expect(batch.items[0]?.scenario).toMatchObject({
      id: 'en.scenario.cafe_bar.a1.ordering_iced_tea',
      topic: 'food',
      domain: 'cafe_bar',
      level: 'A1',
    });
    expect(batch.costUsd).toBeGreaterThan(0);
    const userPrompt = provider.requests[0]?.user ?? '';
    expect(userPrompt).toContain('cafe_bar');
  });

  it('rejects invalid, unrequested and duplicate drafts with a reason', async () => {
    const provider = new ScriptedProvider([
      {
        scenarios: [
          scenario('Ordering Iced Tea'),
          scenario('ordering iced tea!'),
          scenario('A Formal Café Visit', 'formal'),
        ],
        batchSelfCheck: { allDistinct: true, levelConsistent: true, notes: '' },
      },
    ]);
    const batch = await run(provider, [spec]);
    expect(batch.items).toHaveLength(1);
    expect(batch.rejected.map((entry) => entry.reason).sort()).toEqual([
      'near_duplicate',
      'unrequested_register',
    ]);
  });

  it('records failed calls and stops when the budget is exhausted', async () => {
    const provider = new ScriptedProvider([{ scenarios: [], batchSelfCheck: {} }]);
    const batch = await run(provider, [spec, spec, spec], 0.000001);
    expect(batch.items).toHaveLength(0);
    expect(batch.rejected.some((entry) => entry.reason.startsWith('generation_failed'))).toBe(true);
  });
});
