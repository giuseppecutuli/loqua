import type { PlacementItem } from '@loqua/core';
import { useEffect, useState } from 'react';

import { useProfile } from '../../providers/ProfileProvider';
import { loadItemTranslation } from './data';

export function useItemTranslation(item: PlacementItem): string | null {
  const { profile } = useProfile();
  const nativeLang = profile?.nativeLang;
  const [found, setFound] = useState<{ readonly id: string; readonly text: string } | null>(null);

  useEffect(() => {
    if (!nativeLang) return;
    let current = true;
    void loadItemTranslation(item.id, item.targetLang, nativeLang)
      .catch(() => null)
      .then((text) => {
        if (current) setFound(text ? { id: item.id, text } : null);
      });
    return () => {
      current = false;
    };
  }, [item.id, item.targetLang, nativeLang]);

  return found?.id === item.id ? found.text : null;
}
