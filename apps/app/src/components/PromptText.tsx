import { splitPassage } from '@loqua/core';
import { colors, radii, spacing, typography } from '@loqua/ui';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { TappableText, type TappableTextProps } from '../features/glossary/TappableText';

/** How words are looked up in an exercise; absent where help is not allowed (level check, exam). */
export type WordLookup = Pick<TappableTextProps, 'targetLang' | 'level' | 'withheld'>;

export interface PromptTextProps {
  readonly prompt: string;
  readonly lookup?: WordLookup;
}

export function LookupText({
  text,
  style,
  lookup,
}: {
  readonly text: string;
  readonly style?: StyleProp<TextStyle>;
  readonly lookup?: WordLookup;
}) {
  return lookup ? (
    <TappableText text={text} style={style} {...lookup} />
  ) : (
    <Text style={style}>{text}</Text>
  );
}

/** The task of an exercise: a reading passage gets body text in its own box, the question stands out. */
export function PromptText({ prompt, lookup }: PromptTextProps) {
  const { passage, question } = splitPassage(prompt);
  return (
    <>
      {passage ? (
        <View style={styles.passage}>
          <LookupText text={passage} style={styles.body} lookup={lookup} />
        </View>
      ) : null}
      <LookupText text={question} style={styles.question} lookup={lookup} />
    </>
  );
}

const styles = StyleSheet.create({
  passage: { backgroundColor: colors.surfaceMuted, borderRadius: radii.md, padding: spacing.md },
  body: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  question: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
});
