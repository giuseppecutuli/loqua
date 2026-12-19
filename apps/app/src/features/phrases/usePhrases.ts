import type { SavedPhrase } from '@loqua/core';
import { useCallback, useEffect, useState } from 'react';

import { deletePhrase, listPhrases } from './api';

export interface PhrasesController {
  readonly loading: boolean;
  readonly error: boolean;
  readonly phrases: readonly SavedPhrase[];
  reload(): void;
  remove(id: string): Promise<void>;
}

export function usePhrases(): PhrasesController {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [phrases, setPhrases] = useState<readonly SavedPhrase[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setPhrases(await listPhrases());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = useCallback(async (id: string) => {
    await deletePhrase(id);
    setPhrases((current) => current.filter((phrase) => phrase.id !== id));
  }, []);

  return { loading, error, phrases, reload: () => void load(), remove };
}
