import { colors, typography } from '@loqua/ui';
import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { ProgressBar } from '../src/components/ProgressBar';
import { Screen } from '../src/components/Screen';
import { StateCard } from '../src/components/StateCard';
import { PhraseExerciseCard } from '../src/features/phrases/PhraseExerciseCard';
import { usePhrasePractice } from '../src/features/phrases/usePhrasePractice';
import { leaveTo } from '../src/lib/navigation';
import { stopSpeaking } from '../src/lib/speech';
import { useProfile } from '../src/providers/ProfileProvider';

const leave = () => leaveTo('/practice');

export default function PhrasesScreen() {
  const { t } = useProfile();
  const practice = usePhrasePractice();
  const { exercise, review } = practice;
  useEffect(() => stopSpeaking, []);

  return (
    <Screen
      title={t(
        exercise ? 'screen.phrases' : practice.status === 'done' ? 'screen.done' : 'phrases.title',
      )}
      revealEnd={review !== null}
      close={{ label: t('phrases.close'), onPress: leave }}
    >
      {practice.status === 'loading' ? (
        <StateCard variant="loading" message={t('practice.phrases.loading')} />
      ) : null}
      {practice.status === 'error' ? (
        <StateCard
          variant="error"
          message={t('errors.network')}
          actionLabel={t('common.retry')}
          onAction={practice.reload}
        />
      ) : null}
      {practice.status === 'empty' ? (
        <StateCard message={t('phrases.empty')} actionLabel={t('phrases.back')} onAction={leave} />
      ) : null}
      {practice.status === 'done' ? (
        <Card testID="phrases-done">
          <Text style={styles.title}>{t('words.done.title')}</Text>
          <Text style={styles.body}>
            {t('phrases.done', { correct: practice.correct, total: practice.total })}
          </Text>
          <Button label={t('phrases.back')} onPress={leave} />
        </Card>
      ) : null}
      {exercise ? (
        <>
          <ProgressBar
            value={practice.completed}
            max={practice.total}
            label={t('phrases.progress', {
              current: practice.completed + 1,
              total: practice.total,
            })}
          />
          <PhraseExerciseCard
            key={exercise.id}
            exercise={exercise}
            review={review}
            busy={practice.busy}
            onSubmit={(given) => void practice.submit(given)}
            onNext={practice.next}
          />
        </>
      ) : null}
      {practice.saveError ? <Text style={styles.error}>{t('words.saveError')}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  body: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  error: { color: colors.danger, fontSize: typography.body.fontSize },
});
