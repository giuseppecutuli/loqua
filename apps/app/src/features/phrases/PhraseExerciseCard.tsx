import type { PhraseExercise, PhraseReview } from '@loqua/core';
import { colors, spacing, typography } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { TypedAnswer } from '../../components/TypedAnswer';
import { speakText } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';

export interface PhraseExerciseCardProps {
  readonly exercise: PhraseExercise;
  readonly review: PhraseReview | null;
  readonly busy: boolean;
  onSubmit(given: string): void;
  onNext(): void;
}

/** The learner's own phrase with a word missing: they hear it, then write the word. */
export function PhraseExerciseCard(props: PhraseExerciseCardProps) {
  const { exercise, review, busy, onSubmit, onNext } = props;
  const { t, profile } = useProfile();
  const listen = () => speakText(exercise.text, profile?.targetLang ?? '');
  return (
    <Card testID="phrase-exercise">
      <Text style={styles.question}>{t('phrases.question')}</Text>
      <Text style={styles.sentence}>{review ? exercise.text : exercise.sentence}</Text>
      <Button label={t('item.listen')} variant="secondary" onPress={listen} />
      <TypedAnswer
        testID="phrase-input"
        disabled={busy || review !== null}
        onSubmit={onSubmit}
      />
      {review ? (
        <View style={styles.feedback}>
          <Text style={review.correct ? styles.correct : styles.wrong}>
            {review.correct
              ? t('placement.feedback.correct')
              : t('phrases.wrong', { word: review.answer })}
          </Text>
          <Button testID="phrase-next" label={t('placement.next')} onPress={onNext} />
        </View>
      ) : (
        <Button
          label={t('words.unknown')}
          variant="ghost"
          disabled={busy}
          onPress={() => onSubmit('')}
        />
      )}
    </Card>
  );
}

const body = {
  fontSize: typography.body.fontSize,
  lineHeight: typography.body.lineHeight,
} as const;

const styles = StyleSheet.create({
  question: { ...body, color: colors.textMuted },
  sentence: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  feedback: { gap: spacing.sm },
  correct: { ...body, color: colors.success, fontWeight: '700' },
  wrong: { ...body, color: colors.danger, fontWeight: '700' },
});
