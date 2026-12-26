import type { TheoryLesson } from '@loqua/core';
import { useEffect, useState } from 'react';

import { useProfile } from '../../providers/ProfileProvider';
import { loadTheory } from '../glossary/data';

const NONE: readonly TheoryLesson[] = [];

/** The lessons for the learner's pair of languages; null while they load. */
export function useTheory(): readonly TheoryLesson[] | null {
  const { profile } = useProfile();
  const targetLang = profile?.targetLang;
  const nativeLang = profile?.nativeLang;
  const [lessons, setLessons] = useState<readonly TheoryLesson[] | null>(null);

  useEffect(() => {
    if (!targetLang || !nativeLang) return;
    let current = true;
    void loadTheory(targetLang, nativeLang)
      .catch(() => NONE)
      .then((found) => {
        if (current) setLessons(found);
      });
    return () => {
      current = false;
    };
  }, [nativeLang, targetLang]);

  return lessons;
}
