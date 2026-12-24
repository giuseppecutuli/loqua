import { createTranslator } from '@loqua/ui';
import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';

import { trackEvent } from '../features/events/api';
import { Screen } from './Screen';
import { StateCard } from './StateCard';

/** Shown in place of a blank page when a screen fails; the providers may be gone, so no context. */
export function CrashScreen({ error, retry }: ErrorBoundaryProps) {
  const t = createTranslator(Intl.DateTimeFormat().resolvedOptions().locale.slice(0, 2));
  useEffect(() => {
    // Only the kind of error: its message could quote what the learner wrote.
    void trackEvent('error_shown', { code: error.name, surface: 'crash' });
  }, [error]);
  return (
    <Screen title={t('common.appName')}>
      <StateCard
        variant="error"
        message={t('errors.crash')}
        actionLabel={t('common.retry')}
        onAction={() => void retry()}
      />
    </Screen>
  );
}
