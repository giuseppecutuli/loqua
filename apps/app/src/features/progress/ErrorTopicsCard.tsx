import { lessonForTopic, type ErrorStage, type ErrorTopic } from '@loqua/core';
import { colors, spacing, typography, type TranslationKey } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { useProfile } from '../../providers/ProfileProvider';
import { openErrorPractice } from '../session/navigation';
import { TheoryLink } from '../theory/TheoryLink';
import { useTheory } from '../theory/useTheory';

const STAGE_LABELS: Record<ErrorStage, TranslationKey> = {
  open: 'progress.error.open',
  practising: 'progress.error.practising',
  overcome: 'progress.error.overcome',
};

export interface ErrorTopicsCardProps {
  readonly topics: readonly ErrorTopic[];
}

export function ErrorTopicsCard({ topics }: ErrorTopicsCardProps) {
  const { t } = useProfile();
  const lessons = useTheory() ?? [];

  return (
    <Card>
      <Text style={styles.title}>{t('progress.errorHeatmap')}</Text>
      {topics.length === 0 ? (
        <Text style={styles.empty}>{t('progress.errorHeatmap.empty')}</Text>
      ) : (
        topics.map((entry) => (
          <View key={entry.topic} style={styles.row}>
            <View style={styles.header}>
              <Text style={styles.label}>
                {lessonForTopic(lessons, entry.topic)?.title ??
                  entry.title ??
                  t('progress.error.unknownType')}
              </Text>
              <Text style={styles.count}>{t('progress.error.count', { count: entry.count })}</Text>
            </View>
            <Text style={styles.meta}>
              {t(STAGE_LABELS[entry.stage], { done: entry.correctDays, needed: entry.neededDays })}
              {' · '}
              {t('progress.error.lastSeen', {
                date: t.formatDate(new Date(entry.lastErrorAt), { day: 'numeric', month: 'short' }),
              })}
            </Text>
            {entry.stage === 'overcome' ? null : <TheoryLink topic={entry.topic} />}
          </View>
        ))
      )}
      {topics.some((entry) => entry.stage !== 'overcome') ? (
        <Button
          label={t('errorPractice.start')}
          variant="secondary"
          onPress={openErrorPractice}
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
  row: {
    gap: spacing.xxs,
    paddingVertical: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  label: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
    flexShrink: 1,
  },
  count: {
    color: colors.primary,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '700',
  },
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
  empty: {
    color: colors.textMuted,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
});
