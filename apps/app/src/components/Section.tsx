import { colors, spacing, typography } from '@loqua/ui';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

export interface SectionProps {
  readonly title: string;
  readonly hint?: string;
  readonly children: ReactNode;
}

/** A titled group of rows or cards that belong together. */
export function Section({ title, hint, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <View>
        <Text role="heading" style={styles.title}>
          {title}
        </Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  title: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  hint: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
});
