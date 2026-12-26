import Ionicons from '@expo/vector-icons/Ionicons';
import type { ExerciseTaskKind } from '@loqua/core';
import { colors, spacing, typography, type TranslationKey } from '@loqua/ui';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useProfile } from '../../providers/ProfileProvider';

type IconName = ComponentProps<typeof Ionicons>['name'];

const ICONS: Readonly<Record<ExerciseTaskKind, IconName>> = {
  choose_word: 'ellipsis-horizontal-circle-outline',
  type_word: 'create-outline',
  find_mistake: 'search-outline',
  choose_correct: 'checkmark-done-outline',
  choose_answer: 'help-circle-outline',
  rewrite: 'repeat-outline',
  order_words: 'swap-horizontal-outline',
  dictation: 'headset-outline',
  listen: 'headset-outline',
  read: 'book-outline',
  speak: 'mic-outline',
  write: 'create-outline',
};

/** The first thing to read in an exercise: what to do, in the learner's own language. */
export function TaskInstruction({ kind }: { readonly kind: ExerciseTaskKind }) {
  const { t } = useProfile();
  return <Instruction icon={ICONS[kind]} label={t(`exercise.task.${kind}` as TranslationKey)} />;
}

export function Instruction({ icon, label }: { readonly icon: IconName; readonly label: string }) {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text testID="exercise-instruction" accessibilityRole="header" style={styles.label}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: {
    flex: 1,
    color: colors.primary,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '700',
  },
});
