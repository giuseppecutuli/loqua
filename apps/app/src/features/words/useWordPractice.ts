import {
  advanceWordQueue,
  buildWordExercise,
  buildWordQueue,
  canonicalWordAnswer,
  isWordAnswerCorrect,
  type Glossary,
  type GlossarySense,
  type WordExercise,
  type WordOutcome,
  type WordStep,
} from '@loqua/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { loadGlossary } from '../glossary/data';
import { fetchWordPlan, reviewWord } from './api';
import { loadWordPath } from './data';

interface Material {
  readonly glossary: Glossary;
  readonly path: readonly string[];
  /** Changes the order of the options from one day to the next. */
  readonly seed: string;
}

export interface WordAnswer {
  readonly correct: boolean;
  /** What the learner chose or wrote; empty after "I don't know". */
  readonly given: string;
}

export interface WordPractice {
  readonly status: 'loading' | 'error' | 'empty' | 'practice' | 'done';
  readonly step: WordStep | null;
  readonly exercise: WordExercise | null;
  readonly senses: readonly GlossarySense[];
  readonly answer: WordAnswer | null;
  readonly remaining: number;
  readonly completed: number;
  readonly practised: number;
  readonly busy: boolean;
  readonly saveError: boolean;
  submit(given: string, hintUsed: boolean): Promise<void>;
  meet(known: boolean): Promise<void>;
  next(): void;
  reload(): void;
}

export function useWordPractice(targetLang: string, nativeLang: string): WordPractice {
  const [material, setMaterial] = useState<Material | null>(null);
  const [queue, setQueue] = useState<readonly WordStep[]>([]);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [answer, setAnswer] = useState<WordAnswer | null>(null);
  const [completed, setCompleted] = useState(0);
  const [practised, setPractised] = useState(0);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [version, setVersion] = useState(0);
  const shownAt = useRef(Date.now());

  useEffect(() => {
    if (!targetLang) return;
    let active = true;
    setStatus('loading');
    void Promise.all([
      fetchWordPlan(),
      loadGlossary(targetLang, nativeLang),
      loadWordPath(targetLang),
    ])
      .then(([plan, glossary, path]) => {
        if (!active) return;
        const usable = plan.words.filter((entry) => Object.hasOwn(glossary.entries, entry.word));
        setMaterial({ glossary, path, seed: new Date().toISOString().slice(0, 10) });
        setQueue(buildWordQueue(usable));
        setAnswer(null);
        setCompleted(0);
        setPractised(0);
        setSaveError(false);
        setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [targetLang, nativeLang, version]);

  const step = queue[0] ?? null;
  const exercise = useMemo(
    () =>
      material && step?.kind === 'exercise'
        ? buildWordExercise({ ...material, targetLang, planned: step.planned, round: step.round })
        : null,
    [material, step, targetLang],
  );

  useEffect(() => {
    shownAt.current = Date.now();
  }, [step]);

  const advance = useCallback((outcome: WordOutcome) => {
    setQueue((current) => advanceWordQueue(current, outcome));
    setCompleted((current) => current + 1);
    setAnswer(null);
    setSaveError(false);
  }, []);

  /** Runs a save; the step stays where it is when the answer did not reach the server. */
  const save = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setSaveError(false);
    try {
      await action();
    } catch {
      setSaveError(true);
    } finally {
      setBusy(false);
    }
  }, []);

  const submit = useCallback(
    async (given: string, hintUsed: boolean) => {
      if (!material || !step || step.kind !== 'exercise' || answer || busy) return;
      const { word } = step.planned;
      const canonical = canonicalWordAnswer(material.glossary, word, given, targetLang);
      if (step.round > 0) {
        setAnswer({ correct: isWordAnswerCorrect(word, canonical), given });
        return;
      }
      const latencyMs = Math.min(Date.now() - shownAt.current, 3_600_000);
      await save(async () => {
        const correct = await reviewWord({ word, answer: canonical, hintUsed, latencyMs });
        setAnswer({ correct, given });
        setPractised((current) => current + 1);
      });
    },
    [answer, busy, material, save, step, targetLang],
  );

  const meet = useCallback(
    async (known: boolean) => {
      if (step?.kind !== 'meet' || busy) return;
      if (!known) {
        advance('met');
        return;
      }
      await save(async () => {
        await reviewWord({ word: step.planned.word, known: true });
        advance('known');
      });
    },
    [advance, busy, save, step],
  );

  const next = useCallback(() => {
    if (answer) advance(answer.correct ? 'correct' : 'wrong');
  }, [advance, answer]);
  const reload = useCallback(() => setVersion((current) => current + 1), []);

  const finished = completed > 0 ? 'done' : 'empty';
  return {
    status: status !== 'ready' ? status : step ? 'practice' : finished,
    step,
    exercise,
    senses: (step && material?.glossary.entries[step.planned.word]) || [],
    answer,
    remaining: queue.length,
    completed,
    practised,
    busy,
    saveError,
    submit,
    meet,
    next,
    reload,
  };
}
