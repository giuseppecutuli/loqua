import { colors, radii, spacing, typography } from '@loqua/ui';
import { Pressable, Text } from 'react-native';

export interface ChipProps {
  readonly label: string;
  readonly selected?: boolean;
  readonly onPress?: () => void;
  readonly disabled?: boolean;
  /** On a card filled with the primary colour the two states swap, or the choice would vanish. */
  readonly onPrimary?: boolean;
  readonly testID?: string;
}

export function Chip({
  label,
  selected = false,
  onPress,
  disabled = false,
  onPrimary = false,
  testID,
}: ChipProps) {
  const filled = onPrimary ? colors.primaryContrast : colors.primary;
  const onFilled = onPrimary ? colors.primary : colors.primaryContrast;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      aria-pressed={selected}
      disabled={disabled}
      onPress={onPress}
      hitSlop={spacing.xs}
      style={({ pressed }) => ({
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 36,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: selected || onPrimary ? filled : colors.border,
        backgroundColor: selected ? filled : onPrimary ? colors.primary : colors.surface,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
      })}
    >
      <Text
        style={{
          color: selected ? onFilled : onPrimary ? colors.primaryContrast : colors.text,
          fontSize: typography.caption.fontSize,
          lineHeight: typography.caption.lineHeight,
          fontWeight: '600',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
