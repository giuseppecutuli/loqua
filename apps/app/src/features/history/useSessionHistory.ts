import type { SessionHistoryEntry } from '@loqua/core';
import { useCallback, useEffect, useState } from 'react';

import { fetchSessionHistory } from './api';

export interface SessionHistoryController {
  readonly loading: boolean;
  readonly error: boolean;
  readonly sessions: readonly SessionHistoryEntry[];
  readonly hasMore: boolean;
  loadMore(): void;
}

export function useSessionHistory(): SessionHistoryController {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [sessions, setSessions] = useState<readonly SessionHistoryEntry[]>([]);
  const [before, setBefore] = useState<string | null>(null);

  const load = useCallback(async (from: string | null) => {
    setLoading(true);
    setError(false);
    try {
      const page = await fetchSessionHistory(from);
      setSessions((current) => (from ? [...current, ...page.sessions] : page.sessions));
      setBefore(page.nextBefore);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(null);
  }, [load]);

  return {
    loading,
    error,
    sessions,
    hasMore: before !== null,
    loadMore: () => void load(before),
  };
}
