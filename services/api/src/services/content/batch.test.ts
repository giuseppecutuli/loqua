import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  createGateway,
  InMemoryCostSink,
  type AiProvider,
  type ProviderRequest,
  type ProviderResponse,
} from '@loqua/ai';
import {
  ALL_CONCEPTS,
  FOUNDATION_ITEMS,
  validateFoundationItems,
  type GenerationSpec,
} from '@loqua/content';
import { describe, expect, it } from 'vitest';

import { runGenerationBatch } from './batch.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(
  readFileSync(
    path.resolve(here, '../../../../../packages/ai/fixtures/exercise.generate.recorded.json'),
    'utf8',
  ),
) as { responses: { text: string; tokensIn: number; tokensOut: number }[] };

class RecordedProvider implements AiProvider {
  readonly name = 'recorded';
  readonly requests: ProviderRequest[] = [];

  constructor(private readonly fail = false) {}

  async complete(request: ProviderRequest): Promise<ProviderResponse> {
    this.requests.push(request);
    if (this.fail) throw new Error('provider down');
    const response = fixture.responses[0];
    if (!response) throw new Error('fixture has no response');
    return { ...response, provider: 'recorded', model: request.model };
  }
}

const spec: GenerationSpec = {
  conceptId: 'en.gram.inversion.negative',
  purpose: 'practice',
  count: 4,
  types: ['cloze', 'transformation', 'word_order', 'error_spotting'],
  topics: ['work', 'friends', 'travel'],
};
const language = {
  targetLang: 'en',
  nativeLang: 'it',
  explanationMode: 'target_simple',
  proficiencyFramework: 'CEFR',
} as const;

function run(provider: RecordedProvider, specs: GenerationSpec[], maxUsd = 1) {
  return runGenerationBatch({
    ai: createGateway({ provider, costSink: new InMemoryCostSink() }),
    specs,
    concepts: ALL_CONCEPTS,
    existing: FOUNDATION_ITEMS,
    language,
    maxUsd,
    batchId: 'batch-test',
    model: 'recorded',
    now: () => new Date('2026-12-19T00:00:00.000Z'),
  });
}

describe('runGenerationBatch', () => {
  it('turns a recorded response into pending, bank-valid items', async () => {
    const batch = await run(new RecordedProvider(), [spec]);
    expect(batch.items.length).toBeGreaterThan(0);
    expect(batch.items.every((entry) => entry.status === 'pending')).toBe(true);
    const items = batch.items.map((entry) => entry.item);
    expect(validateFoundationItems([...FOUNDATION_ITEMS, ...items], ALL_CONCEPTS)).toEqual([]);
    expect(batch.costUsd).toBeGreaterThan(0);
    expect(batch).toMatchObject({ promptId: 'exercise.generate', promptVersion: 1 });
  });

  it('feeds earlier items of the concept back as prompts to avoid', async () => {
    const provider = new RecordedProvider();
    const batch = await run(provider, [spec, spec]);
    const second = provider.requests[1]?.user ?? '';
    const first = batch.items[0]?.item.prompt ?? 'missing';
    expect(second).toContain(JSON.stringify(first).slice(1, -1));
    // The same recorded drafts come back, so the second call only adds duplicates.
    expect(batch.rejected.filter((entry) => entry.reason === 'duplicate').length).toBe(
      batch.items.length,
    );
  });

  it('stops before the cost cap instead of overspending', async () => {
    const provider = new RecordedProvider();
    const batch = await run(provider, [spec, spec, spec], 0.000_001);
    expect(provider.requests).toHaveLength(1);
    expect(batch.costUsd).toBeGreaterThan(0);
  });

  it('records provider failures and keeps going', async () => {
    const batch = await run(new RecordedProvider(true), [spec]);
    expect(batch.items).toEqual([]);
    expect(batch.rejected).toEqual([
      { prompt: spec.conceptId, reason: 'generation_failed', detail: 'provider_error' },
    ]);
  });

  it('never targets speaking or writing concepts', async () => {
    const speaking = ALL_CONCEPTS.find((concept) => concept.domain === 'speaking');
    if (!speaking) throw new Error('no speaking concept');
    const provider = new RecordedProvider();
    const batch = await run(provider, [{ ...spec, conceptId: speaking.id }]);
    expect(provider.requests).toHaveLength(0);
    expect(batch.rejected[0]?.reason).toBe('generation_failed');
  });
});
