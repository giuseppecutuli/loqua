import type { WordExercise, WordExerciseKind } from '@loqua/core';
import { colors, layout, radii, spacing, typography, type TranslationKey } from '@loqua/ui';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { TypedAnswer } from '../../components/TypedAnswer';
import { speakText } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';
import { SentenceBox } from '../exercise/SentenceBox';
import { Instruction } from '../exercise/TaskInstruction';
import { SenseView } from '../glossary/SenseView';
import type { WordAnswer } from './useWordPractice';
import { WordHeading } from './WordHeading';

const ICONS = {
  meaning: 'help-circle-outline',
  gap: 'ellipsis-horizontal-circle-outline',
  listen: 'headset-outline',
  recall: 'create-outline',
} as const satisfies Record<WordExerciseKind, string>;

const QUESTIONS: Record<WordExerciseKind, TranslationKey> = {
  meaning: 'words.kind.meaning',
  gap: 'words.kind.gap',
  listen: 'words.kind.listen',
  recall: 'words.kind.recall',
};

export interface WordExerciseCardProps {
  readonly exercise: WordExercise;
  readonly targetLang: string;
  readonly answer: WordAnswer | null;
  readonly busy: boolean;
  onSubmit(given: string, hintUsed: boolean): void;
  onNext(): void;
}

export function WordExerciseCard(props: WordExerciseCardProps) {
  const { exercise, targetLang, answer, busy, onSubmit, onNext } = props;
  const { t } = useProfile();
  const { word, kind, sense } = exercise;
  const [hinted, setHinted] = useState(false);

  useEffect(() => {
    if (kind === 'listen') speakText(word, targetLang);
  }, [kind, word, targetLang]);

  return (
    <Card testID={`word-${kind}`}>
      <Instruction icon={ICONS[kind]} label={t(QUESTIONS[kind])} />
      {kind === 'listen' ? (
        <Button
          label={t('item.listen')}
          variant="secondary"
          onPress={() => speakText(word, targetLang)}
        />
      ) : (
        <View style={styles.clue}>
          {exercise.sentence ? (
            <SentenceBox sentence={exercise.sentence} filled={answer ? word : null} />
          ) : null}
          <Text style={styles.translation}>{sense.translation}</Text>
          {exercise.sentence ? null : <Text style={styles.body}>{exercise.clue}</Text>}
        </View>
      )}

      {kind === 'recall' ? (
        <TypedAnswer
          testID="word-input"
          disabled={busy || answer !== null}
          onSubmit={(given) => onSubmit(given, hinted)}
        />
      ) : (
        exercise.options.map((option) => (
          <Pressable
            key={option.word}
            testID="word-option"
            accessibilityRole="button"
            accessibilityState={{ disabled: busy || answer !== null }}
            disabled={busy || answer !== null}
            onPress={() => onSubmit(option.word, false)}
            style={({ pressed }) => [
              styles.option,
              pressed ? styles.pressed : null,
              answer && option.word === word ? styles.right : null,
              answer && !answer.correct && option.word === answer.given ? styles.wrongOption : null,
            ]}
          >
            <Text style={styles.body}>{kind === 'listen' ? option.translation : option.word}</Text>
          </Pressable>
        ))
      )}

      {answer ? (
        <View style={styles.feedback}>
          <Text style={answer.correct ? styles.correct : styles.wrong}>
            {answer.correct ? t('placement.feedback.correct') : t('words.wrong', { word })}
          </Text>
          <WordHeading word={word} targetLang={targetLang} />
          <SenseView sense={sense} />
          <Button testID="word-next" label={t('placement.next')} onPress={onNext} />
        </View>
      ) : (
        <>
          {kind === 'recall' && hinted ? (
            <Text style={styles.body}>
              {t('words.hint', { letter: word.charAt(0), count: word.length })}
            </Text>
          ) : null}
          {kind === 'recall' && !hinted ? (
            <Button
              label={t('session.hint.first')}
              variant="ghost"
              onPress={() => setHinted(true)}
            />
          ) : null}
          <Button
            label={t('words.unknown')}
            variant="ghost"
            disabled={busy}
            onPress={() => onSubmit('', hinted)}
          />
        </>
      )}
    </Card>
  );
}

const body = {
  color: colors.text,
  fontSize: typography.body.fontSize,
  lineHeight: typography.body.lineHeight,
} as const;
const strong = {
  fontSize: typography.subtitle.fontSize,
  lineHeight: typography.subtitle.lineHeight,
  fontWeight: typography.subtitle.fontWeight,
} as const;

const styles = StyleSheet.create({
  clue: { gap: spacing.sm },
  translation: { ...strong, color: colors.primary },
  body,
  option: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    padding: spacing.md,
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  right: { borderColor: colors.success, borderWidth: 2 },
  wrongOption: { borderColor: colors.danger, borderWidth: 2 },
  feedback: { gap: spacing.sm },
  correct: { ...body, color: colors.success, fontWeight: '700' },
  wrong: { ...body, color: colors.danger, fontWeight: '700' },
});
