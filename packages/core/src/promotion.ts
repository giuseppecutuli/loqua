import type { SkillEstimate } from './assessment.js';
import { cefrCutScore, nextCefrLevel, type CefrLevel } from './skills.js';

/** Answers a skill needs before it says something about the overall level. */
export const PROMOTION_MIN_OBS = 5;
export const PROMOTION_MIN_SKILLS = 3;

/**
 * The next level, when the learner already works there: the average ability is above its cut even
 * at the low end of its uncertainty, and no measured skill lags below the current level.
 * One lucky lesson is not enough: the caller asks for it before and after a lesson.
 */
export function levelReached(
  level: CefrLevel,
  skills: readonly SkillEstimate[],
): CefrLevel | null {
  const next = nextCefrLevel(level);
  const measured = skills.filter((skill) => skill.nObs >= PROMOTION_MIN_OBS);
  if (!next || measured.length < PROMOTION_MIN_SKILLS) return null;
  if (measured.some((skill) => skill.theta < cefrCutScore(level))) return null;
  const low = measured.reduce((sum, skill) => sum + skill.theta - skill.se, 0) / measured.length;
  return low >= cefrCutScore(next) ? next : null;
}
