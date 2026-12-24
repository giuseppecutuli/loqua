import { colors, layout, radii, spacing, typography } from '@loqua/ui';
import { Text, View } from '@tamagui/core';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

export interface FieldProps extends Omit<TextInputProps, 'style'> {
  readonly label: string;
}

export function Field({ label, ...rest }: FieldProps) {
  return (
    <View gap={spacing.xs}>
      <Text
        color={colors.textMuted}
        fontSize={typography.caption.fontSize}
        lineHeight={`${typography.caption.lineHeight}px`}
        fontWeight="600"
      >
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        style={styles.input}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: layout.minTouchTarget,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: typography.body.fontSize,
  },
});
