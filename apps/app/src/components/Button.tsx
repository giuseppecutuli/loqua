import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, layout, radii, spacing, typography } from '@loqua/ui';
import type { ComponentProps } from 'react';
import { Pressable, Text } from 'react-native';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps {
  readonly label: string;
  /** `ghost` is for the least important action: still shaped like a button, never bare text. */
  readonly variant?: Variant;
  readonly icon?: ComponentProps<typeof Ionicons>['name'];
  readonly disabled?: boolean;
  readonly onPress?: () => void;
  readonly testID?: string;
}

const BACKGROUND: Record<Variant, string> = {
  primary: colors.primary,
  secondary: colors.surface,
  ghost: colors.surfaceMuted,
  danger: colors.danger,
};

const TEXT_COLOR: Record<Variant, string> = {
  primary: colors.primaryContrast,
  secondary: colors.primary,
  ghost: colors.text,
  danger: colors.primaryContrast,
};

const BORDER: Record<Variant, string> = {
  primary: colors.primary,
  secondary: colors.primary,
  ghost: colors.border,
  danger: colors.danger,
};

export function Button({
  label,
  variant = 'primary',
  icon,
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
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        backgroundColor: BACKGROUND[variant],
        borderColor: BORDER[variant],
        borderWidth: 1,
        borderRadius: radii.pill,
        minHeight: layout.minTouchTarget,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xs,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
      })}
    >
      {icon ? <Ionicons name={icon} size={18} color={TEXT_COLOR[variant]} /> : null}
      <Text
        style={{
          flexShrink: 1,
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
