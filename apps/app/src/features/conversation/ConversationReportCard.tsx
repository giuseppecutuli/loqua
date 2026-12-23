import Ionicons from '@expo/vector-icons/Ionicons';
import type { ConversationReport } from '@loqua/core';
import { colors, layout, radii, spacing, typography } from '@loqua/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TappableText } from '../glossary/TappableText';
import { speakText } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';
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
              <Text style={styles.mistake}>{correction.span}</Text>
              <Text style={styles.body}>{correction.explanation}</Text>
            </View>
          ))}
        </View>
      )}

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
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('practice.phrases.listen', { text: entry.natural })}
                    onPress={() => speakText(entry.natural, language)}
                    style={styles.icon}
                  >
                    <Ionicons name="volume-high" size={22} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t(isSaved ? 'talk.report.saved' : 'talk.report.save')}
                    accessibilityState={{ disabled: isSaved }}
                    disabled={isSaved}
                    onPress={() => void save(entry.natural)}
                    style={styles.icon}
                  >
                    <Ionicons
                      name={isSaved ? 'bookmark' : 'bookmark-outline'}
                      size={22}
                      color={isSaved ? colors.success : colors.primary}
                    />
                  </Pressable>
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
  icon: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
