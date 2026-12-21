import {
  isProductionMode,
  type PlacementFeedback,
  type PlacementItem,
  type PlacementStart,
  type ProductionFeedback,
} from '@loqua/core';
import { colors, radii, spacing, typography } from '@loqua/ui';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { speakText } from '../../lib/speech';
import { PlacementQuestionCard } from '../placement/PlacementQuestionCard';
import { useProfile } from '../../providers/ProfileProvider';
import type { SessionAnswer } from './api';
import { ExerciseHeader } from './ExerciseHeader';
import { HintLadder } from './HintLadder';
import { ProductionExerciseCard } from './ProductionExerciseCard';

export interface SessionExerciseCardProps {
  readonly item: PlacementItem;
  readonly progress: PlacementStart['progress'];
  readonly eyebrow: string;
  readonly selected: string | null;
  readonly feedback: PlacementFeedback | null;
  readonly production: ProductionFeedback | null;
  readonly busy: boolean;
  readonly error: boolean;
  readonly errorCode: string | null;
  readonly phraseSaved: boolean;
  onChoose(answer: SessionAnswer): void;
  onSkip(): void;
  onAdvance(): void;
  onSavePhrase(text: string): void;
}

export function SessionExerciseCard(props: SessionExerciseCardProps) {
  const { item, feedback, busy, onAdvance } = props;
  const { t } = useProfile();
  const [text, setText] = useState('');
  // Positions in the word bank, not words: a sentence may use the same word twice.
  const [picked, setPicked] = useState<readonly number[]>([]);

  const [hintsShown, setHintsShown] = useState(0);
  const onChoose = (answer: SessionAnswer) =>
    props.onChoose({ ...answer, ...(hintsShown > 0 ? { hintUsed: true } : {}) });
  const hints = feedback ? null : (
    <HintLadder
      hints={item.hints}
      shown={hintsShown}
      disabled={busy}
      onReveal={() => setHintsShown((current) => current + 1)}
    />
  );

  useEffect(() => {
    setHintsShown(0);
    setText('');
    setPicked([]);
  }, [item.id]);

  if (isProductionMode(item.answerMode)) {
    return (
      <ProductionExerciseCard
        item={item}
        progress={props.progress}
        eyebrow={props.eyebrow}
        feedback={feedback}
        production={props.production}
        busy={busy}
        error={props.error}
        errorCode={props.errorCode}
        phraseSaved={props.phraseSaved}
        hints={hints}
        onChoose={onChoose}
        onSkip={props.onSkip}
        onAdvance={onAdvance}
        onSavePhrase={props.onSavePhrase}
      />
    );
  }

  if (item.answerMode === undefined || item.answerMode === 'mcq') {
    return (
      <PlacementQuestionCard
        item={item}
        progress={props.progress}
        eyebrow={props.eyebrow}
        selected={props.selected}
        feedback={feedback}
        busy={busy}
        error={props.error}
        phraseSaved={props.phraseSaved}
        hints={hints}
        onChoose={(optionId) => onChoose({ optionId })}
        onAdvance={onAdvance}
        onSavePhrase={() => props.onSavePhrase(feedback?.correctAnswer ?? '')}
      />
    );
  }

  const isOrder = item.answerMode === 'order';
  const isGap = item.prompt.includes('___');
  const wordBank = item.wordBank ?? [];
  const answerText = isOrder ? picked.map((index) => wordBank[index] ?? '').join(' ') : text;
  const canSubmit = answerText.trim().length > 0 && !busy && !feedback;

  function toggleToken(index: number) {
    if (feedback || busy) return;
    setPicked((current) =>
      current.includes(index) ? current.filter((entry) => entry !== index) : [...current, index],
    );
  }

  function submit() {
    if (!canSubmit) return;
    onChoose({ text: answerText });
  }

  return (
    <Card>
      <ExerciseHeader eyebrow={props.eyebrow} progress={props.progress} />
      <Text style={styles.skill}>
        {t('session.exercise.title')} - {item.cefrLevel}
      </Text>
      <Text style={styles.question}>{item.prompt}</Text>

      {item.audioText ? (
        <Button
          label={t('item.listen')}
          variant="secondary"
          onPress={() => speakText(item.audioText ?? '', item.targetLang)}
        />
      ) : null}

      {isOrder ? (
        <>
          <View
            style={styles.composed}
            accessibilityLabel={`${t('session.exercise.composed')}: ${answerText}`}
          >
            {picked.length === 0 ? (
              <Text style={styles.composeHint}>{t('session.exercise.composeHint')}</Text>
            ) : (
              picked.map((index) => (
                <WordToken
                  key={index}
                  word={wordBank[index] ?? ''}
                  selected
                  onPress={() => toggleToken(index)}
                />
              ))
            )}
          </View>
          <View style={styles.wrap}>
            {wordBank.map((word, index) =>
              picked.includes(index) ? null : (
                <WordToken key={index} word={word} onPress={() => toggleToken(index)} />
              ),
            )}
          </View>
        </>
      ) : (
        <TextInput
          testID="session-text-input"
          value={text}
          onChangeText={setText}
          editable={!busy && !feedback}
          multiline={!isGap}
          autoCapitalize={isGap ? 'none' : 'sentences'}
          autoCorrect={false}
          onSubmitEditing={isGap ? submit : undefined}
          placeholder={t(
            isGap ? 'session.exercise.gapPlaceholder' : 'session.exercise.placeholder',
          )}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />
      )}

      {hints}

      {feedback ? (
        <View style={styles.feedback}>
          <Text style={feedback.correct ? styles.correct : styles.wrong}>
            {feedback.correct ? t('placement.feedback.correct') : t('placement.feedback.wrong')}
          </Text>
          {!feedback.correct && feedback.correctAnswer ? (
            <Text style={styles.body}>
              {t('session.exercise.answer', { answer: feedback.correctAnswer })}
            </Text>
          ) : null}
          <Text style={styles.body}>{feedback.explanation}</Text>
          <Button
            label={props.phraseSaved ? t('session.savedPhrase') : t('session.savePhrase')}
            variant="secondary"
            disabled={props.phraseSaved}
            onPress={() => props.onSavePhrase(feedback.correctAnswer ?? answerText)}
          />
          <Button label={t('placement.next')} onPress={onAdvance} />
        </View>
      ) : (
        <Button label={t('session.exercise.check')} onPress={submit} disabled={!canSubmit} />
      )}
      {props.error ? <Text style={styles.error}>{t('placement.error')}</Text> : null}
    </Card>
  );
}

function WordToken({
  word,
  selected = false,
  onPress,
}: {
  readonly word: string;
  readonly selected?: boolean;
  onPress(): void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={word}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.token, selected ? styles.tokenSelected : null]}
    >
      <Text style={styles.tokenText}>{word}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  skill: {
    color: colors.primary,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  question: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  body: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  input: {
    minHeight: 110,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    color: colors.text,
    backgroundColor: colors.background,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  composed: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 60,
    paddingVertical: spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
  },
  composeHint: { color: colors.textMuted, fontSize: typography.body.fontSize },
  token: {
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
  },
  tokenSelected: { borderColor: colors.primary, backgroundColor: colors.surfaceMuted },
  tokenText: { color: colors.text, fontSize: typography.body.fontSize },
  feedback: { gap: spacing.sm },
  correct: { color: colors.success, fontWeight: '700', fontSize: typography.body.fontSize },
  wrong: { color: colors.danger, fontWeight: '700', fontSize: typography.body.fontSize },
  error: { color: colors.danger, fontSize: typography.body.fontSize },
});
