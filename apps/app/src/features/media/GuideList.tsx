import { colors, spacing, typography } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

export interface GuideListProps {
  readonly title: string;
  readonly items: readonly string[];
}

export function GuideList({ title, items }: GuideListProps) {
  if (items.length === 0) return null;
  return (
    <View style={styles.list}>
      <Text style={styles.title}>{title}</Text>
      {items.map((item) => (
        <Text key={item} style={styles.item}>
          · {item}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.xs },
  title: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '700',
  },
  item: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
});
