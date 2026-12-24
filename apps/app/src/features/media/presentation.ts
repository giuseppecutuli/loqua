import type Ionicons from '@expo/vector-icons/Ionicons';
import type { MediaCandidate, MediaKind } from '@loqua/core';
import type { Translator } from '@loqua/ui';
import type { ComponentProps } from 'react';

import { MEDIA_KIND_LABELS } from '../../lib/labels';

export const MEDIA_KIND_ICONS: Record<MediaKind, ComponentProps<typeof Ionicons>['name']> = {
  movie: 'film-outline',
  series: 'tv-outline',
  book: 'book-outline',
};

/** "Serie · 24 episodi · 22 minuti" */
export function mediaFacts(media: MediaCandidate, t: Translator): string {
  return [
    t(MEDIA_KIND_LABELS[media.kind]),
    ...(media.durationMinutes === undefined
      ? []
      : [t('practice.media.duration.minutes', { count: media.durationMinutes })]),
    ...(media.episodeCount === undefined
      ? []
      : [t('practice.media.duration.episodes', { count: media.episodeCount })]),
    ...(media.episodeMinutes === undefined
      ? []
      : [t('practice.media.duration.minutes', { count: media.episodeMinutes })]),
    ...(media.pageCount === undefined
      ? []
      : [t('practice.media.duration.pages', { count: media.pageCount })]),
  ].join(' · ');
}
