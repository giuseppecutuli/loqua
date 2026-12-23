import type { WordPlan } from '@loqua/core';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { fetchWordPlan } from './api';

/** Today's words for the card on the home screen, refreshed each time it is shown. */
export function useWordPlan(): WordPlan | null {
  const [plan, setPlan] = useState<WordPlan | null>(null);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void fetchWordPlan()
        .then((next) => {
          if (active) setPlan(next);
        })
        .catch(() => {
          if (active) setPlan(null);
        });
      return () => {
        active = false;
      };
    }, []),
  );
  return plan;
}
