import { colors, typography } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

import { IconButton } from '../../components/IconButton';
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
      <IconButton
        icon="volume-high"
        label={t('item.listen')}
        onPress={() => speakText(word, targetLang)}
      />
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
});
