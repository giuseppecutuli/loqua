import { defaultTasteProfile, deterministicExplanation, type MediaCandidate } from '@loqua/core';

import type { MediaProgressRecord } from '../../repos/media.js';
import {
  buildCandidate,
  findApprovedTitle,
  MediaError,
  requireProfile,
  resolveLevel,
  toTaste,
  type DeterministicExplanation,
  type MediaServiceDeps,
} from './context.js';

const DEFAULT_REGION = 'IT';
const GUIDE_VERSION = 1;

export interface MediaDetail {
  readonly media: MediaCandidate;
  readonly reason: DeterministicExplanation;
  readonly progress: MediaProgressRecord | null;
  /** Only a guide that already exists: looking at a title neither starts it nor calls the AI. */
  readonly guide: Record<string, unknown> | null;
}

export async function getMediaDetail(
  deps: MediaServiceDeps,
  userId: string,
  mediaId: string,
): Promise<MediaDetail> {
  const { profile } = await requireProfile(deps, userId);
  const title = await findApprovedTitle(deps, profile.targetLang, mediaId);
  const tasteRecord = await deps.media.getTasteProfile(profile.id);
  const tastes = tasteRecord ? toTaste(tasteRecord) : defaultTasteProfile(DEFAULT_REGION);
  const now = deps.now();
  const [rows, level, progress] = await Promise.all([
    deps.media.listAvailability([mediaId], tastes.region),
    resolveLevel(deps, userId, profile),
    deps.media.getMediaProgress(profile.id, mediaId),
  ]);
  const media = buildCandidate(title, rows, tastes.region, now);
  if (!media) {
    throw new MediaError(500, 'media_candidate_unavailable', 'Media candidate unavailable');
  }
  const cached = await deps.media.getMediaGuide(mediaId, profile.id, level, GUIDE_VERSION);
  const reason = deterministicExplanation(media, {
    targetLang: profile.targetLang,
    level,
    tastes,
    weakConcepts: [],
    recentErrorTypes: [],
    region: tastes.region,
    weeklyMinutes: tastes.weeklyMinutes,
    history: { excludedIds: [], lastRecommendedIds: [], recentTags: [] },
    limit: 1,
    seed: 0,
  });
  return { media, reason, progress, guide: cached?.guideJson ?? null };
}
