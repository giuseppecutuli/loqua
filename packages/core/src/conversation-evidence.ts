import { CONCEPT_MASTERY_ALPHA, type ConceptState } from './attempts.js';
import { updateEloEstimate, type SkillEstimate } from './assessment.js';

/** Fewer checked turns say too little about the learner. */
export const CONVERSATION_MIN_TURNS = 2;
export const CONVERSATION_CLEAN_SHARE = 2 / 3;
/** A right use in free speech may be luck or avoidance of harder forms: it counts half. */
export const DEMONSTRATED_WEIGHT = 0.5;

export type CorrectionSeverity = 'low' | 'medium' | 'high';

/** A turn is clean when nothing worse than a slip was corrected in it. */
export function isCleanTurn(severities: readonly CorrectionSeverity[]): boolean {
  return severities.every((severity) => severity === 'low');
}

/**
 * One conversation is one observation of the skill, however long: the turns of a conversation are
 * not independent, and the scenario sets the difficulty.
 */
export function applyConversationToSkill(
  estimate: SkillEstimate,
  cleanTurns: readonly boolean[],
  difficultyB: number,
): SkillEstimate | null {
  if (cleanTurns.length < CONVERSATION_MIN_TURNS) return null;
  const share = cleanTurns.filter(Boolean).length / cleanTurns.length;
  return updateEloEstimate(estimate, difficultyB, share >= CONVERSATION_CLEAN_SHARE);
}

export function applyConversationToConcept(
  state: ConceptState,
  outcome: 'corrected' | 'demonstrated',
  now: Date,
): ConceptState {
  const target = outcome === 'demonstrated' ? 1 : 0;
  const alpha = CONCEPT_MASTERY_ALPHA * (outcome === 'demonstrated' ? DEMONSTRATED_WEIGHT : 1);
  const mastery = state.mastery + alpha * (target - state.mastery);
  const at = now.toISOString();
  return {
    conceptId: state.conceptId,
    mastery: Math.round(Math.min(1, Math.max(0, mastery)) * 10_000) / 10_000,
    evidenceCount: state.evidenceCount + 1,
    lastErrorAt: outcome === 'corrected' ? at : state.lastErrorAt,
    lastSeenAt: at,
  };
}
