import { colors, spacing, typography } from '@loqua/ui';
import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ProgressBar } from '../../components/ProgressBar';
import { useProfile } from '../../providers/ProfileProvider';
import { useWordPlan } from './useWordPlan';

/** Today's words on the home screen; absent while the plan is unknown or there is no word list. */
export function WordsCard() {
  const { t } = useProfile();
  const plan = useWordPlan();
  if (!plan || plan.total === 0) return null;

  const fresh = plan.words.filter((entry) => entry.stage === 'new').length;
  const due = plan.words.length - fresh;
  const parts = [
    ...(due > 0 ? [t('words.card.due', { count: due })] : []),
    ...(fresh > 0 ? [t('words.card.new', { count: fresh })] : []),
  ];
  const progress = t('words.card.progress', { learned: plan.learned, total: plan.total });
  return (
    <Card testID="words-card">
      <Text style={styles.title}>{t('words.title')}</Text>
      <Text style={styles.body}>{parts.length > 0 ? parts.join(' · ') : t('words.card.done')}</Text>
      <ProgressBar value={plan.learned} max={plan.total} label={progress} />
      <Text style={styles.meta}>{progress}</Text>
      {parts.length > 0 ? (
        <Button
          testID="words-start"
          label={t('words.card.start')}
          onPress={() => router.push('/words')}
        />
      ) : null}
    </Card>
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
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    marginTop: -spacing.xs,
  },
});
