import { checkProductionLength } from '@loqua/core';
import { describe, expect, it } from 'vitest';

import { PRODUCTION_TASKS_MORE_BANK } from '../src/bank/production-tasks-more.js';
import { PRODUCTION_TASKS_BANK } from '../src/bank/production-tasks.js';
import { validateFoundationItems } from '../src/item-bank.js';
import { CONCEPTS } from '../src/knowledge-graph.js';

const items = [...PRODUCTION_TASKS_BANK.items, ...PRODUCTION_TASKS_MORE_BANK.items];
const productionConcepts = CONCEPTS.filter(
  (concept) => concept.domain === 'speaking' || concept.domain === 'writing',
);

describe('production tasks packs', () => {
  it('reach the beta target: 150 speaking and 100 writing tasks', () => {
    expect(items.filter((item) => item.skill === 'speaking')).toHaveLength(150);
    expect(items.filter((item) => item.skill === 'writing')).toHaveLength(100);
  });

  it('passes foundation validation', () => {
    expect(validateFoundationItems(items)).toEqual([]);
  });

  it('covers every speaking and writing concept with at least eight tasks', () => {
    for (const concept of productionConcepts) {
      expect(
        items.filter((item) => item.conceptId === concept.id).length,
        concept.id,
      ).toBeGreaterThanOrEqual(8);
    }
  });

  it('uses speak for speaking and write for writing', () => {
    for (const item of items) {
      expect(item.answerMode, item.id).toBe(item.skill === 'speaking' ? 'speak' : 'write');
      expect(item.type, item.id).toBe(item.skill === 'speaking' ? 'roleplay' : 'free_writing');
    }
  });

  it('gives each task one model answer that fits the level length band', () => {
    for (const item of items) {
      expect(item.options, item.id).toHaveLength(1);
      const sample = item.options[0]?.text ?? '';
      expect(checkProductionLength(sample, item.cefrLevel).ok, `${item.id}: ${sample}`).toBe(true);
    }
  });

  it('labels speaking prompts so the learner knows to answer aloud', () => {
    for (const item of items.filter((entry) => entry.skill === 'speaking')) {
      expect(item.prompt.startsWith('Say it out loud:'), item.id).toBe(true);
    }
  });
});
