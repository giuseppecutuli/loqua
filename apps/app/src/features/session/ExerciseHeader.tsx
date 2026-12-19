import type { PlacementStart } from '@loqua/core';
import { colors, spacing, typography } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '../../components/ProgressBar';
import { useProfile } from '../../providers/ProfileProvider';

export interface ExerciseHeaderProps {
  readonly eyebrow: string;
  readonly progress: PlacementStart['progress'];
}

export function ExerciseHeader({ eyebrow, progress }: ExerciseHeaderProps) {
  const { t } = useProfile();
  const label = t('placement.progress', {
    current: progress.answered + 1,
    target: progress.target,
  });
  return (
    <>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.progress}>{label}</Text>
      <View style={styles.bar}>
        <ProgressBar value={progress.answered} max={progress.target} label={label} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  bar: { marginBottom: spacing.md },
  eyebrow: {
    color: colors.primary,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  progress: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '600',
  },
});
