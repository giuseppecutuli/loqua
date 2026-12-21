import { describe, expect, it } from 'vitest';

import { buildExam, examReport, type AssessmentItem } from '../src/index.js';

function item(id: string, over: Partial<AssessmentItem>): AssessmentItem {
  return {
    id,
    targetLang: 'en',
    type: 'cloze',
    skill: 'grammar',
    skillId: 'skill-en-grammar',
    cefrLevel: 'B1',
    conceptId: `c-${id}`,
    difficultyB: 0,
    prompt: `Prompt ${id} ___`,
    options: [{ id: 'a', text: 'a' }],
    correctOptionId: 'a',
    explanation: 'Because.',
    ...over,
  };
}

const passage = (text: string, count: number) =>
  Array.from({ length: count }, (_, index) =>
    item(`${text}-${index}`, {
      skill: 'reading',
      conceptId: 'en.read.x',
      prompt: `Passage: ${text}\n\nQuestion: ${index}?`,
    }),
  );

const bank = [
  ...passage('one', 4),
  ...passage('two', 4),
  ...Array.from({ length: 9 }, (_, index) => item(`g${index}`, {})),
  item('same-rule', { conceptId: 'c-g0' }),
  item('a2', { cefrLevel: 'A2' }),
  item('w', { skill: 'writing', answerMode: 'write' }),
];

describe('mock exam', () => {
  it('stays on one level and keeps a text with its questions', () => {
    const exam = buildExam({ items: bank, level: 'B1', seenItemIds: [], seed: 's' });
    expect(exam.every((entry) => entry.cefrLevel === 'B1')).toBe(true);
    const reading = exam.filter((entry) => entry.skill === 'reading');
    expect(reading).toHaveLength(4);
    expect(new Set(reading.map((entry) => entry.prompt.split('\n\n')[0])).size).toBe(1);
    const grammar = exam.filter((entry) => entry.skill === 'grammar');
    expect(new Set(grammar.map((entry) => entry.conceptId)).size).toBe(4);
    expect(exam.at(-1)?.id).toBe('w');
  });

  it('prefers questions the learner has not seen, and is stable for a seed', () => {
    const input = { items: bank, level: 'B1' as const, seed: 's' };
    const exam = buildExam({ ...input, seenItemIds: ['one-0'] });
    expect(exam[0]?.id).toMatch(/^two/);
    expect(buildExam({ ...input, seenItemIds: ['one-0'] })).toEqual(exam);
  });

  it('reports a score per skill and the pass mark', () => {
    const report = examReport([
      { skill: 'reading', correct: true },
      { skill: 'reading', correct: false },
      { skill: 'grammar', correct: true },
    ]);
    expect(report).toMatchObject({ correct: 2, total: 3, passed: true });
    expect(report.skills).toEqual([
      { skill: 'reading', correct: 1, total: 2 },
      { skill: 'grammar', correct: 1, total: 1 },
    ]);
    expect(examReport([{ skill: 'grammar', correct: false }]).passed).toBe(false);
    expect(examReport([]).passed).toBe(false);
  });
});
