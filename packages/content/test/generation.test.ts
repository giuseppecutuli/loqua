import { describe, expect, it } from 'vitest';

import {
  acceptGeneratedDrafts,
  ALL_CONCEPTS,
  approvedGeneratedItems,
  FOUNDATION_ITEMS,
  isAssessmentItem,
  LEVEL_SHARE,
  planGeneration,
  renderGeneratedBank,
  setReviewStatus,
  validateFoundationItems,
  type Concept,
  type GeneratedDraft,
  type GenerationBatch,
  type GenerationSpec,
} from '../src/index.js';

const grammarB1: Concept = {
  id: 'en.gram.test.b1',
  domain: 'grammar',
  level: 'B1',
  title: 'Test concept',
  description: 'A concept used in tests.',
};
const listeningB2: Concept = {
  id: 'en.list.test.b2',
  domain: 'listening',
  level: 'B2',
  title: 'Test listening',
  description: 'A listening concept used in tests.',
};

const spec: GenerationSpec = {
  conceptId: grammarB1.id,
  purpose: 'practice',
  count: 4,
  types: ['cloze', 'transformation', 'word_order', 'error_spotting'],
  topics: ['work'],
};

function draft(overrides: Partial<GeneratedDraft> = {}): GeneratedDraft {
  return {
    type: 'cloze',
    prompt: 'I ___ here since Monday, so I know the area.',
    audioText: null,
    answerMode: 'mcq',
    wordBank: null,
    answers: ['have been', 'am', 'was', 'be'],
    explanation: 'Since + a start point needs the present perfect.',
    difficulty: 3,
    topic: 'Work',
    selfCheck: { uniqueAnswer: true, ambiguous: false, cefrAppropriate: true },
    ...overrides,
  };
}

function accept(drafts: GeneratedDraft[], existing = FOUNDATION_ITEMS) {
  return acceptGeneratedDrafts({ drafts, spec, concept: grammarB1, existing });
}

describe('acceptGeneratedDrafts', () => {
  it('turns a clean draft into a valid pending foundation item', () => {
    const { accepted, rejected } = accept([draft()]);
    expect(rejected).toEqual([]);
    const [item] = accepted;
    expect(item).toMatchObject({
      conceptId: grammarB1.id,
      skill: 'grammar',
      cefrLevel: 'B1',
      type: 'cloze',
      difficultyB: 0,
      topic: 'work',
      tags: ['practice', 'generated', 'cloze', 'B1'],
    });
    expect(item?.id).toMatch(/^gen\.gram_test_b1\.[0-9a-f]{8}$/);
    const correct = item?.options.find((option) => option.id === item.correctOptionId);
    expect(correct?.text).toBe('have been');
    expect(validateFoundationItems(accepted, [grammarB1])).toEqual([]);
  });

  it('is deterministic: same draft, same id and option order', () => {
    expect(accept([draft()]).accepted).toEqual(accept([draft()]).accepted);
  });

  it('rejects drafts the model itself flags as ambiguous or off-level', () => {
    const flagged = draft({
      selfCheck: { uniqueAnswer: true, ambiguous: true, cefrAppropriate: true },
    });
    expect(accept([flagged]).rejected[0]?.reason).toBe('self_check');
  });

  it('rejects types and answer modes outside the spec', () => {
    expect(accept([draft({ type: 'reading_mcq' })]).rejected[0]?.reason).toBe('type_not_allowed');
    expect(accept([draft({ answerMode: 'text' })]).rejected[0]?.reason).toBe('answer_mode');
  });

  it('needs a gap in cloze prompts and distinct answers', () => {
    expect(accept([draft({ prompt: 'I have been here since Monday.' })]).rejected[0]?.reason).toBe(
      'missing_gap',
    );
    expect(
      accept([draft({ answers: ['have been', 'Have been!', 'was'] })]).rejected[0]?.reason,
    ).toBe('duplicate_answers');
  });

  it('rebuilds a shuffled word bank from the answer, even when the model sends it in order', () => {
    const answer = 'I have worked here for two years.';
    const order = draft({
      type: 'word_order',
      prompt: 'Put the words in order: a sentence about your job.',
      answerMode: 'order',
      answers: [answer],
      wordBank: answer.replace('.', '').split(' '),
    });
    const { accepted, rejected } = accept([order]);
    expect(rejected).toEqual([]);
    const bank = accepted[0]?.wordBank ?? [];
    expect([...bank].sort()).toEqual(answer.replace('.', '').split(' ').sort());
    expect(bank.join(' ')).not.toBe(answer.replace('.', ''));
    expect(accepted[0]).toMatchObject({ answerMode: 'order', correctOptionId: 'a' });
  });

  it('merges text answers that differ only in punctuation', () => {
    const rewrite = draft({
      type: 'transformation',
      prompt: 'Rewrite with "since": I started working here in May.',
      answerMode: 'text',
      answers: [
        'I have worked here since May.',
        'I have worked here since May',
        "I've worked here since May.",
      ],
    });
    const { accepted } = accept([rewrite]);
    expect(accepted[0]?.options.map((option) => option.text)).toEqual([
      'I have worked here since May.',
      "I've worked here since May.",
    ]);
  });

  it('keeps sentences inside the level length limit', () => {
    const long = draft({
      prompt:
        'When I finally got back home after a very long and tiring day at the office yesterday evening, I ___ so exhausted that I went straight to bed.',
    });
    expect(accept([long]).rejected[0]?.reason).toBe('too_long');
  });

  it('requires audio text for listening and forbids it elsewhere', () => {
    expect(accept([draft({ audioText: 'Hello there.' })]).rejected[0]?.reason).toBe('audio_text');
    const listening = acceptGeneratedDrafts({
      drafts: [
        draft({
          type: 'listening_mcq',
          prompt: 'Voice note: what does Kim want?',
          audioText: 'Hey, it’s Kim. Could you call me back when you’re free?',
          answers: ['A call back', 'A lift home', 'Some money', 'A new phone'],
        }),
      ],
      spec: { ...spec, conceptId: listeningB2.id, types: ['listening_mcq'] },
      concept: listeningB2,
      existing: [],
    });
    expect(listening.rejected).toEqual([]);
    expect(listening.accepted[0]?.audioText).toContain('Kim');
  });

  it('keeps listening items with a shared generic question by adding the situation', () => {
    const listening = (audio: string) =>
      draft({
        type: 'listening_mcq',
        prompt: 'What does the speaker mean?',
        audioText: audio,
        answers: ['She is tired', 'She is happy', 'She is late', 'She is lost'],
        topic: 'small talk',
      });
    const { accepted, rejected } = acceptGeneratedDrafts({
      drafts: [
        listening('Honestly, I’m shattered.'),
        listening('I’m dead on my feet, to be honest.'),
        listening('I could sleep for a week.'),
      ],
      spec: { ...spec, conceptId: listeningB2.id, types: ['listening_mcq'] },
      concept: listeningB2,
      existing: [],
    });
    expect(accepted.map((item) => item.prompt)).toEqual([
      'What does the speaker mean?',
      'Small talk: What does the speaker mean?',
      '"I could sleep for a…" What does the speaker mean?',
    ]);
    expect(rejected).toEqual([]);
    expect(validateFoundationItems(accepted, [listeningB2])).toEqual([]);
  });

  it('treats the same listening audio as a duplicate even with another question', () => {
    const audio = 'Sorry, I’m running a bit late — start without me.';
    const make = (prompt: string) =>
      draft({
        type: 'listening_mcq',
        prompt,
        audioText: audio,
        answers: ['Start without them', 'Wait for them', 'Cancel', 'Call back'],
      });
    const { accepted, rejected } = acceptGeneratedDrafts({
      drafts: [make('Voice note: what should you do?'), make('Late friend: what do they ask?')],
      spec: { ...spec, conceptId: listeningB2.id, types: ['listening_mcq'] },
      concept: listeningB2,
      existing: [],
    });
    expect(accepted).toHaveLength(1);
    expect(rejected.map((entry) => entry.reason)).toEqual(['duplicate']);
  });

  it('drops duplicates of the bank and inside the batch, ignoring case and punctuation', () => {
    const existing = FOUNDATION_ITEMS[0];
    if (!existing) throw new Error('bank is empty');
    const copy = draft({ prompt: `${existing.prompt.toUpperCase()}!!` });
    const result = acceptGeneratedDrafts({
      drafts: [copy, draft(), draft({ prompt: 'i ___ HERE since monday so i know the area' })],
      spec,
      concept: grammarB1,
      existing: [existing],
    });
    expect(result.accepted).toHaveLength(1);
    expect(result.rejected.map((entry) => entry.reason)).toEqual(['duplicate', 'duplicate']);
  });
});

describe('planGeneration', () => {
  const base = {
    practiceTarget: 2400,
    assessmentTarget: 600,
    batchSize: 6,
    maxBatches: 400,
    maxPerConcept: 100,
  };

  it('fills each level exactly up to its share of the target', () => {
    const plan = planGeneration(FOUNDATION_ITEMS, ALL_CONCEPTS, base);
    const level = (id: string) => ALL_CONCEPTS.find((concept) => concept.id === id)?.level;
    for (const purpose of ['practice', 'assessment'] as const) {
      const target = purpose === 'practice' ? base.practiceTarget : base.assessmentTarget;
      for (const cefr of ['A1', 'A2', 'B1', 'B2', 'C1'] as const) {
        const now = FOUNDATION_ITEMS.filter(
          (item) =>
            isAssessmentItem(item) === (purpose === 'assessment') && item.cefrLevel === cefr,
        ).length;
        const planned = plan
          .filter((entry) => entry.purpose === purpose && level(entry.conceptId) === cefr)
          .reduce((total, entry) => total + entry.count, 0);
        expect(planned).toBe(Math.max(0, Math.round(target * LEVEL_SHARE[purpose][cefr]) - now));
      }
    }
  });

  it('starts with the thinnest concepts and only uses generation-ready skills', () => {
    const plan = planGeneration(FOUNDATION_ITEMS, ALL_CONCEPTS, { ...base, maxBatches: 10 });
    expect(plan).toHaveLength(10);
    const byId = new Map(ALL_CONCEPTS.map((concept) => [concept.id, concept]));
    for (const entry of plan) {
      const concept = byId.get(entry.conceptId);
      expect(['grammar', 'vocabulary', 'reading', 'listening', 'pragmatics']).toContain(
        concept?.domain,
      );
      expect(entry.types.length).toBeGreaterThan(0);
      expect(entry.conceptId).toMatch(/^en\./);
    }
    const first = plan.find((entry) => entry.purpose === 'practice');
    const counts = new Map<string, number>();
    for (const item of FOUNDATION_ITEMS) {
      if (!isAssessmentItem(item))
        counts.set(item.conceptId, (counts.get(item.conceptId) ?? 0) + 1);
    }
    const firstLevel = ALL_CONCEPTS.find((c) => c.id === first?.conceptId)?.level;
    const min = Math.min(
      ...ALL_CONCEPTS.filter(
        (c) =>
          c.level === firstLevel &&
          c.id.startsWith('en.') &&
          c.domain !== 'speaking' &&
          c.domain !== 'writing',
      ).map((c) => counts.get(c.id) ?? 0),
    );
    expect(counts.get(first?.conceptId ?? '') ?? 0).toBe(min);
  });

  it('spreads one run across concepts instead of piling onto the emptiest one', () => {
    const plan = planGeneration(FOUNDATION_ITEMS, ALL_CONCEPTS, {
      ...base,
      maxPerConcept: 1,
      maxBatches: 30,
    });
    const keys = plan.map((entry) => `${entry.purpose}:${entry.conceptId}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('honours level, skill and purpose filters', () => {
    const plan = planGeneration(FOUNDATION_ITEMS, ALL_CONCEPTS, {
      ...base,
      maxBatches: 20,
      purpose: 'assessment',
      levels: ['C1'],
      skills: ['vocabulary'],
    });
    expect(plan.length).toBeGreaterThan(0);
    for (const entry of plan) {
      const concept = ALL_CONCEPTS.find((c) => c.id === entry.conceptId);
      expect(entry.purpose).toBe('assessment');
      expect(concept).toMatchObject({ level: 'C1', domain: 'vocabulary' });
    }
  });
});

describe('review flow', () => {
  const [one, two] = accept([
    draft(),
    draft({
      prompt: 'She ___ in Milan for ten years before moving.',
      answers: ['had lived', 'lives', 'is living', 'live'],
    }),
  ]).accepted;
  if (!one || !two) throw new Error('fixture drafts were rejected');
  const batch: GenerationBatch = {
    batchId: 'test',
    createdAt: '2026-12-19T00:00:00.000Z',
    promptId: 'exercise.generate',
    promptVersion: 1,
    model: 'recorded',
    costUsd: 0,
    items: [
      { status: 'pending', purpose: 'practice', item: one },
      { status: 'pending', purpose: 'practice', item: two },
    ],
    rejected: [],
  };

  it('only approved items reach the generated bank', () => {
    expect(approvedGeneratedItems([batch])).toEqual([]);
    const reviewed = setReviewStatus(batch, new Set([two.id]), 'approved');
    expect(approvedGeneratedItems([reviewed]).map((item) => item.id)).toEqual([two.id]);
    const rest = setReviewStatus(reviewed, 'all', 'rejected');
    expect(rest.items.map((entry) => entry.status)).toEqual(['rejected', 'approved']);
  });

  it('renders a bank module that embeds the approved items', () => {
    const source = renderGeneratedBank([one]);
    expect(source).toContain('export const GENERATED_BANK');
    expect(source).toContain(one.id);
  });
});
