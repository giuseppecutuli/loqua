import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, layout, radii } from '@loqua/ui';
import type { ComponentProps } from 'react';
import { Pressable } from 'react-native';

export interface IconButtonProps {
  readonly icon: ComponentProps<typeof Ionicons>['name'];
  /** Read aloud by screen readers: the icon alone says nothing to them. */
  readonly label: string;
  readonly variant?: 'primary' | 'quiet';
  readonly disabled?: boolean;
  onPress(): void;
}

/** Round button for small, familiar actions such as listen, save and close. */
export function IconButton({
  icon,
  label,
  variant = 'quiet',
  disabled = false,
  onPress,
}: IconButtonProps) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: layout.minTouchTarget,
        height: layout.minTouchTarget,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: primary ? colors.primary : colors.border,
        backgroundColor: primary ? colors.primary : colors.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
      })}
    >
      <Ionicons name={icon} size={22} color={primary ? colors.primaryContrast : colors.primary} />
    </Pressable>
  );
}
