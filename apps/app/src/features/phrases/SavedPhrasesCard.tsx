import { colors, spacing, typography } from '@loqua/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { IconButton } from '../../components/IconButton';
import { speakText } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';
import { usePhrases } from './usePhrases';

const VISIBLE_PHRASES = 4;

export function SavedPhrasesCard() {
  const { t, profile } = useProfile();
  const phrases = usePhrases();
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? phrases.phrases : phrases.phrases.slice(0, VISIBLE_PHRASES);
  const language = profile?.targetLang ?? 'en';

  return (
    <Card>
      {phrases.loading ? (
        <Text style={styles.muted}>{t('practice.phrases.loading')}</Text>
      ) : phrases.error ? (
        <>
          <Text style={styles.muted}>{t('practice.phrases.error')}</Text>
          <Button label={t('common.retry')} variant="secondary" onPress={phrases.reload} />
        </>
      ) : phrases.phrases.length === 0 ? (
        <Text style={styles.muted}>{t('practice.phrases.empty')}</Text>
      ) : (
        <>
          <Text style={styles.muted}>
            {t('practice.phrases.hint', { count: phrases.phrases.length })}
          </Text>
          {phrases.due > 0 ? (
            <Button
              testID="phrases-start"
              label={t('phrases.start', { count: phrases.due })}
              onPress={() => router.push('/phrases')}
            />
          ) : null}
          {visible.map((phrase) => (
            <View key={phrase.id} style={styles.row}>
              <IconButton
                icon="volume-high"
                label={t('practice.phrases.listen', { text: phrase.text })}
                onPress={() => speakText(phrase.text, language)}
              />
              <Text style={styles.text}>{phrase.text}</Text>
              <IconButton
                icon="close"
                label={t('practice.phrases.remove', { text: phrase.text })}
                onPress={() => void phrases.remove(phrase.id).catch(() => undefined)}
              />
            </View>
          ))}
          {phrases.phrases.length > VISIBLE_PHRASES ? (
            <Button
              testID="phrases-toggle"
              variant="ghost"
              label={
                showAll
                  ? t('phrases.showLess')
                  : t('phrases.showAll', { count: phrases.phrases.length })
              }
              onPress={() => setShowAll((current) => !current)}
            />
          ) : null}
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  muted: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
  },
  text: {
    flex: 1,
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
});
