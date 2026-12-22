import { splitPassage } from '@loqua/core';
import { colors, radii, spacing, typography } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

/** The task of an exercise: a reading passage gets body text in its own box, the question stands out. */
export function PromptText({ prompt }: { readonly prompt: string }) {
  const { passage, question } = splitPassage(prompt);
  return (
    <>
      {passage ? (
        <View style={styles.passage}>
          <Text style={styles.body}>{passage}</Text>
        </View>
      ) : null}
      <Text style={styles.question}>{question}</Text>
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
