import type { GlossarySense } from '@loqua/core';
import { colors, typography } from '@loqua/ui';
import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { speakText } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';
import { SenseView } from '../glossary/SenseView';
import { WordHeading } from './WordHeading';

export interface MeetWordCardProps {
  readonly word: string;
  readonly senses: readonly GlossarySense[];
  readonly targetLang: string;
  readonly busy: boolean;
  onMeet(known: boolean): void;
}

/** First time with a word: heard, read and explained before any question. */
export function MeetWordCard({ word, senses, targetLang, busy, onMeet }: MeetWordCardProps) {
  const { t } = useProfile();
  useEffect(() => {
    speakText(word, targetLang);
  }, [word, targetLang]);

  return (
    <Card testID="word-meet">
      <Text style={styles.eyebrow}>{t('words.meet')}</Text>
      <WordHeading word={word} targetLang={targetLang} />
      {senses.map((sense) => (
        <SenseView key={sense.definition} sense={sense} />
      ))}
      <Button label={t('words.meetNext')} disabled={busy} onPress={() => onMeet(false)} />
      <Button
        label={t('words.known')}
        variant="ghost"
        disabled={busy}
        onPress={() => onMeet(true)}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    color: colors.primary,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '700',
  },
});
