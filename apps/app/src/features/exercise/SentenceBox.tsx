import { GAP } from '@loqua/core';
import { colors, radii, spacing, typography } from '@loqua/ui';
import { Fragment } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { LookupText, type WordLookup } from '../../components/LookupText';

const BLANK = '\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0';

/** An option such as "— (no article)": nothing goes in the gap. */
const NOTHING = /^(—|\(|no article)/;

export interface SentenceBoxProps {
  readonly sentence: string;
  /** Put in the gap once the answer is known. */
  readonly filled?: string | null;
  readonly lookup?: WordLookup;
}

/** The sentence to work on, set apart from everything that only talks about it. */
export function SentenceBox({ sentence, filled, lookup }: SentenceBoxProps) {
  const parts = sentence.split(GAP);
  return (
    <View testID="exercise-sentence" style={styles.box}>
      <Text style={styles.sentence}>
        {parts.map((part, index) => (
          <Fragment key={index}>
            {index > 0 ? (
              <Text style={filled ? styles.filled : styles.blank}>
                {filled && NOTHING.test(filled) ? '—' : (filled ?? BLANK)}
              </Text>
            ) : null}
            <LookupText text={part} lookup={lookup} />
          </Fragment>
        ))}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    borderStartWidth: 4,
    borderStartColor: colors.primary,
    padding: spacing.md,
  },
  sentence: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight + 4,
    fontWeight: typography.subtitle.fontWeight,
  },
  blank: { color: colors.primary, textDecorationLine: 'underline' },
  filled: { color: colors.success, textDecorationLine: 'underline' },
});
