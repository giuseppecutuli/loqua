import type { MediaKind } from '@loqua/core';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { fetchMediaProgress, fetchMediaRecommendations } from './api';
import type { MediaProgressEntry, MediaRecommendationView } from './types';

const RECOMMENDATIONS = 6;

export interface LibraryController {
  readonly kind: MediaKind | null;
  readonly loading: boolean;
  readonly error: boolean;
  readonly hasTaste: boolean;
  readonly recommendations: readonly MediaRecommendationView[];
  readonly titles: readonly MediaProgressEntry[];
  setKind(kind: MediaKind | null): void;
  reload(): void;
}

export function useLibrary(): LibraryController {
  const [kind, setKind] = useState<MediaKind | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [hasTaste, setHasTaste] = useState(false);
  const [recommendations, setRecommendations] = useState<readonly MediaRecommendationView[]>([]);
  const [titles, setTitles] = useState<readonly MediaProgressEntry[]>([]);
  // Drops the answer for a filter the learner has already left.
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setError(false);
    try {
      const [list, progress] = await Promise.all([
        fetchMediaRecommendations(RECOMMENDATIONS, kind),
        fetchMediaProgress(),
      ]);
      if (id !== requestId.current) return;
      setRecommendations(list.recommendations);
      setHasTaste(list.taste !== null);
      setTitles(progress);
    } catch {
      if (id === requestId.current) setError(true);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [kind]);

  // Also after a title was started or discarded on its own page.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return {
    kind,
    loading,
    error,
    hasTaste,
    recommendations,
    titles: kind === null ? titles : titles.filter((entry) => entry.kind === kind),
    setKind,
    reload: () => {
      setLoading(true);
      void load();
    },
  };
}
