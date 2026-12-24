import { colors, layout, radii, spacing, typography } from '@loqua/ui';
import { Pressable, Text } from 'react-native';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps {
  readonly label: string;
  readonly variant?: Variant;
  readonly disabled?: boolean;
  readonly onPress?: () => void;
  readonly testID?: string;
}

const BACKGROUND: Record<Variant, string> = {
  primary: colors.primary,
  secondary: colors.surface,
  ghost: 'transparent',
  danger: colors.danger,
};

const TEXT_COLOR: Record<Variant, string> = {
  primary: colors.primaryContrast,
  secondary: colors.text,
  ghost: colors.primary,
  danger: colors.primaryContrast,
};

export function Button({
  label,
  variant = 'primary',
  disabled = false,
  onPress,
  testID,
}: ButtonProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: BACKGROUND[variant],
        borderColor: variant === 'secondary' ? colors.border : BACKGROUND[variant],
        borderWidth: 1,
        borderRadius: radii.pill,
        minHeight: layout.minTouchTarget,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xs,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
      })}
    >
      <Text
        style={{
          color: TEXT_COLOR[variant],
          fontSize: typography.button.fontSize,
          lineHeight: typography.button.lineHeight,
          fontWeight: typography.button.fontWeight,
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
