import type { GlossarySense } from '@loqua/core';
import { colors, spacing, typography } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

export interface SenseViewProps {
  readonly sense: GlossarySense;
  readonly translationFirst?: boolean;
  readonly showTranslation?: boolean;
}

/** One meaning of a word: translation, simple definition and an example. */
export function SenseView({
  sense,
  translationFirst = true,
  showTranslation = true,
}: SenseViewProps) {
  const translation = showTranslation ? (
    <Text style={styles.translation}>{sense.translation}</Text>
  ) : null;
  return (
    <View style={styles.sense}>
      {translationFirst ? translation : null}
      <Text style={styles.body}>{sense.definition}</Text>
      {translationFirst ? null : translation}
      <Text style={styles.example}>{sense.example}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sense: { gap: spacing.xs },
  translation: {
    color: colors.primary,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  body: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  example: {
    color: colors.textMuted,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontStyle: 'italic',
  },
});
