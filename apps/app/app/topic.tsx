import { useLocalSearchParams } from 'expo-router';

import { Button } from '../src/components/Button';
import { Screen } from '../src/components/Screen';
import { StateCard } from '../src/components/StateCard';
import { openTopicPractice } from '../src/features/session/navigation';
import { TheoryLessonView } from '../src/features/theory/TheoryLessonView';
import { useTheory } from '../src/features/theory/useTheory';
import { leaveTo } from '../src/lib/navigation';
import { useProfile } from '../src/providers/ProfileProvider';

export default function TopicScreen() {
  const { t } = useProfile();
  const { id, readOnly } = useLocalSearchParams<{ id?: string; readOnly?: string }>();
  const lessons = useTheory();
  const lesson = lessons?.find((entry) => entry.id === id);
  const back = { label: t('common.back'), onPress: () => leaveTo('/theory') };

  return (
    <Screen
      title={lesson?.title ?? t('theory.title')}
      subtitle={lesson ? t('theory.level', { level: lesson.level }) : undefined}
      close={back}
    >
      {lesson ? (
        <>
          <TheoryLessonView lesson={lesson} />
          {readOnly ? (
            <Button label={t('theory.backToExercise')} onPress={back.onPress} />
          ) : (
            <Button
              testID="theory-practise"
              label={t('theory.practise')}
              onPress={() => openTopicPractice(lesson.topics)}
            />
          )}
        </>
      ) : (
        <StateCard
          variant={lessons ? undefined : 'loading'}
          message={t(lessons ? 'theory.missing' : 'common.loading')}
        />
      )}
    </Screen>
  );
}
