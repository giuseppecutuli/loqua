import { hintSteps, type AnswerHints } from '@loqua/core';
import { colors, spacing, typography } from '@loqua/ui';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { LookupText, type WordLookup } from '../../components/PromptText';
import { useProfile } from '../../providers/ProfileProvider';

export interface HintLadderProps {
  readonly hints: AnswerHints | undefined;
  /** The whole task in the learner's language: the last step, once the other help is used up. */
  readonly translation: string | null;
  readonly lookup?: WordLookup;
  readonly shown: number;
  readonly disabled: boolean;
  onReveal(): void;
}

type Step = ReturnType<typeof hintSteps>[number] | 'translation';

/** One more step of help at each tap: clue, first words, possible answers, then the translation. */
export function HintLadder({
  hints,
  translation,
  lookup,
  shown,
  disabled,
  onReveal,
}: HintLadderProps) {
  const { t } = useProfile();
  const steps: readonly Step[] = [
    ...hintSteps(hints),
    ...(translation ? (['translation'] as const) : []),
  ];
  if (steps.length === 0) return null;
  const next = steps[shown];

  function label(step: Step): string {
    if (step === 'translation') return translation ?? '';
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
        <View key={step} style={styles.hint} accessibilityLiveRegion="polite">
          <LookupText
            text={label(step)}
            style={styles.hintText}
            lookup={step === 'clue' ? lookup : undefined}
          />
        </View>
      ))}
      {next ? (
        <Button
          testID="session-hint"
          label={t(
            next === 'translation'
              ? 'session.hint.translate'
              : shown === 0
                ? 'session.hint.first'
                : 'session.hint.more',
          )}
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
  hintText: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  hint: {
    borderStartWidth: 3,
    borderStartColor: colors.primary,
    paddingStart: spacing.sm,
  },
});
