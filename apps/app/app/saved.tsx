import { Screen } from '../src/components/Screen';
import { SavedPhrasesCard } from '../src/features/phrases/SavedPhrasesCard';
import { leaveTo } from '../src/lib/navigation';
import { useProfile } from '../src/providers/ProfileProvider';

export default function SavedPhrasesScreen() {
  const { t } = useProfile();
  return (
    <Screen
      title={t('practice.phrases.title')}
      close={{ label: t('practice.back'), onPress: () => leaveTo('/practice') }}
    >
      <SavedPhrasesCard />
    </Screen>
  );
}
