import type { CefrLevel, PlacementStart } from '@loqua/core';
import { colors, spacing, typography } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '../../components/ProgressBar';
import { useProfile } from '../../providers/ProfileProvider';

export interface ExerciseHeaderProps {
  readonly eyebrow?: string;
  readonly level: CefrLevel;
  readonly progress: PlacementStart['progress'];
}

/** Where the learner is, kept to one line: the exercise itself comes first. */
export function ExerciseHeader({ eyebrow, level, progress }: ExerciseHeaderProps) {
  const { t } = useProfile();
  const label = t('placement.progress', {
    current: progress.answered + 1,
    target: progress.target,
  });
  return (
    <View style={styles.header}>
      <View style={styles.line}>
        <Text style={styles.caption}>{eyebrow ? `${eyebrow} · ${level}` : level}</Text>
        <Text style={styles.caption}>{label}</Text>
      </View>
      <ProgressBar value={progress.answered} max={progress.target} label={label} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs, marginBottom: spacing.sm },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  caption: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '600',
  },
});
