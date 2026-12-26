import Ionicons from '@expo/vector-icons/Ionicons';
import type { TheoryLesson } from '@loqua/core';
import { colors, radii, spacing, typography } from '@loqua/ui';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { IconButton } from '../../components/IconButton';
import { speakText } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';
import { TappableText } from '../glossary/TappableText';

export function TheoryLessonView({ lesson }: { readonly lesson: TheoryLesson }) {
  const { t, profile } = useProfile();
  const targetLang = profile?.targetLang ?? '';
  return (
    <>
      <View testID="theory-rule" style={styles.rule}>
        <Text style={styles.ruleText}>{lesson.rule}</Text>
      </View>

      <Block title={t('theory.points')}>
        {lesson.points.map((point) => (
          <View key={point} style={styles.row}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.text}>{point}</Text>
          </View>
        ))}
      </Block>

      <Block title={t('theory.examples')}>
        {lesson.examples.map((example) => (
          <View key={example.text} style={styles.row}>
            <View style={styles.example}>
              <TappableText
                text={example.text}
                targetLang={targetLang}
                level={lesson.level}
                style={styles.exampleText}
              />
              <Text style={styles.muted}>{example.translation}</Text>
            </View>
            <IconButton
              icon="volume-high"
              label={t('item.listen')}
              onPress={() => speakText(example.text, targetLang)}
            />
          </View>
        ))}
      </Block>

      <Block title={t('theory.mistakes')}>
        {lesson.mistakes.map((mistake) => (
          <View key={mistake.wrong} style={styles.mistake}>
            <View style={styles.row}>
              <Ionicons name="close-circle" size={20} color={colors.danger} />
              <Text style={[styles.text, styles.wrong]}>{mistake.wrong}</Text>
            </View>
            <View style={styles.row}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <Text style={[styles.text, styles.right]}>{mistake.right}</Text>
            </View>
            <Text style={styles.muted}>{mistake.why}</Text>
          </View>
        ))}
      </Block>

      {lesson.comparison ? (
        <Block title={t('theory.comparison')}>
          <Text style={styles.body}>{lesson.comparison}</Text>
        </Block>
      ) : null}
    </>
  );
}

function Block({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {children}
    </Card>
  );
}

const body = {
  color: colors.text,
  fontSize: typography.body.fontSize,
  lineHeight: typography.body.lineHeight,
} as const;

const styles = StyleSheet.create({
  rule: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.lg,
    borderStartWidth: 4,
    borderStartColor: colors.primary,
    padding: spacing.lg,
  },
  ruleText: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  title: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  bullet: { ...body, color: colors.primary },
  body,
  text: { ...body, flex: 1 },
  example: { flex: 1, gap: spacing.xxs },
  exampleText: { ...body, fontWeight: '700' },
  mistake: { gap: spacing.xs, paddingVertical: spacing.xs },
  wrong: { color: colors.danger, textDecorationLine: 'line-through' },
  right: { color: colors.success, fontWeight: '700' },
  muted: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
});
