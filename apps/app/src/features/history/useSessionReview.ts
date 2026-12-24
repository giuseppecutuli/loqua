import type { SessionReview } from '@loqua/core';
import { useCallback, useEffect, useState } from 'react';

import { fetchSessionReview } from './api';

export interface SessionReviewController {
  readonly error: boolean;
  readonly review: SessionReview | null;
  reload(): void;
}

export function useSessionReview(id: string | null): SessionReviewController {
  const [error, setError] = useState(false);
  const [review, setReview] = useState<SessionReview | null>(null);

  const load = useCallback(async () => {
    setError(false);
    try {
      if (!id) throw new Error('missing_session');
      setReview(await fetchSessionReview(id));
    } catch {
      setError(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  return { error, review, reload: () => void load() };
}
