import type { AnswerMode } from './assessment.js';
import type { CefrLevel } from './skills.js';
import { countWords } from './writing.js';

export const PRODUCTION_ANSWER_MODES = ['write', 'speak'] as const;

export type ProductionAnswerMode = (typeof PRODUCTION_ANSWER_MODES)[number];

export function isProductionMode(mode: AnswerMode | undefined): mode is ProductionAnswerMode {
  return mode === 'write' || mode === 'speak';
}

// Answer length bands per CEFR level. Minimums stay low on purpose: a short, direct answer is the
// goal (natural C1 reactions can be under ten words); below min there is too little to rate.
// Above max the learner is writing an essay instead of a short practice answer.
export const PRODUCTION_WORD_RANGE: Record<
  CefrLevel,
  { readonly min: number; readonly max: number }
> = {
  A1: { min: 3, max: 40 },
  A2: { min: 4, max: 60 },
  B1: { min: 5, max: 90 },
  B2: { min: 6, max: 120 },
  C1: { min: 6, max: 150 },
};

export type ProductionLengthCheck =
  | { readonly ok: true; readonly min: number; readonly max: number }
  | {
      readonly ok: false;
      readonly reason: 'too_short' | 'too_long';
      readonly min: number;
      readonly max: number;
    };

export function checkProductionLength(text: string, level: CefrLevel): ProductionLengthCheck {
  const { min, max } = PRODUCTION_WORD_RANGE[level];
  const words = countWords(text);
  if (words < min) return { ok: false, reason: 'too_short', min, max };
  if (words > max) return { ok: false, reason: 'too_long', min, max };
  return { ok: true, min, max };
}

export const PRODUCTION_PASS_SCORE = 0.7;

// An off-task answer starts from 0.4 so it can never pass; each rule-cited error costs by severity.
const OFF_TASK_BASE = 0.4;
const SEVERITY_PENALTY = { low: 0.05, medium: 0.15, high: 0.3 } as const;

export interface ProductionJudgement {
  readonly taskAchieved: boolean;
  readonly corrections: readonly { readonly severity: keyof typeof SEVERITY_PENALTY }[];
}

export interface ProductionScore {
  readonly score: number;
  readonly correct: boolean;
}

export function scoreProduction(judgement: ProductionJudgement): ProductionScore {
  const base = judgement.taskAchieved ? 1 : OFF_TASK_BASE;
  const penalty = judgement.corrections.reduce(
    (sum, correction) => sum + SEVERITY_PENALTY[correction.severity],
    0,
  );
  const score = Math.round(Math.max(0, base - penalty) * 100) / 100;
  return { score, correct: judgement.taskAchieved && score >= PRODUCTION_PASS_SCORE };
}
