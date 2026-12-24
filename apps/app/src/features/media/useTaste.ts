import type { TasteProfile } from '@loqua/core';
import { useCallback, useEffect, useState } from 'react';

import { deleteMediaTaste, fetchMediaTaste, saveMediaTaste } from './api';
import type { MediaTaste } from './types';

export interface TasteController {
  readonly status: 'loading' | 'error' | 'ready';
  readonly taste: MediaTaste | null;
  readonly busy: boolean;
  reload(): void;
  save(taste: TasteProfile): Promise<void>;
  reset(): Promise<void>;
}

export function useTaste(): TasteController {
  const [status, setStatus] = useState<TasteController['status']>('loading');
  const [taste, setTaste] = useState<MediaTaste | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      setTaste(await fetchMediaTaste());
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Failures reach the form, which shows them next to its buttons.
  const act = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  return {
    status,
    taste,
    busy,
    reload: () => void load(),
    save: (next) => act(async () => setTaste(await saveMediaTaste(next))),
    reset: () =>
      act(async () => {
        await deleteMediaTaste();
        setTaste(null);
      }),
  };
}
