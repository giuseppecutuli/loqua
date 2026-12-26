import {
  isProductionMode,
  testedWords,
  tokenizeText,
  type PlacementFeedback,
  type PlacementItem,
  type PlacementStart,
  type Playback,
  type ProductionFeedback,
} from '@loqua/core';
import { colors, radii, spacing, typography } from '@loqua/ui';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { LookupText, type WordLookup } from '../../components/LookupText';
import { speakText } from '../../lib/speech';
import { AnswerLabel, ExerciseTaskView } from '../exercise/ExerciseTaskView';
import { useItemTranslation } from '../glossary/useItemTranslation';
import { usePlayback } from '../listening/usePlayback';
import { useOpenWord } from '../glossary/GlossaryProvider';
import { PlacementQuestionCard } from '../placement/PlacementQuestionCard';
import { useProfile } from '../../providers/ProfileProvider';
import { TheoryLink } from '../theory/TheoryLink';
import type { SessionAnswer } from './api';
import { ExerciseHeader } from './ExerciseHeader';
import { HintLadder } from './HintLadder';
import { ProductionExerciseCard } from './ProductionExerciseCard';

export interface SessionExerciseCardProps {
  readonly item: PlacementItem;
  readonly playback?: Playback;
  readonly progress: PlacementStart['progress'];
  readonly eyebrow: string;
  readonly selected: string | null;
  readonly feedback: PlacementFeedback | null;
  readonly production: ProductionFeedback | null;
  /** False in an exam: no hints, meanings or translations. */
  readonly assisted: boolean;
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
  const { item, assisted, feedback, busy, onAdvance } = props;
  const { t } = useProfile();
  const [text, setText] = useState('');
  // Positions in the word bank, not words: a sentence may use the same word twice.
  const [picked, setPicked] = useState<readonly number[]>([]);

  const openWord = useOpenWord();
  const translation = useItemTranslation(item);
  const listening = usePlayback(item, props.playback);
  const lookup: WordLookup | undefined = assisted
    ? {
        targetLang: item.targetLang,
        level: item.cefrLevel,
        withheld: feedback ? [] : testedWords(item),
      }
    : undefined;

  const [hintsShown, setHintsShown] = useState(0);
  // Reading the translation once the answer is in is no longer help.
  const [answeredHints, setAnsweredHints] = useState(0);
  const onChoose = (answer: SessionAnswer) =>
    props.onChoose({ ...answer, ...(hintsShown > 0 ? { hintUsed: true } : {}) });
  const hints = assisted ? (
    <HintLadder
      key={`${item.id}:${feedback ? 'answered' : 'open'}`}
      hints={feedback ? undefined : item.hints}
      translation={translation}
      lookup={lookup}
      shown={feedback ? answeredHints : hintsShown}
      disabled={busy}
      onReveal={() => (feedback ? setAnsweredHints(1) : setHintsShown((current) => current + 1))}
    />
  ) : null;

  const brief = assisted ? translation : null;
  const theory = assisted ? <TheoryLink topic={item.conceptId} readOnly /> : null;

  useEffect(() => {
    setHintsShown(0);
    setAnsweredHints(0);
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
        translation={brief}
        theory={theory}
        lookup={lookup}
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
        translation={brief}
        theory={theory}
        listening={assisted ? listening : undefined}
        lookup={lookup}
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

  function lookUp(token: string) {
    const form = tokenizeText(token).find((part) => part.isWord)?.text;
    if (lookup && form) openWord({ ...lookup, form, withheld: false });
  }

  function submit() {
    if (!canSubmit) return;
    onChoose({ text: answerText });
  }

  return (
    <Card>
      <ExerciseHeader eyebrow={props.eyebrow} level={item.cefrLevel} progress={props.progress} />
      <ExerciseTaskView
        item={item}
        translation={brief}
        filled={feedback?.correct ? answerText : feedback?.correctAnswer}
        lookup={lookup}
        audio={
          item.audioText ? (
            <>
              <Button
                label={t('item.listen')}
                variant="secondary"
                onPress={() =>
                  speakText(item.audioText ?? '', item.targetLang, {
                    recorded: true,
                    ...(assisted ? { playback: listening.playback } : {}),
                  })
                }
              />
              {assisted ? listening.controls : null}
            </>
          ) : null
        }
      />

      <AnswerLabel />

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
                  onLongPress={() => lookUp(wordBank[index] ?? '')}
                />
              ))
            )}
          </View>
          <View style={styles.wrap}>
            {wordBank.map((word, index) =>
              picked.includes(index) ? null : (
                <WordToken
                  key={index}
                  word={word}
                  onPress={() => toggleToken(index)}
                  onLongPress={() => lookUp(word)}
                />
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
          style={[styles.input, isGap ? styles.gapInput : null]}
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
          <LookupText text={feedback.explanation} style={styles.body} lookup={lookup} />
          {theory}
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
  onLongPress,
}: {
  readonly word: string;
  readonly selected?: boolean;
  onPress(): void;
  onLongPress(): void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={word}
      accessibilityState={{ selected }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[styles.token, selected ? styles.tokenSelected : null]}
    >
      <Text style={styles.tokenText}>{word}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  gapInput: { minHeight: 52 },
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
