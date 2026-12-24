import { useCallback, useEffect, useState } from 'react';

import {
  fetchMediaDetail,
  fetchMediaGuide,
  saveMediaProgress,
  sendMediaFeedback,
  submitMediaReflection,
} from './api';
import type {
  MediaDetailView,
  MediaFeedbackInput,
  MediaReflectionInput,
  MediaReflectionView,
} from './types';

export type RejectReason = MediaFeedbackInput['difficulty'];

export interface TitleController {
  readonly status: 'loading' | 'error' | 'ready';
  readonly detail: MediaDetailView | null;
  readonly busy: boolean;
  /** The last action that did not reach the server, so the message shows next to its button. */
  readonly failed: 'action' | 'reflection' | null;
  readonly reflection: MediaReflectionView | null;
  reload(): void;
  start(): Promise<void>;
  finish(): Promise<void>;
  stop(): Promise<void>;
  /** True once the title is out of the suggestions. */
  reject(difficulty?: RejectReason): Promise<boolean>;
  reflect(input: MediaReflectionInput): Promise<boolean>;
}

export function useTitle(mediaId: string): TitleController {
  const [status, setStatus] = useState<TitleController['status']>('loading');
  const [detail, setDetail] = useState<MediaDetailView | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<TitleController['failed']>(null);
  const [reflection, setReflection] = useState<MediaReflectionView | null>(null);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      setDetail(await fetchMediaDetail(mediaId));
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [mediaId]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = useCallback(
    async (
      action: () => Promise<void>,
      kind: 'action' | 'reflection' = 'action',
    ): Promise<boolean> => {
      setBusy(true);
      setFailed(null);
      try {
        await action();
        return true;
      } catch {
        setFailed(kind);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const saveStatus = async (next: 'finished' | 'abandoned') => {
    await act(async () => {
      const percent = next === 'finished' ? 100 : (detail?.progress?.progressPct ?? 0);
      const progress = await saveMediaProgress(mediaId, next, percent);
      setDetail((current) => (current ? { ...current, progress } : current));
    });
  };

  return {
    status,
    detail,
    busy,
    failed,
    reflection,
    reload: () => void load(),
    start: async () => {
      await act(async () => {
        const { guide, progress } = await fetchMediaGuide(mediaId);
        setDetail((current) => (current ? { ...current, guide, progress } : current));
      });
    },
    finish: () => saveStatus('finished'),
    stop: () => saveStatus('abandoned'),
    reject: (difficulty) =>
      act(async () => {
        await sendMediaFeedback(mediaId, { kind: 'rejected', difficulty });
      }),
    reflect: (input) =>
      act(async () => {
        setReflection(await submitMediaReflection(mediaId, input));
      }, 'reflection'),
  };
}
