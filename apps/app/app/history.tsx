import type { SessionHistoryEntry } from '@loqua/core';
import type { TranslationKey } from '@loqua/ui';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';

import { Button } from '../src/components/Button';
import { NavRow } from '../src/components/NavRow';
import { Screen } from '../src/components/Screen';
import { StateCard } from '../src/components/StateCard';
import { useSessionHistory } from '../src/features/history/useSessionHistory';
import { leaveTo } from '../src/lib/navigation';
import { useProfile } from '../src/providers/ProfileProvider';

const KINDS: Record<
  SessionHistoryEntry['kind'],
  { readonly icon: ComponentProps<typeof NavRow>['icon']; readonly label: TranslationKey }
> = {
  lesson: { icon: 'book-outline', label: 'session.title' },
  review: { icon: 'book-outline', label: 'session.title' },
  immersive: { icon: 'book-outline', label: 'session.title' },
  micro: { icon: 'refresh-outline', label: 'errorPractice.title' },
  assessment: { icon: 'school-outline', label: 'exam.title' },
  conversation: { icon: 'chatbubbles-outline', label: 'history.conversation' },
};

export default function HistoryScreen() {
  const { t } = useProfile();
  const { loading, error, sessions, hasMore, loadMore } = useSessionHistory();

  function describe(entry: SessionHistoryEntry): string {
    const date = t.formatDate(new Date(entry.startedAt), {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    const outcome =
      entry.kind === 'conversation'
        ? entry.confidence
          ? t('history.confidence', { value: entry.confidence })
          : null
        : t('session.summary.score', { correct: entry.correct, total: entry.answered });
    return [date, outcome, entry.completed ? null : t('history.unfinished')]
      .filter(Boolean)
      .join(' · ');
  }

  return (
    <Screen
      title={t('screen.history')}
      subtitle={t('history.subtitle')}
      close={{ label: t('common.back'), onPress: () => leaveTo('/progress') }}
    >
      {sessions.map((entry) => (
        <NavRow
          key={entry.id}
          testID={`history-${entry.kind}`}
          icon={KINDS[entry.kind].icon}
          title={entry.title ?? t(KINDS[entry.kind].label)}
          description={describe(entry)}
          onPress={() =>
            router.push({
              pathname: entry.kind === 'conversation' ? '/conversation' : '/review',
              params: { id: entry.id },
            })
          }
        />
      ))}
      {error ? (
        <StateCard
          variant="error"
          message={t('errors.network')}
          actionLabel={t('common.retry')}
          onAction={loadMore}
        />
      ) : loading ? (
        <StateCard variant="loading" message={t('history.loading')} />
      ) : sessions.length === 0 ? (
        <StateCard message={t('history.empty')} />
      ) : hasMore ? (
        <Button label={t('history.more')} variant="secondary" onPress={loadMore} />
      ) : null}
    </Screen>
  );
}
