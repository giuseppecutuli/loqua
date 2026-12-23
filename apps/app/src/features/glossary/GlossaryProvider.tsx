import { lookUpWord, type CefrLevel, type GlossaryEntry } from '@loqua/core';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { useProfile } from '../../providers/ProfileProvider';
import { loadGlossary } from './data';
import { WordCard } from './WordCard';

export interface WordRequest {
  readonly form: string;
  readonly targetLang: string;
  /** Level of the text the word comes from; decides which language is shown first. */
  readonly level?: CefrLevel;
  /** The word is what the exercise asks for: its meaning waits until the answer is in. */
  readonly withheld?: boolean;
}

export type WordResult =
  | { readonly status: 'loading' | 'missing' | 'withheld' }
  | { readonly status: 'found'; readonly entries: readonly GlossaryEntry[] };

interface OpenWord {
  readonly request: WordRequest;
  readonly result: WordResult;
}

type OpenWordFn = (request: WordRequest) => void;

const GlossaryContext = createContext<OpenWordFn | null>(null);

export function GlossaryProvider({ children }: { readonly children: ReactNode }) {
  const { profile } = useProfile();
  const nativeLang = profile?.nativeLang ?? '';
  const [open, setOpen] = useState<OpenWord | null>(null);

  const openWord = useCallback<OpenWordFn>(
    (request) => {
      if (request.withheld) {
        setOpen({ request, result: { status: 'withheld' } });
        return;
      }
      setOpen({ request, result: { status: 'loading' } });
      void loadGlossary(request.targetLang, nativeLang)
        .then((glossary) => lookUpWord(glossary, request.form, request.targetLang))
        .catch(() => [])
        .then((entries) =>
          setOpen((current) =>
            current?.request === request
              ? {
                  request,
                  result: entries.length > 0 ? { status: 'found', entries } : { status: 'missing' },
                }
              : current,
          ),
        );
    },
    [nativeLang],
  );
  const close = useCallback(() => setOpen(null), []);
  const card = useMemo(
    () => (open ? <WordCard request={open.request} result={open.result} onClose={close} /> : null),
    [open, close],
  );

  return (
    <GlossaryContext.Provider value={openWord}>
      {children}
      {card}
    </GlossaryContext.Provider>
  );
}

export function useOpenWord(): OpenWordFn {
  const value = useContext(GlossaryContext);
  if (!value) throw new Error('useOpenWord must be used inside GlossaryProvider');
  return value;
}
