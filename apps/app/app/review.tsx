import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing, typography } from '@loqua/ui';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../src/components/Card';
import { Screen } from '../src/components/Screen';
import { StateCard } from '../src/components/StateCard';
import { useSessionReview } from '../src/features/history/useSessionReview';
import { leaveTo } from '../src/lib/navigation';
import { useProfile } from '../src/providers/ProfileProvider';

export default function ReviewScreen() {
  const { t } = useProfile();
  const params = useLocalSearchParams<{ id?: string }>();
  const { error, review, reload } = useSessionReview(
    typeof params.id === 'string' ? params.id : null,
  );

  return (
    <Screen
      title={
        review?.answers.length
          ? t('screen.score', {
              correct: review.answers.filter((answer) => answer.correct).length,
              total: review.answers.length,
            })
          : t('history.review.title')
      }
      close={{ label: t('common.back'), onPress: () => leaveTo('/history') }}
    >
      {error ? (
        <StateCard
          variant="error"
          message={t('errors.network')}
          actionLabel={t('common.retry')}
          onAction={reload}
        />
      ) : !review ? (
        <StateCard variant="loading" message={t('history.loading')} />
      ) : review.answers.length === 0 ? (
        <StateCard message={t('history.review.empty')} />
      ) : (
        review.answers.map((answer) => (
          <Card key={answer.id}>
            <View style={styles.header} testID="review-answer">
              <Ionicons
                name={answer.correct ? 'checkmark-circle' : 'close-circle'}
                size={20}
                color={answer.correct ? colors.success : colors.danger}
                accessibilityLabel={t(
                  answer.correct ? 'placement.feedback.correct' : 'placement.feedback.wrong',
                )}
              />
              <Text style={styles.prompt}>{answer.prompt}</Text>
            </View>
            {answer.given === null ? (
              <Text style={styles.muted}>{t('history.review.notKept')}</Text>
            ) : (
              <Text style={answer.correct ? styles.right : styles.wrong}>
                {t('history.review.given', { answer: answer.given })}
              </Text>
            )}
            {!answer.correct && answer.expected ? (
              <Text style={styles.right}>
                {t('session.summary.correctAnswer', { answer: answer.expected })}
              </Text>
            ) : null}
            <Text style={styles.muted}>{answer.explanation}</Text>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', gap: spacing.sm },
  prompt: {
    flex: 1,
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  right: {
    color: colors.success,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
  },
  wrong: {
    color: colors.danger,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
  },
  muted: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
});
