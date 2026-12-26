import type { ConversationReport } from '@loqua/core';
import { colors, radii, spacing, typography } from '@loqua/ui';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TappableText } from '../glossary/TappableText';
import { IconButton } from '../../components/IconButton';
import { speakText } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';
import { ReportProblem } from '../feedback/ReportProblem';
import { TheoryLink } from '../theory/TheoryLink';
import { savePhrase } from '../phrases/api';

export interface ConversationReportCardProps {
  readonly report: ConversationReport;
  readonly conversationId: string | null;
}

export function ConversationReportCard({ report, conversationId }: ConversationReportCardProps) {
  const { t, profile } = useProfile();
  const language = profile?.targetLang ?? 'en';
  const [saved, setSaved] = useState<readonly string[]>([]);

  async function save(text: string) {
    try {
      await savePhrase(text, conversationId ?? undefined, 'conversation');
      setSaved((current) => [...current, text]);
    } catch {
      // Saving is optional; the report stays usable if the request fails.
    }
  }

  return (
    <View style={styles.stack}>
      <Text style={styles.title}>{t('talk.report.title')}</Text>

      {report.corrections.length === 0 ? (
        <Text style={styles.body}>{t('talk.report.empty')}</Text>
      ) : (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('talk.report.corrections')}</Text>
          {report.corrections.map((correction, index) => (
            <View key={`${correction.span}-${index}`} style={styles.row}>
              {correction.ruleTitle ? (
                <Text style={styles.meta}>{correction.ruleTitle}</Text>
              ) : null}
              <Text style={styles.mistake}>{correction.span}</Text>
              {correction.corrected ? (
                <Text style={styles.fixed}>{correction.corrected}</Text>
              ) : null}
              <Text style={styles.body}>{correction.explanation}</Text>
              {correction.ruleId ? <TheoryLink topic={correction.ruleId} /> : null}
              <ReportProblem
                targetType="correction"
                targetId={[conversationId, correction.ruleId].filter(Boolean).join(':')}
              />
            </View>
          ))}
        </View>
      )}

      {report.strengths.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('talk.report.strengths')}</Text>
          {report.strengths.map((strength) => (
            <View key={strength.ruleId} style={styles.row}>
              <Text style={styles.meta}>{strength.ruleTitle}</Text>
              <Text style={styles.fixed}>{strength.span}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {report.rephrasings.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('talk.report.natural')}</Text>
          <Text style={styles.meta}>{t('talk.report.naturalHint')}</Text>
          {report.rephrasings.map((entry, index) => {
            const isSaved = saved.includes(entry.natural);
            return (
              <View key={`${entry.natural}-${index}`} style={styles.row}>
                <Text style={styles.meta}>
                  {t('talk.report.youSaid')}: {entry.original}
                </Text>
                <View style={styles.naturalRow}>
                  <TappableText text={entry.natural} targetLang={language} style={styles.natural} />
                  <IconButton
                    icon="volume-high"
                    label={t('practice.phrases.listen', { text: entry.natural })}
                    onPress={() => speakText(entry.natural, language)}
                  />
                  <IconButton
                    icon={isSaved ? 'bookmark' : 'bookmark-outline'}
                    label={t(isSaved ? 'talk.report.saved' : 'talk.report.save')}
                    disabled={isSaved}
                    onPress={() => void save(entry.natural)}
                  />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {report.focusPoints.length > 0 ? (
        <Text style={styles.meta}>
          {t('talk.report.focus')}: {report.focusPoints.join(', ')}
        </Text>
      ) : null}
      <Text style={styles.meta}>
        {t('talk.report.phrases')}: {report.usefulPhrases.join(' / ')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.md,
  },
  section: {
    gap: spacing.sm,
  },
  title: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
  },
  row: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
  },
  naturalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  mistake: {
    color: colors.danger,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
    textDecorationLine: 'line-through',
  },
  fixed: {
    color: colors.success,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
  },
  natural: {
    flex: 1,
    color: colors.success,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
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
  },
});
