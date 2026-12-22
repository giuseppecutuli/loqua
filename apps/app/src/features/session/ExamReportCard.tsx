import type { ExamReport } from '@loqua/core';
import { colors, spacing, typography } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { ProgressBar } from '../../components/ProgressBar';
import { SKILL_LABELS } from '../../lib/labels';
import { useProfile } from '../../providers/ProfileProvider';

export function ExamReportCard({ report }: { readonly report: ExamReport }) {
  const { t } = useProfile();
  return (
    <Card>
      <Text testID="exam-verdict" style={styles.title}>
        {t(report.passed ? 'exam.passed' : 'exam.failed')}
      </Text>
      <Text style={styles.muted}>{t('exam.note')}</Text>
      {report.skills.map((entry) => (
        <View key={entry.skill} style={styles.skill}>
          <View style={styles.row}>
            <Text style={styles.body}>{t(SKILL_LABELS[entry.skill])}</Text>
            <Text style={styles.muted}>
              {entry.correct}/{entry.total}
            </Text>
          </View>
          <ProgressBar
            value={entry.correct}
            max={entry.total}
            label={t(SKILL_LABELS[entry.skill])}
          />
        </View>
      ))}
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
  muted: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
  skill: { gap: spacing.xs, marginTop: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
});
