import type { FeedbackKind } from '@loqua/core';
import { colors, spacing, typography, type TranslationKey } from '@loqua/ui';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { Field } from '../../components/Field';
import { useProfile } from '../../providers/ProfileProvider';
import { useReport } from './useReport';

const MAX_COMMENT = 1000;

interface Reason {
  readonly kind: FeedbackKind;
  readonly label: TranslationKey;
}

const REASONS: Record<'exercise' | 'correction', readonly Reason[]> = {
  exercise: [
    { kind: 'wrong', label: 'report.reason.wrongAnswer' },
    { kind: 'too_easy', label: 'report.reason.tooEasy' },
    { kind: 'too_hard', label: 'report.reason.tooHard' },
    { kind: 'report', label: 'report.reason.other' },
  ],
  correction: [
    { kind: 'wrong', label: 'report.reason.wrongCorrection' },
    { kind: 'not_helpful', label: 'report.reason.unclear' },
    { kind: 'report', label: 'report.reason.other' },
  ],
};

export interface ReportProblemProps {
  readonly targetType: keyof typeof REASONS;
  readonly targetId: string;
}

/** Quiet button that opens a short form. Use a `key` per target: the state belongs to one report. */
export function ReportProblem({ targetType, targetId }: ReportProblemProps) {
  const { t } = useProfile();
  const report = useReport(targetType, targetId);
  const [kind, setKind] = useState<FeedbackKind | null>(null);
  const [comment, setComment] = useState('');

  if (report.status === 'sent') {
    return (
      <Text testID="report-sent" accessibilityLiveRegion="polite" style={styles.note}>
        {t('report.sent')}
      </Text>
    );
  }
  if (report.status === 'closed') {
    return (
      <Button
        testID="report-open"
        icon="flag-outline"
        label={t('report.open')}
        variant="ghost"
        onPress={report.open}
      />
    );
  }

  const sending = report.status === 'sending';
  return (
    <View style={styles.form}>
      <Text style={styles.title}>{t('report.title')}</Text>
      <View style={styles.reasons}>
        {REASONS[targetType].map((reason) => (
          <Chip
            key={reason.kind}
            testID={`report-${reason.kind}`}
            label={t(reason.label)}
            selected={kind === reason.kind}
            disabled={sending}
            onPress={() => setKind(reason.kind)}
          />
        ))}
      </View>
      <Field
        label={t('report.comment')}
        value={comment}
        onChangeText={(value) => setComment(value.slice(0, MAX_COMMENT))}
      />
      {report.status === 'failed' ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {t('report.error')}
        </Text>
      ) : null}
      <Button
        testID="report-send"
        label={t('report.send')}
        variant="secondary"
        disabled={kind === null || sending}
        onPress={() => kind && void report.send(kind, comment)}
      />
      <Button
        label={t('common.cancel')}
        variant="ghost"
        disabled={sending}
        onPress={report.cancel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.sm },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  title: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
  },
  note: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    textAlign: 'center',
  },
  error: {
    color: colors.danger,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
});
