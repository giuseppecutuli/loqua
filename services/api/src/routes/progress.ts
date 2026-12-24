import {
  buildCefrTrend,
  buildSkillRadar,
  cefrFromTheta,
  cefrRangeLabel,
  decayedSe,
  skillLevelFromMastery,
  type ProgressSummary,
  type SkillProgress,
} from '@loqua/core';
import { Hono } from 'hono';

import type { AppEnv } from '../auth.js';
import { errorResponse } from '../http.js';
import type { AccountRepository } from '../repos/account.js';
import type { AssessmentStore } from '../repos/assessment.js';

export interface ProgressRoutesDeps {
  readonly account: AccountRepository;
  readonly assessments: AssessmentStore;
  readonly now: () => Date;
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createProgressRoutes(deps: ProgressRoutesDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.get('/', async (c) => {
    const user = c.get('user');
    const snapshot = await deps.account.getLearner(user.id);
    if (!snapshot.profile) {
      return c.json(errorResponse('profile_required', 'Complete onboarding first'), 409);
    }

    const snapshotProgress = await deps.assessments.getProgress(user.id, snapshot.profile.id);
    const now = deps.now();
    const estimates = snapshotProgress.skills.map((skill) => ({
      ...skill,
      se: decayedSe(skill.se, skill.lastSeenAt, now),
    }));
    const { latest } = snapshotProgress;
    // Lessons can move the level after the last placement, whose range then no longer applies.
    const overallLevel = snapshot.profile.proficiencyEstimate ?? latest?.overallLevel ?? null;
    const skills: SkillProgress[] = estimates.map((skill) => ({
      skill: skill.skill,
      level: cefrFromTheta(skill.theta),
      range: cefrRangeLabel(skill.theta - skill.se, skill.theta + skill.se),
      confidence: round(clamp(1 - skill.se, 0, 1)),
      theta: round(skill.theta),
      se: round(skill.se),
      mastery: round(clamp(skill.mastery, 0, 1)),
      gameLevel: skillLevelFromMastery(skill.mastery),
      nObs: skill.nObs,
      lastSeenAt: skill.lastSeenAt,
    }));

    const progress: ProgressSummary = {
      overallLevel,
      overallRange: latest?.overallLevel === overallLevel ? (latest?.overallRange ?? null) : null,
      confidence: round(latest?.confidence ?? 0),
      latestAssessmentAt: latest?.completedAt ?? null,
      skills,
      skillRadar: buildSkillRadar(
        skills.map((skill) => ({
          skill: skill.skill,
          level: skill.level,
          mastery: skill.mastery,
          confidence: skill.confidence,
        })),
      ),
      cefrTrend: buildCefrTrend(snapshotProgress.history),
      events: [...snapshotProgress.events],
      priorities: [...(latest?.priorities ?? [])],
    };

    return c.json({ progress });
  });

  return app;
}
