import { CAN_DO_STATEMENTS, CONCEPTS, lockedConceptIds } from '@loqua/content';
import {
  buildCurriculumPlan,
  isConceptKnown,
  type CurriculumPlan,
  type LearnerProfile,
  type SkillDomain,
} from '@loqua/core';

import type { AssessmentStore } from '../repos/assessment.js';
import type { SessionStore } from '../repos/session.js';

export interface CurriculumDeps {
  readonly assessments: AssessmentStore;
  readonly sessions: SessionStore;
  readonly now: () => Date;
}

const WEAK_SKILLS = 3;

/** The two-week plan: the home screen announces its first day and the lesson follows it. */
export async function loadCurriculumPlan(
  deps: CurriculumDeps,
  userId: string,
  profile: Pick<LearnerProfile, 'id' | 'proficiencyEstimate' | 'dailyMinutes'>,
): Promise<CurriculumPlan> {
  const [progress, states] = await Promise.all([
    deps.assessments.getProgress(userId, profile.id),
    deps.sessions.listConceptStates(userId),
  ]);
  const weakSkills = progress.skills
    .slice()
    .sort((left, right) => left.mastery - right.mastery || left.skill.localeCompare(right.skill))
    .slice(0, WEAK_SKILLS)
    .map((skill) => skill.skill);
  // The estimate moves with the lessons, the last placement does not.
  const targetLevel = profile.proficiencyEstimate ?? progress.latest?.overallLevel ?? 'B1';
  return buildCurriculumPlan({
    targetLevel,
    dailyMinutes: profile.dailyMinutes,
    concepts: CONCEPTS.map((concept) => ({
      id: concept.id,
      domain: concept.domain as SkillDomain,
      level: concept.level,
    })),
    canDos: CAN_DO_STATEMENTS.map((canDo) => ({
      id: canDo.id,
      skill: canDo.skill,
      level: canDo.level,
      conceptIds: canDo.conceptIds,
    })),
    weakSkills,
    knownConceptIds: states.filter(isConceptKnown).map((state) => state.conceptId),
    lockedConceptIds: lockedConceptIds(
      targetLevel,
      Object.fromEntries(states.map((state) => [state.conceptId, state.mastery])),
    ),
    now: deps.now(),
  });
}
