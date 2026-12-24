import { colors } from '@loqua/ui';
import { StyleSheet, View } from 'react-native';

const BOARD = 100;

/** The mark drawn with views, so that it follows the theme. Same numbers as `tools/brand`. */
export function Logo({ size = 72 }: { readonly size?: number }) {
  const unit = size / BOARD;
  const at = (left: number, top: number, width: number, height: number) => ({
    left: left * unit,
    top: top * unit,
    width: width * unit,
    height: height * unit,
  });

  // The stem reaches under both leaves: rounding to whole pixels would leave a gap between them.
  // Decorative: the name of the app is always written or announced next to it.
  return (
    <View
      testID="logo"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      <View
        style={[
          styles.main,
          at(47, 46, 7, 36),
          { borderBottomLeftRadius: 3.5 * unit, borderBottomRightRadius: 3.5 * unit },
        ]}
      />
      <View
        style={[
          styles.main,
          at(17, 43, 31, 24),
          { borderRadius: 12 * unit, borderBottomRightRadius: 0 },
        ]}
      />
      <View
        style={[
          styles.accent,
          at(47, 20, 36, 28),
          { borderRadius: 14 * unit, borderBottomLeftRadius: 0 },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  main: { position: 'absolute', backgroundColor: colors.primary },
  accent: { position: 'absolute', backgroundColor: colors.accent },
});
