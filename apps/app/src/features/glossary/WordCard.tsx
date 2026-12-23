import Ionicons from '@expo/vector-icons/Ionicons';
import type { CefrLevel } from '@loqua/core';
import { colors, layout, radii, spacing, typography } from '@loqua/ui';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { speakText } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';
import { savePhrase } from '../phrases/api';
import { SenseView } from './SenseView';
import type { WordRequest, WordResult } from './GlossaryProvider';

/** Up to here the translation comes first; above, the learner tries the simple definition first. */
const TRANSLATION_FIRST: readonly CefrLevel[] = ['A1', 'A2'];

export interface WordCardProps {
  readonly request: WordRequest;
  readonly result: WordResult;
  onClose(): void;
}

export function WordCard({ request, result, onClose }: WordCardProps) {
  const { t } = useProfile();
  const [translated, setTranslated] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'busy' | 'saved' | 'error'>('idle');
  const entries = result.status === 'found' ? result.entries : [];
  const word = entries.length === 1 && entries[0] ? entries[0].word : request.form;
  const translationFirst = !request.level || TRANSLATION_FIRST.includes(request.level);

  useEffect(() => {
    setTranslated(false);
    setSaveState('idle');
  }, [request]);

  async function save() {
    setSaveState('busy');
    try {
      await savePhrase(word);
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  }

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={styles.screen}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('glossary.close')}
          onPress={onClose}
          style={styles.backdrop}
        />
        <View style={styles.card} accessibilityViewIsModal testID="word-card">
          <View style={styles.header}>
            <Text style={styles.word} accessibilityRole="header">
              {word}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('item.listen')}
              onPress={() => speakText(word, request.targetLang)}
              style={styles.icon}
            >
              <Ionicons name="volume-high" size={22} color={colors.primary} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('glossary.close')}
              onPress={onClose}
              style={styles.icon}
            >
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>

          {result.status === 'withheld' ? (
            <Text style={styles.body}>{t('glossary.withheld')}</Text>
          ) : null}
          {result.status === 'missing' ? (
            <Text style={styles.body}>{t('glossary.missing')}</Text>
          ) : null}
          {result.status === 'found' ? (
            <>
              <ScrollView style={styles.senses} contentContainerStyle={styles.sensesContent}>
                {entries.map((entry) => (
                  <View key={entry.word} style={styles.sensesContent}>
                    {entries.length > 1 ? <Text style={styles.base}>{entry.word}</Text> : null}
                    {entry.senses.map((sense) => (
                      <SenseView
                        key={sense.definition}
                        sense={sense}
                        translationFirst={translationFirst}
                        showTranslation={translationFirst || translated}
                      />
                    ))}
                  </View>
                ))}
              </ScrollView>
              {!translationFirst && !translated ? (
                <Button
                  label={t('glossary.translate')}
                  variant="ghost"
                  onPress={() => setTranslated(true)}
                />
              ) : null}
              <Button
                label={t(saveState === 'saved' ? 'glossary.saved' : 'glossary.save')}
                variant="secondary"
                disabled={saveState === 'busy' || saveState === 'saved'}
                onPress={() => void save()}
              />
              {saveState === 'error' ? (
                <Text style={styles.error}>{t('glossary.saveError')}</Text>
              ) : null}
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  card: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '70%',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  header: { flexDirection: 'row', alignItems: 'center' },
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
  senses: { flexGrow: 0 },
  sensesContent: { gap: spacing.md },
  base: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '700',
  },
  body: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  error: { color: colors.danger, fontSize: typography.body.fontSize },
});
