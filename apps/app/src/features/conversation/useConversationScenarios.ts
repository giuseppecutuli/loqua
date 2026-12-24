import type { ConversationScenarioList, ConversationScenarioView } from '@loqua/core';
import { useCallback, useEffect, useRef, useState } from 'react';

import { fetchConversationScenarios, type ScenarioFilter } from './api';

export interface ConversationScenariosController {
  readonly loading: boolean;
  readonly loadingMore: boolean;
  readonly error: boolean;
  readonly scenarios: readonly ConversationScenarioView[];
  readonly mode: ConversationScenarioList['mode'];
  readonly total: number;
  readonly hasMore: boolean;
  readonly filter: ScenarioFilter;
  readonly topics: ConversationScenarioList['topics'];
  readonly levels: ConversationScenarioList['levels'];
  setFilter(filter: ScenarioFilter): void;
  loadMore(): void;
  reload(): void;
}

const EMPTY: ConversationScenarioList = {
  scenarios: [],
  mode: 'recommended',
  nextCursor: null,
  total: 0,
  topics: [],
  levels: [],
};

export function useConversationScenarios(
  initialFilter: ScenarioFilter = {},
): ConversationScenariosController {
  const [filter, setFilterState] = useState<ScenarioFilter>(initialFilter);
  const [list, setList] = useState<ConversationScenarioList>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  // Drops responses for a filter the learner has already left.
  const requestId = useRef(0);

  const load = useCallback(async (next: ScenarioFilter) => {
    const id = ++requestId.current;
    setLoading(true);
    setError(false);
    try {
      const page = await fetchConversationScenarios(next);
      if (id === requestId.current) setList(page);
    } catch {
      if (id === requestId.current) setError(true);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  const loadMore = useCallback(async () => {
    if (list.nextCursor === null || loadingMore) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const page = await fetchConversationScenarios(filter, list.nextCursor);
      if (id === requestId.current) {
        setList((current) => ({ ...page, scenarios: [...current.scenarios, ...page.scenarios] }));
      }
    } catch {
      if (id === requestId.current) setError(true);
    } finally {
      setLoadingMore(false);
    }
  }, [filter, list.nextCursor, loadingMore]);

  return {
    loading,
    loadingMore,
    error,
    scenarios: list.scenarios,
    mode: list.mode,
    total: list.total,
    hasMore: list.nextCursor !== null,
    filter,
    topics: list.topics,
    levels: list.levels,
    setFilter: (next) => setFilterState({ ...next }),
    loadMore: () => void loadMore(),
    reload: () => void load(filter),
  };
}
