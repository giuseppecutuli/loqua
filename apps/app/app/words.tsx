import { colors, typography } from '@loqua/ui';
import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { ProgressBar } from '../src/components/ProgressBar';
import { Screen } from '../src/components/Screen';
import { StateCard } from '../src/components/StateCard';
import { MeetWordCard } from '../src/features/words/MeetWordCard';
import { useWordPractice } from '../src/features/words/useWordPractice';
import { WordExerciseCard } from '../src/features/words/WordExerciseCard';
import { leaveTo } from '../src/lib/navigation';
import { stopSpeaking } from '../src/lib/speech';
import { useProfile } from '../src/providers/ProfileProvider';

const leave = () => leaveTo('/');

export default function WordsScreen() {
  const { t, profile } = useProfile();
  const targetLang = profile?.targetLang ?? '';
  const practice = useWordPractice(targetLang, profile?.nativeLang ?? '');
  const { step, exercise, answer } = practice;
  useEffect(() => stopSpeaking, []);

  const left = t('words.left', { count: practice.remaining });
  const title =
    practice.status === 'done'
      ? t('screen.words.done', { count: practice.practised })
      : practice.status === 'practice' && step
        ? t(step.kind === 'meet' ? 'screen.words.meet' : 'screen.words.practice')
        : t('words.title');
  return (
    <Screen
      title={title}
      revealEnd={answer !== null}
      close={{ label: t('words.close'), onPress: leave }}
    >
      {practice.status === 'loading' ? (
        <StateCard variant="loading" message={t('words.loading')} />
      ) : null}
      {practice.status === 'error' ? (
        <StateCard
          variant="error"
          message={t('words.error')}
          actionLabel={t('common.retry')}
          onAction={practice.reload}
        />
      ) : null}
      {practice.status === 'empty' ? (
        <StateCard
          message={t('words.card.done')}
          actionLabel={t('words.done.back')}
          onAction={leave}
        />
      ) : null}
      {practice.status === 'done' ? (
        <Card testID="words-done">
          <Text style={styles.title}>{t('words.done.title')}</Text>
          <Text style={styles.body}>{t('words.done.body', { count: practice.practised })}</Text>
          <Button label={t('words.done.back')} onPress={leave} />
        </Card>
      ) : null}

      {step ? (
        <ProgressBar
          value={practice.completed}
          max={practice.completed + practice.remaining}
          label={left}
        />
      ) : null}
      {practice.status === 'practice' && step?.kind === 'meet' ? (
        <MeetWordCard
          key={step.planned.word}
          word={step.planned.word}
          senses={practice.senses}
          targetLang={targetLang}
          busy={practice.busy}
          onMeet={(known) => void practice.meet(known)}
        />
      ) : null}
      {practice.status === 'practice' && exercise ? (
        <WordExerciseCard
          key={practice.completed}
          exercise={exercise}
          targetLang={targetLang}
          answer={answer}
          busy={practice.busy}
          onSubmit={(given, hintUsed) => void practice.submit(given, hintUsed)}
          onNext={practice.next}
        />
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
