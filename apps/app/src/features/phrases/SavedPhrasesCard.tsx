import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, layout, spacing, typography } from '@loqua/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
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
      <Text style={styles.title}>{t('practice.phrases.title')}</Text>
      {phrases.loading ? (
        <Text style={styles.muted}>{t('practice.phrases.loading')}</Text>
      ) : phrases.error ? (
        <Pressable accessibilityRole="button" onPress={phrases.reload}>
          <Text style={styles.muted}>{t('practice.phrases.error')}</Text>
        </Pressable>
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('practice.phrases.listen', { text: phrase.text })}
                onPress={() => speakText(phrase.text, language)}
                style={styles.icon}
              >
                <Ionicons name="volume-high" size={22} color={colors.primary} />
              </Pressable>
              <Text style={styles.text}>{phrase.text}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('practice.phrases.remove', { text: phrase.text })}
                onPress={() => void phrases.remove(phrase.id).catch(() => undefined)}
                style={styles.icon}
              >
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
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
  title: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
    marginBottom: spacing.xs,
  },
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
  icon: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
});
