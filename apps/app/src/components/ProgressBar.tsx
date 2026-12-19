import { colors, radii } from '@loqua/ui';
import { View } from 'react-native';

export interface ProgressBarProps {
  readonly value: number;
  readonly max: number;
  readonly label: string;
  readonly color?: string;
  readonly trackColor?: string;
}

export function ProgressBar({
  value,
  max,
  label,
  color = colors.primary,
  trackColor = colors.surfaceMuted,
}: ProgressBarProps) {
  const ratio = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  return (
    <View
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      style={{
        height: 8,
        borderRadius: radii.pill,
        backgroundColor: trackColor,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${Math.round(ratio * 100)}%`,
          height: '100%',
          borderRadius: radii.pill,
          backgroundColor: color,
        }}
      />
    </View>
  );
}
