import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { fetchMediaProgress } from './api';
import { isInProgress, type MediaProgressEntry } from './types';

/** Titles being watched or read, latest first; empty while unknown, so a page never waits for it. */
export function useStartedTitles(): readonly MediaProgressEntry[] {
  const [titles, setTitles] = useState<readonly MediaProgressEntry[]>([]);
  useFocusEffect(
    useCallback(() => {
      fetchMediaProgress().then(
        (entries) => setTitles(entries.filter(isInProgress)),
        () => setTitles([]),
      );
    }, []),
  );
  return titles;
}
