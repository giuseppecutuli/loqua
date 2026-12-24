import { Screen } from '../src/components/Screen';
import { ExamStartCard } from '../src/features/session/ExamStartCard';
import { leaveTo } from '../src/lib/navigation';
import { useProfile } from '../src/providers/ProfileProvider';

export default function ExamScreen() {
  const { t } = useProfile();
  return (
    <Screen
      title={t('exam.title')}
      close={{ label: t('practice.back'), onPress: () => leaveTo('/practice') }}
    >
      <ExamStartCard />
    </Screen>
  );
}
