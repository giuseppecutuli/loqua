import { updateEloEstimate, type SkillEstimate } from './assessment.js';

export const CONCEPT_MASTERY_ALPHA = 0.3;
/** Nothing is known yet about a new concept: neither mastered nor missing. */
export const CONCEPT_MASTERY_SEED = 0.5;
export const CONCEPT_KNOWN_MASTERY = 0.85;
export const CONCEPT_KNOWN_EVIDENCE = 5;

export interface ConceptState {
  readonly conceptId: string;
  readonly mastery: number;
  readonly evidenceCount: number;
  readonly lastErrorAt: string | null;
  readonly lastSeenAt: string | null;
}

export interface ApplyAttemptInput {
  readonly skill: SkillEstimate;
  readonly concept: ConceptState;
  readonly difficultyB: number;
  readonly correct: boolean;
  readonly now: Date;
}

export interface ApplyAttemptResult {
  readonly correct: boolean;
  readonly skill: SkillEstimate;
  readonly concept: ConceptState;
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createConceptState(conceptId: string): ConceptState {
  return {
    conceptId,
    mastery: CONCEPT_MASTERY_SEED,
    evidenceCount: 0,
    lastErrorAt: null,
    lastSeenAt: null,
  };
}

/** A known concept brings no new questions; it only comes back in reviews. */
export function isConceptKnown(state: Pick<ConceptState, 'mastery' | 'evidenceCount'>): boolean {
  return state.mastery >= CONCEPT_KNOWN_MASTERY && state.evidenceCount >= CONCEPT_KNOWN_EVIDENCE;
}

export function applyAttempt(input: ApplyAttemptInput): ApplyAttemptResult {
  const outcome = input.correct ? 1 : 0;
  const mastery = clamp(
    input.concept.mastery + CONCEPT_MASTERY_ALPHA * (outcome - input.concept.mastery),
    0,
    1,
  );
  const now = input.now.toISOString();

  return {
    correct: input.correct,
    skill: updateEloEstimate(input.skill, input.difficultyB, input.correct),
    concept: {
      conceptId: input.concept.conceptId,
      mastery: round(mastery),
      evidenceCount: input.concept.evidenceCount + 1,
      lastErrorAt: input.correct ? input.concept.lastErrorAt : now,
      lastSeenAt: now,
    },
  };
}
