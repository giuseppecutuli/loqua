import { hintSteps, type AnswerHints } from '@loqua/core';
import { colors, spacing, typography } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { useProfile } from '../../providers/ProfileProvider';

export interface HintLadderProps {
  readonly hints: AnswerHints | undefined;
  readonly shown: number;
  readonly disabled: boolean;
  onReveal(): void;
}

/** One more step of help at each tap: clue, first words, then the possible answers. */
export function HintLadder({ hints, shown, disabled, onReveal }: HintLadderProps) {
  const { t } = useProfile();
  const steps = hintSteps(hints);
  if (!hints || steps.length === 0) return null;

  function label(step: (typeof steps)[number]): string {
    if (!hints) return '';
    switch (step) {
      case 'opening':
        return hints.words && hints.words > 1
          ? t('session.hint.openingWords', { text: hints.opening ?? '', count: hints.words })
          : t('session.hint.opening', { text: hints.opening ?? '' });
      case 'choices':
        return t('session.hint.choices', { text: hints.choices.join(' · ') });
      default:
        return hints.clue ?? '';
    }
  }

  return (
    <View style={styles.box}>
      {steps.slice(0, shown).map((step) => (
        <Text key={step} style={styles.hint} accessibilityLiveRegion="polite">
          {label(step)}
        </Text>
      ))}
      {shown < steps.length ? (
        <Button
          testID="session-hint"
          label={t(shown === 0 ? 'session.hint.first' : 'session.hint.more')}
          variant="ghost"
          onPress={onReveal}
          disabled={disabled}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.sm },
  hint: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    borderStartWidth: 3,
    borderStartColor: colors.primary,
    paddingStart: spacing.sm,
  },
});
