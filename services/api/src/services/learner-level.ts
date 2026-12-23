import { isCefrLevel, type CefrLevel, type LearnerProfile } from '@loqua/core';

import type { AssessmentStore } from '../repos/assessment.js';

/** The learner's level: the profile estimate, else the latest assessment, else the start. */
export async function resolveLevel(
  deps: { readonly assessments: AssessmentStore },
  userId: string,
  profile: LearnerProfile,
): Promise<CefrLevel> {
  if (isCefrLevel(profile.proficiencyEstimate)) return profile.proficiencyEstimate;
  const progress = await deps.assessments.getProgress(userId, profile.id);
  const latest = progress.latest?.overallLevel;
  return isCefrLevel(latest) ? latest : 'A1';
}
