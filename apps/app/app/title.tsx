import { useLocalSearchParams } from 'expo-router';

import { Screen } from '../src/components/Screen';
import { StateCard } from '../src/components/StateCard';
import { ReflectionCard } from '../src/features/media/ReflectionCard';
import { TitleGuideCard } from '../src/features/media/TitleGuideCard';
import { TitleSummaryCard } from '../src/features/media/TitleSummaryCard';
import { mediaFacts } from '../src/features/media/presentation';
import { isInProgress } from '../src/features/media/types';
import { useTitle } from '../src/features/media/useTitle';
import { leaveTo } from '../src/lib/navigation';
import { useProfile } from '../src/providers/ProfileProvider';

const leave = () => leaveTo('/library');

/** One film, series or book. It moves in one direction: choose it, use its guide, tell it back. */
export default function TitleScreen() {
  const { t } = useProfile();
  const { id } = useLocalSearchParams<{ id: string }>();
  const title = useTitle(id);
  const { detail } = title;
  const started = detail?.progress ? isInProgress(detail.progress) : false;
  const finished = detail?.progress?.status === 'finished';

  return (
    <Screen
      title={detail?.media.title ?? t('practice.media.section')}
      subtitle={detail ? mediaFacts(detail.media, t) : undefined}
      close={{ label: t('practice.media.back'), onPress: leave }}
    >
      {title.status === 'loading' ? (
        <StateCard variant="loading" message={t('common.loading')} />
      ) : null}
      {title.status === 'error' ? (
        <StateCard
          variant="error"
          message={t('practice.media.titleError')}
          actionLabel={t('common.retry')}
          onAction={title.reload}
        />
      ) : null}

      {detail && title.status === 'ready' ? (
        <>
          <TitleSummaryCard
            detail={detail}
            state={started ? 'started' : finished ? 'finished' : 'new'}
            busy={title.busy}
            failed={title.failed === 'action'}
            onStart={() => void title.start()}
            onFinish={() => void title.finish()}
            onStop={() => void title.stop()}
            onReject={(difficulty) =>
              void title.reject(difficulty).then((done) => {
                if (done) leave();
              })
            }
          />
          {started && detail.guide ? <TitleGuideCard guide={detail.guide} /> : null}
          {started || finished ? (
            <ReflectionCard
              task={detail.guide?.reflectionTask ?? ''}
              startOpen={finished}
              busy={title.busy}
              failed={title.failed === 'reflection'}
              result={title.reflection}
              onSubmit={title.reflect}
            />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
