import {
  defaultTasteProfile,
  deterministicExplanation,
  generateUuidV7,
  rankMedia,
  type MediaCandidate,
  type MediaKind,
  type RankMediaRequest,
  type ScoredRecommendation,
} from '@loqua/core';

import type {
  RecommendationRecord,
  RecommendationStatus,
  TasteProfileRecord,
} from '../../repos/media.js';
import {
  loadCandidates,
  loadHistory,
  loadWeakConcepts,
  requireProfile,
  resolveLevel,
  seedFor,
  toTaste,
  type DeterministicExplanation,
  type MediaServiceDeps,
} from './context.js';

const DEFAULT_REGION = 'IT';

export interface RecommendationView {
  readonly recommendationId: string;
  readonly status: RecommendationStatus;
  readonly media: MediaCandidate;
  readonly score: number;
  readonly components: ScoredRecommendation['components'];
  readonly reason: DeterministicExplanation;
}

export interface RecommendationList {
  readonly taste: TasteProfileRecord | null;
  readonly recommendations: RecommendationView[];
}

export async function listRecommendations(
  deps: MediaServiceDeps,
  userId: string,
  limit: number,
  kind?: MediaKind,
): Promise<RecommendationList> {
  const { profile } = await requireProfile(deps, userId);
  const tasteRecord = await deps.media.getTasteProfile(profile.id);
  // Titles at the right level are useful before the learner says anything about their tastes.
  const taste = tasteRecord ? toTaste(tasteRecord) : defaultTasteProfile(DEFAULT_REGION);
  const now = deps.now();
  const level = await resolveLevel(deps, userId, profile);
  const { weakConcepts, recentErrorTypes } = await loadWeakConcepts(deps, userId);
  const { history } = await loadHistory(deps, profile.id, profile.timezone);
  const known = await deps.media.listMediaProgress(profile.id);
  const candidates = (await loadCandidates(deps, profile.targetLang, taste.region, now)).filter(
    (candidate) => !kind || candidate.kind === kind,
  );

  const request: RankMediaRequest = {
    targetLang: profile.targetLang,
    level,
    tastes: kind ? { ...taste, formats: [kind] } : taste,
    weakConcepts,
    recentErrorTypes,
    region: taste.region,
    weeklyMinutes: taste.weeklyMinutes,
    // A title already started, finished or dropped is not a suggestion any more.
    history: {
      ...history,
      excludedIds: [
        ...new Set([...history.excludedIds, ...known.map((record) => record.mediaId)]),
      ],
    },
    limit,
    seed: seedFor(profile.id, now, profile.timezone),
  };

  const scored = rankMedia(candidates, request);
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + 7 * 86_400_000).toISOString();

  const persisted: RecommendationRecord[] = [];
  const views: RecommendationView[] = [];
  for (const item of scored) {
    const reason = deterministicExplanation(item.media, request);
    const record: RecommendationRecord = {
      id: generateUuidV7(),
      userId,
      profileId: profile.id,
      mediaId: item.media.id,
      score: item.score,
      scoreJson: { components: item.components, reason },
      reasonText: reason.whyItFits,
      source: 'rule',
      status: 'shown',
      createdAt,
      expiresAt,
    };
    persisted.push(record);
    views.push({
      recommendationId: record.id,
      status: record.status,
      media: item.media,
      score: item.score,
      components: item.components,
      reason,
    });
  }

  await deps.media.insertRecommendations(persisted);
  return { taste: tasteRecord, recommendations: views };
}
