import { describe, expect, it } from 'vitest';

import { assessmentEvaluatePrompt, assessmentEvaluationSchema } from './prompts/assessment.evaluate.js';
import { correctionOutputSchema } from './prompts/correction.evaluate.js';
import { mediaReflectionSchema, mediaReflectPrompt } from './prompts/media.reflect.js';
import { productionEvaluateOutputSchema } from './prompts/production.evaluate.js';

const error = {
  span: 'I goed',
  errorType: 'tense',
  ruleId: 'en.gram.tense.past_simple',
  suggestion: 'I went',
  explanationText: 'The past of go is went.',
  severity: 'medium',
  confidence: 0.9,
};
const assessment = {
  estimatedLevel: 'B1',
  levelRange: ['A2', 'B1'],
  dimensions: { taskAchievement: 3, coherence: 3, range: 3, accuracy: 3, fluency: null },
  strengths: ['One.', 'Two.', 'Three.', 'Four.'],
  priorities: ['One.', 'Two.', 'Three.', 'Four.'],
  errors: Array.from({ length: 7 }, () => error),
  confidence: 0.8,
};
const correction = {
  span: 'I goed',
  errorType: 'tense',
  ruleId: 'en.gram.tense.past_simple',
  severity: 'medium',
  confidence: 0.9,
  explanation: 'The past of go is went.',
};

describe('tolerant output schemas', () => {
  it('trims extra points instead of paying for another assessment', () => {
    const parsed = assessmentEvaluationSchema.parse(assessment);
    expect(parsed.strengths).toEqual(['One.', 'Two.', 'Three.']);
    expect(parsed.priorities).toHaveLength(3);
    expect(parsed.errors).toHaveLength(5);
  });

  it('still rejects an invalid level, score or entry', () => {
    expect(assessmentEvaluationSchema.safeParse({ ...assessment, estimatedLevel: 'Z9' }).success).toBe(false);
    expect(assessmentEvaluationSchema.safeParse({ ...assessment, strengths: [''] }).success).toBe(false);
    expect(assessmentEvaluationSchema.safeParse({ ...assessment, confidence: 2 }).success).toBe(false);
  });

  it('accepts the rewrite of an answer at the longest length a learner may write', () => {
    // 150 words is the C1 limit for a practice answer.
    const natural = Array.from({ length: 150 }, () => 'yesterday').join(' ');
    const production = { taskAchieved: true, comment: 'Good.', natural, corrections: [correction] };
    expect(productionEvaluateOutputSchema.parse(production).natural).toBe(natural);
    expect(correctionOutputSchema.parse({ natural, corrections: [] }).natural).toBe(natural);
  });

  it('drops an oversized rewrite but keeps the corrections', () => {
    const parsed = correctionOutputSchema.parse({
      natural: 'a'.repeat(5_000),
      corrections: Array.from({ length: 12 }, () => correction),
    });
    expect(parsed.natural).toBeNull();
    expect(parsed.corrections).toHaveLength(8);
    expect(correctionOutputSchema.parse({ corrections: [] }).natural).toBeUndefined();
  });
});

describe('assessment and reflection prompts', () => {
  it('asks for the evidence before the level', () => {
    const shape = assessmentEvaluatePrompt.systemPrompt;
    expect(shape.indexOf('"errors"')).toBeLessThan(shape.indexOf('"estimatedLevel"'));
    expect(shape.indexOf('"dimensions"')).toBeLessThan(shape.indexOf('"estimatedLevel"'));
  });

  it('never pays for thinking inside a small output cap', () => {
    for (const prompt of [assessmentEvaluatePrompt, mediaReflectPrompt]) {
      expect(prompt.modelTier).toBe('fast');
    }
  });

  it('lets an off-topic reflection not count as production', () => {
    const reflection = { ...assessment, strengths: [], priorities: [], errors: [], praise: 'Ok.', nextFocus: [] };
    expect(mediaReflectionSchema.parse({ ...reflection, countsAsProduction: false }).countsAsProduction).toBe(false);
  });
});
