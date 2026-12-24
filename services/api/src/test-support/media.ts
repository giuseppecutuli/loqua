import { MEDIA_CATALOG } from '@loqua/content';

import {
  InMemoryMediaStore,
  type MediaAvailabilityRecord,
  type MediaTitleRecord,
} from '../repos/media.js';

/** The whole catalog, approved, in memory. */
export function seededMediaStore(now: Date): InMemoryMediaStore {
  const store = new InMemoryMediaStore();
  const timestamp = now.toISOString();
  const titles: MediaTitleRecord[] = MEDIA_CATALOG.map((entry) => ({
    id: entry.id,
    kind: entry.kind,
    targetLang: entry.targetLang,
    title: entry.title,
    originalTitle: entry.originalTitle ?? null,
    releaseYear: entry.releaseYear,
    synopsisNative: entry.synopsis,
    difficultyBand: entry.difficultyBand,
    difficultyScore: entry.difficultyScore,
    coverage: { ...entry.coverage },
    editorialQuality: entry.editorialQuality,
    languageVariety: entry.languageVariety ?? null,
    subtitleAvailability: [...entry.subtitleAvailability],
    speechRateWpm: null,
    durationMinutes: entry.durationMinutes ?? null,
    episodeCount: entry.episodeCount ?? null,
    episodeMinutes: entry.episodeMinutes ?? null,
    pageCount: entry.pageCount ?? null,
    ageRating: entry.ageRating ?? null,
    contentWarnings: [...entry.contentWarnings],
    genres: [...entry.genres],
    themes: [...entry.themes],
    externalIds: {},
    coverRef: null,
    licenseNote: entry.licenseNote,
    reviewStatus: 'approved',
    createdAt: timestamp,
    updatedAt: timestamp,
  }));
  store.seedTitles(titles);

  const availability: MediaAvailabilityRecord[] = MEDIA_CATALOG.flatMap((entry) =>
    entry.availability.map((row) => ({
      id: `${entry.id}:${row.region}:${row.provider}`,
      mediaId: entry.id,
      region: row.region,
      provider: row.provider,
      accessType: row.accessType,
      providerUrl: null,
      priceNote: row.priceNote ?? null,
      lastCheckedAt: timestamp,
    })),
  );
  store.seedAvailability(availability);
  return store;
}
