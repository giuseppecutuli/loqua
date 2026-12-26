import type {
  CefrLevel,
  ExamAnswer,
  ExamLevel,
  PlacementFeedback,
  ProductionFeedback,
  SessionView,
} from '@loqua/core';
import { useCallback, useEffect, useRef, useState } from 'react';

import { savePhrase } from '../phrases/api';
import { ApiError } from '../../lib/http';
import {
  skipSessionItem,
  startErrorPractice,
  startExam,
  startSession,
  submitSessionAttempt,
  type SessionAnswer,
} from './api';

export interface MissedItem {
  readonly conceptId: string;
  readonly prompt: string;
  readonly answer: string;
  readonly explanation: string;
}

export interface SessionResults {
  readonly answered: number;
  readonly correct: number;
  readonly missed: readonly MissedItem[];
  /** One entry per question met, skipped ones included. */
  readonly answers: readonly ExamAnswer[];
}

const EMPTY_RESULTS: SessionResults = { answered: 0, correct: 0, missed: [], answers: [] };

export interface SessionController {
  readonly loading: boolean;
  readonly error: boolean;
  readonly session: SessionView | null;
  readonly feedback: PlacementFeedback | null;
  readonly production: ProductionFeedback | null;
  readonly errorCode: string | null;
  readonly selected: string | null;
  readonly busy: boolean;
  readonly phraseSaved: boolean;
  readonly results: SessionResults;
  /** The new level, when this lesson proved it. */
  readonly promotedTo: CefrLevel | null;
  choose(answer: SessionAnswer): Promise<void>;
  skip(): Promise<void>;
  saveCurrentPhrase(text: string, sourceRef: string): Promise<void>;
  advance(): void;
  reload(): void;
}

/** `topics` is a comma-separated list, as it travels in the address; null is the errors. */
export interface SessionPractice {
  readonly topics: string | null;
}

/**
 * With `examLevel` it runs a mock exam: every answer moves straight on, without feedback.
 * With `practice` the questions are about the learner's recent errors, or about some topics.
 */
export function useSession(
  examLevel: ExamLevel | null = null,
  practice: SessionPractice | null = null,
): SessionController {
  const practising = practice !== null;
  const topics = practice?.topics ?? null;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [session, setSession] = useState<SessionView | null>(null);
  const [pendingSession, setPendingSession] = useState<SessionView | null>(null);
  const [feedback, setFeedback] = useState<PlacementFeedback | null>(null);
  const [production, setProduction] = useState<ProductionFeedback | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [phraseSaved, setPhraseSaved] = useState(false);
  const [results, setResults] = useState<SessionResults>(EMPTY_RESULTS);
  const [promotedTo, setPromotedTo] = useState<CefrLevel | null>(null);
  const itemStartedAt = useRef(Date.now());

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    setErrorCode(null);
    setProduction(null);
    setFeedback(null);
    setSelected(null);
    setPendingSession(null);
    setPhraseSaved(false);
    setResults(EMPTY_RESULTS);
    setPromotedTo(null);
    try {
      setSession(
        await (examLevel
          ? startExam(examLevel)
          : practising
            ? startErrorPractice(topics?.split(','))
            : startSession()),
      );
    } catch (caught) {
      setError(true);
      setErrorCode(caught instanceof ApiError ? caught.code : null);
    } finally {
      setLoading(false);
    }
  }, [examLevel, practising, topics]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    itemStartedAt.current = Date.now();
  }, [session?.current?.id]);

  const choose = useCallback(
    async (answer: SessionAnswer) => {
      const current = session?.current;
      if (!current || busy || feedback) return;
      setBusy(true);
      setSelected(answer.optionId ?? answer.text ?? null);
      setError(false);
      setErrorCode(null);
      try {
        const response = await submitSessionAttempt(
          session.id,
          current.id,
          answer,
          Math.max(0, Date.now() - itemStartedAt.current),
        );
        if (examLevel) {
          setSession(response.session);
          setSelected(null);
        } else {
          setPendingSession(response.session);
          setFeedback(response.feedback);
          setProduction(response.production ?? null);
        }
        setPromotedTo(response.promotedTo ?? null);
        const result = response.feedback;
        const answerText =
          result.correctAnswer ??
          current.item.options.find((option) => option.id === result.correctOptionId)?.text ??
          '';
        setResults((previous) => ({
          answered: previous.answered + 1,
          correct: previous.correct + (result.correct ? 1 : 0),
          answers: [...previous.answers, { skill: current.item.skill, correct: result.correct }],
          missed: result.correct
            ? previous.missed
            : [
                ...previous.missed,
                {
                  conceptId: current.item.conceptId,
                  prompt: current.item.prompt,
                  answer: answerText,
                  explanation: result.explanation,
                },
              ],
        }));
      } catch (caught) {
        setError(true);
        setErrorCode(caught instanceof ApiError ? caught.code : null);
        setSelected(null);
      } finally {
        setBusy(false);
      }
    },
    [busy, examLevel, feedback, session],
  );

  const saveCurrentPhrase = useCallback(
    async (text: string, sourceRef: string) => {
      if (phraseSaved || !session?.current) return;
      try {
        await savePhrase(text, sourceRef);
        setPhraseSaved(true);
      } catch {
        setError(true);
      }
    },
    [phraseSaved, session],
  );

  const skip = useCallback(async () => {
    const current = session?.current;
    if (!current || busy || feedback) return;
    setBusy(true);
    setError(false);
    setErrorCode(null);
    try {
      setSession(await skipSessionItem(session.id, current.id));
      setResults((previous) => ({
        ...previous,
        answers: [...previous.answers, { skill: current.item.skill, correct: false }],
      }));
      setSelected(null);
      setPhraseSaved(false);
    } catch (caught) {
      setError(true);
      setErrorCode(caught instanceof ApiError ? caught.code : null);
    } finally {
      setBusy(false);
    }
  }, [busy, feedback, session]);

  const advance = useCallback(() => {
    if (pendingSession) {
      setSession(pendingSession);
      setPendingSession(null);
    }
    setFeedback(null);
    setProduction(null);
    setErrorCode(null);
    setSelected(null);
    setPhraseSaved(false);
  }, [pendingSession]);

  return {
    loading,
    error,
    session,
    feedback,
    production,
    errorCode,
    selected,
    busy,
    phraseSaved,
    results,
    promotedTo,
    choose,
    skip,
    saveCurrentPhrase,
    advance,
    reload: () => void load(),
  };
}
