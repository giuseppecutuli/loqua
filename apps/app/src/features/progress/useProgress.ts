import type { GamificationBadge, ProgressSummary, WeekInsights } from '@loqua/core';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { fetchGamification, fetchInsights, fetchProgress } from './api';

export interface ProgressController {
  readonly loading: boolean;
  readonly error: boolean;
  readonly progress: ProgressSummary | null;
  readonly insights: WeekInsights | null;
  readonly badges: readonly GamificationBadge[];
  reload(): void;
}

export function useProgress(): ProgressController {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  const [insights, setInsights] = useState<WeekInsights | null>(null);

  const [badges, setBadges] = useState<readonly GamificationBadge[]>([]);

  const load = useCallback(async () => {
    setError(false);
    try {
      const [nextProgress, nextInsights, gamification] = await Promise.all([
        fetchProgress(),
        fetchInsights(),
        fetchGamification(),
      ]);
      setBadges(gamification.badges);
      setProgress(nextProgress);
      setInsights(nextInsights);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return {
    loading,
    error,
    progress,
    insights,
    badges,
    reload: () => void load(),
  };
}
