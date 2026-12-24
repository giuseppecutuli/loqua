import { skillIdFor } from '@loqua/content';
import {
  SKILL_DOMAINS,
  decayedSe,
  generateUuidV7,
  levelReached,
  type CefrLevel,
  type LearnerProfile,
} from '@loqua/core';

import type { SessionItemRecord } from '../../repos/session.js';
import type { SessionDeps } from './planning.js';

type PromotionDeps = Pick<SessionDeps, 'account' | 'assessments' | 'sessions' | 'now'>;

/** The level the answers so far already point to, when it is above the current one. */
export async function reachedLevel(
  deps: Pick<PromotionDeps, 'sessions' | 'now'>,
  profile: LearnerProfile,
): Promise<CefrLevel | null> {
  if (!profile.proficiencyEstimate) return null;
  const states = await Promise.all(
    SKILL_DOMAINS.map((domain) =>
      deps.sessions.getSkillState(profile.userId, skillIdFor(profile.targetLang, domain)),
    ),
  );
  const now = deps.now();
  return levelReached(
    profile.proficiencyEstimate,
    states.flatMap((state) =>
      state
        ? [{ theta: state.theta, se: decayedSe(state.se, state.lastSeenAt, now), nObs: state.nObs }]
        : [],
    ),
  );
}

/**
 * Closes a lesson: the learner moves up when the level was within reach before it (written in the
 * lesson when it was planned) and still is after it.
 */
export async function promoteAfterLesson(
  deps: PromotionDeps,
  profile: LearnerProfile,
  items: readonly SessionItemRecord[],
): Promise<CefrLevel | null> {
  const expected = items.find((item) => item.rationale.reachedLevel !== undefined)?.rationale
    .reachedLevel;
  if (expected === undefined) return null;
  const level = await reachedLevel(deps, profile);
  if (level === null || level !== expected) return null;
  const timestamp = deps.now().toISOString();
  await deps.account.upsertProfile({
    ...profile,
    proficiencyEstimate: level,
    updatedAt: timestamp,
  });
  await deps.assessments.addLevelEvent({
    id: generateUuidV7(),
    userId: profile.userId,
    profileId: profile.id,
    skillId: null,
    fromLevel: profile.proficiencyEstimate,
    toLevel: level,
    reason: 'promotion',
    detail: { sessionId: items[0]?.sessionId ?? null },
    createdAt: timestamp,
  });
  return level;
}
