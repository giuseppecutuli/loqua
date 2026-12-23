import type { WordExercise, WordExerciseKind } from '@loqua/core';
import { colors, layout, radii, spacing, typography, type TranslationKey } from '@loqua/ui';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { speakText } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';
import { SenseView } from '../glossary/SenseView';
import type { WordAnswer } from './useWordPractice';
import { WordHeading } from './WordHeading';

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
      <Text style={styles.question}>{t(QUESTIONS[kind])}</Text>
      {kind === 'listen' ? (
        <Button
          label={t('item.listen')}
          variant="secondary"
          onPress={() => speakText(word, targetLang)}
        />
      ) : (
        <View style={styles.clue}>
          {exercise.sentence ? <Text style={styles.sentence}>{exercise.sentence}</Text> : null}
          <Text style={styles.translation}>{sense.translation}</Text>
          {exercise.sentence ? null : <Text style={styles.body}>{exercise.clue}</Text>}
        </View>
      )}

      {kind === 'recall' ? (
        <TypedAnswer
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

function TypedAnswer({
  disabled,
  onSubmit,
}: {
  readonly disabled: boolean;
  onSubmit(given: string): void;
}) {
  const { t } = useProfile();
  const [text, setText] = useState('');
  const canSubmit = !disabled && text.trim().length > 0;
  const submit = () => {
    if (canSubmit) onSubmit(text);
  };
  return (
    <>
      <TextInput
        testID="word-input"
        value={text}
        onChangeText={setText}
        editable={!disabled}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        maxLength={60}
        onSubmitEditing={submit}
        placeholder={t('words.placeholder')}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />
      {disabled ? null : (
        <Button label={t('session.exercise.check')} disabled={!canSubmit} onPress={submit} />
      )}
    </>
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
  question: { ...body, color: colors.textMuted },
  clue: { gap: spacing.xs },
  sentence: { ...strong, color: colors.text },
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
  input: {
    ...body,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    padding: spacing.md,
    minHeight: layout.minTouchTarget,
  },
});
