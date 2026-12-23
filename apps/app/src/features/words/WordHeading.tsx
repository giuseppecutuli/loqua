import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, layout, typography } from '@loqua/ui';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { speakText } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';

/** A word with the button that reads it aloud. */
export function WordHeading({
  word,
  targetLang,
}: {
  readonly word: string;
  readonly targetLang: string;
}) {
  const { t } = useProfile();
  return (
    <View style={styles.row}>
      <Text style={styles.word} accessibilityRole="header">
        {word}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('item.listen')}
        onPress={() => speakText(word, targetLang)}
        style={styles.icon}
      >
        <Ionicons name="volume-high" size={24} color={colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  word: {
    flex: 1,
    color: colors.text,
    fontSize: typography.title.fontSize,
    lineHeight: typography.title.lineHeight,
    fontWeight: typography.title.fontWeight,
  },
  icon: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
