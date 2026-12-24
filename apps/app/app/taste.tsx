import { Screen } from '../src/components/Screen';
import { StateCard } from '../src/components/StateCard';
import { TasteForm } from '../src/features/media/TasteForm';
import { useTaste } from '../src/features/media/useTaste';
import { leaveTo } from '../src/lib/navigation';
import { useProfile } from '../src/providers/ProfileProvider';

const leave = () => leaveTo('/library');

export default function TasteScreen() {
  const { t } = useProfile();
  const taste = useTaste();
  return (
    <Screen
      title={t('practice.media.taste.title')}
      subtitle={t('practice.media.taste.about')}
      close={{ label: t('practice.media.back'), onPress: leave }}
    >
      {taste.status === 'loading' ? (
        <StateCard variant="loading" message={t('common.loading')} />
      ) : null}
      {taste.status === 'error' ? (
        <StateCard
          variant="error"
          message={t('errors.network')}
          actionLabel={t('common.retry')}
          onAction={taste.reload}
        />
      ) : null}
      {taste.status === 'ready' ? (
        <TasteForm
          initial={taste.taste}
          busy={taste.busy}
          onSave={async (next) => {
            await taste.save(next);
            leave();
          }}
          onReset={async () => {
            await taste.reset();
            leave();
          }}
        />
      ) : null}
    </Screen>
  );
}
