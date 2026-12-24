import type { SavedPhrase } from '@loqua/core';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { deletePhrase, fetchPhrasePractice, listPhrases } from './api';

export interface PhrasesController {
  readonly loading: boolean;
  readonly error: boolean;
  readonly phrases: readonly SavedPhrase[];
  /** Phrases to practise now. */
  readonly due: number;
  reload(): void;
  remove(id: string): Promise<void>;
}

export function usePhrases(): PhrasesController {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [phrases, setPhrases] = useState<readonly SavedPhrase[]>([]);

  const [due, setDue] = useState(0);

  const load = useCallback(async () => {
    setError(false);
    try {
      const [saved, practice] = await Promise.all([
        listPhrases(),
        // The list stays useful without the practice, for example on a server that predates it.
        fetchPhrasePractice().catch(() => []),
      ]);
      setPhrases(saved);
      setDue(practice.length);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  // Phrases saved in a session, or just practised, must show when the learner comes back.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const remove = useCallback(async (id: string) => {
    await deletePhrase(id);
    setPhrases((current) => current.filter((phrase) => phrase.id !== id));
  }, []);

  return { loading, error, phrases, due, reload: () => void load(), remove };
}
