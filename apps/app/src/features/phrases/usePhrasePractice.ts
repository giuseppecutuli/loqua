import type { PhraseExercise, PhraseReview } from '@loqua/core';
import { useCallback, useEffect, useRef, useState } from 'react';

import { fetchPhrasePractice, reviewPhrase } from './api';

export interface PhrasePracticeController {
  readonly status: 'loading' | 'error' | 'empty' | 'practice' | 'done';
  readonly exercise: PhraseExercise | null;
  readonly review: PhraseReview | null;
  readonly completed: number;
  readonly total: number;
  readonly correct: number;
  readonly busy: boolean;
  readonly saveError: boolean;
  submit(given: string): Promise<void>;
  next(): void;
  reload(): void;
}

export function usePhrasePractice(): PhrasePracticeController {
  const [exercises, setExercises] = useState<readonly PhraseExercise[] | null>(null);
  const [error, setError] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [review, setReview] = useState<PhraseReview | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const startedAt = useRef(Date.now());

  const load = useCallback(async () => {
    setError(false);
    setExercises(null);
    setCompleted(0);
    setCorrect(0);
    setReview(null);
    try {
      setExercises(await fetchPhrasePractice());
      startedAt.current = Date.now();
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const exercise = exercises?.[completed] ?? null;

  const submit = useCallback(
    async (given: string) => {
      if (!exercise || busy || review) return;
      setBusy(true);
      setSaveError(false);
      try {
        const result = await reviewPhrase(exercise.id, given, Date.now() - startedAt.current);
        setReview(result);
        if (result.correct) setCorrect((count) => count + 1);
      } catch {
        setSaveError(true);
      } finally {
        setBusy(false);
      }
    },
    [busy, exercise, review],
  );

  const next = useCallback(() => {
    setReview(null);
    setCompleted((count) => count + 1);
    startedAt.current = Date.now();
  }, []);

  const total = exercises?.length ?? 0;
  const status = error
    ? 'error'
    : exercises === null
      ? 'loading'
      : total === 0
        ? 'empty'
        : exercise
          ? 'practice'
          : 'done';

  return {
    status,
    exercise,
    review,
    completed,
    total,
    correct,
    busy,
    saveError,
    submit,
    next,
    reload: () => void load(),
  };
}
