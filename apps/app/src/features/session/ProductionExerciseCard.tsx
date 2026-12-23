import {
  countWords,
  type PlacementFeedback,
  type PlacementItem,
  type PlacementStart,
  type ProductionFeedback,
} from '@loqua/core';
import type { TranslationKey } from '@loqua/ui';
import { colors, radii, spacing, typography } from '@loqua/ui';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { LookupText, type WordLookup } from '../../components/PromptText';
import { SKILL_LABELS } from '../../lib/labels';
import { speakText } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';
import { TappableText } from '../glossary/TappableText';
import { ConversationVoiceButton } from '../conversation/ConversationVoiceButton';
import type { SessionAnswer } from './api';
import { ExerciseHeader } from './ExerciseHeader';

/** From here up the task was mostly done: the tone is "nearly", not "wrong". */
const ALMOST_SCORE = 0.5;

export interface ProductionExerciseCardProps {
  readonly item: PlacementItem;
  readonly progress: PlacementStart['progress'];
  readonly eyebrow: string;
  readonly feedback: PlacementFeedback | null;
  readonly production: ProductionFeedback | null;
  readonly busy: boolean;
  readonly error: boolean;
  readonly errorCode: string | null;
  readonly phraseSaved: boolean;
  readonly hints?: ReactNode;
  readonly lookup?: WordLookup;
  onChoose(answer: SessionAnswer): void;
  onSkip(): void;
  onAdvance(): void;
  onSavePhrase(text: string): void;
}

function errorKey(code: string | null): TranslationKey {
  switch (code) {
    case 'too_short':
      return 'session.production.error.tooShort';
    case 'too_long':
      return 'session.production.error.tooLong';
    case 'budget_blocked':
      return 'session.production.error.budget';
    case 'empty_transcript':
    case 'invalid_audio':
      return 'session.production.error.noSpeech';
    case 'consent_required':
    case 'voice_consent_required':
      return 'session.production.error.consent';
    default:
      return 'session.production.error.generic';
  }
}

export function ProductionExerciseCard(props: ProductionExerciseCardProps) {
  const { item, feedback, production, busy } = props;
  const { t } = useProfile();
  const [text, setText] = useState('');
  const speaking = item.answerMode === 'speak';
  const words = countWords(text);
  const canSubmit = words > 0 && !busy && !feedback;

  useEffect(() => {
    setText('');
  }, [item.id]);

  return (
    <Card>
      <ExerciseHeader eyebrow={props.eyebrow} progress={props.progress} />
      <Text style={styles.skill}>
        {t(SKILL_LABELS[item.skill])} · {item.cefrLevel}
      </Text>
      <LookupText text={item.prompt} style={styles.question} lookup={props.lookup} />

      {feedback && production ? (
        <ProductionResult
          feedback={feedback}
          production={production}
          phraseSaved={props.phraseSaved}
          language={item.targetLang}
          onSavePhrase={props.onSavePhrase}
          onAdvance={props.onAdvance}
        />
      ) : (
        <View style={styles.answer}>
          <Text style={styles.hint}>
            {t(speaking ? 'session.production.speakHint' : 'session.production.writeHint')}
          </Text>
          {props.hints}
          {speaking ? (
            <ConversationVoiceButton
              busy={busy}
              disabled={busy}
              language={item.targetLang}
              onSend={(audioBase64) => props.onChoose({ audioBase64 })}
              onText={(value) => props.onChoose({ text: value })}
            />
          ) : (
            <>
              <TextInput
                testID="session-production-input"
                value={text}
                onChangeText={setText}
                editable={!busy}
                multiline
                placeholder={t('session.exercise.placeholder')}
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
              <Text style={styles.meta}>{t('session.production.words', { count: words })}</Text>
              <Button
                label={t('session.exercise.check')}
                onPress={() => canSubmit && props.onChoose({ text })}
                disabled={!canSubmit}
              />
            </>
          )}
          {busy ? <Text style={styles.meta}>{t('session.production.evaluating')}</Text> : null}
          {props.error ? <Text style={styles.error}>{t(errorKey(props.errorCode))}</Text> : null}
          <Button
            label={t('session.production.skip')}
            variant="ghost"
            onPress={props.onSkip}
            disabled={busy}
          />
        </View>
      )}
    </Card>
  );
}

interface ProductionResultProps {
  readonly feedback: PlacementFeedback;
  readonly production: ProductionFeedback;
  readonly phraseSaved: boolean;
  readonly language: string;
  onSavePhrase(text: string): void;
  onAdvance(): void;
}

function ProductionResult({
  feedback,
  production,
  phraseSaved,
  language,
  onSavePhrase,
  onAdvance,
}: ProductionResultProps) {
  const { t } = useProfile();
  const sample = feedback.correctAnswer;
  const almost = !feedback.correct && production.score >= ALMOST_SCORE;
  return (
    <View style={styles.answer}>
      <Text style={feedback.correct ? styles.correct : almost ? styles.almost : styles.wrong}>
        {t(
          feedback.correct
            ? 'placement.feedback.correct'
            : almost
              ? 'session.production.almost'
              : 'placement.feedback.wrong',
        )}
        {'  '}
        <Text style={styles.meta}>
          {t('session.production.score', { score: Math.round(production.score * 100) })}
        </Text>
      </Text>
      {production.comment ? (
        <TappableText text={production.comment} targetLang={language} style={styles.body} />
      ) : null}
      {production.transcript ? (
        <Text style={styles.meta}>
          {t('talk.report.youSaid')}: {production.transcript}
        </Text>
      ) : null}

      {production.corrections.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('session.production.fix')}</Text>
          {production.corrections.map((correction, index) => (
            <View key={`${correction.span}-${index}`} style={styles.correction}>
              <Text style={styles.strike}>{correction.span}</Text>
              <Text style={styles.body}>{correction.explanation}</Text>
              <Text style={styles.meta}>{correction.ruleTitle}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {production.natural ? (
        <PhraseRow
          title={t('talk.report.natural')}
          text={production.natural}
          language={language}
          saved={phraseSaved}
          onSave={() => onSavePhrase(production.natural ?? '')}
        />
      ) : null}
      {sample ? (
        <PhraseRow
          title={t('session.production.sample')}
          text={sample}
          language={language}
          saved={phraseSaved}
          onSave={() => onSavePhrase(sample)}
          muted
        />
      ) : null}

      <Button label={t('placement.next')} onPress={onAdvance} />
    </View>
  );
}

interface PhraseRowProps {
  readonly title: string;
  readonly text: string;
  readonly language: string;
  readonly saved: boolean;
  readonly muted?: boolean;
  onSave(): void;
}

function PhraseRow({ title, text, language, saved, muted = false, onSave }: PhraseRowProps) {
  const { t } = useProfile();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.phrase}>
        <TappableText
          text={text}
          targetLang={language}
          style={[styles.phraseText, muted ? styles.phraseMuted : null]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('item.listen')}
          onPress={() => speakText(text, language)}
          style={styles.icon}
        >
          <Ionicons name="volume-high" size={20} color={colors.primary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(saved ? 'talk.report.saved' : 'talk.report.save')}
          accessibilityState={{ disabled: saved }}
          disabled={saved}
          onPress={onSave}
          style={styles.icon}
        >
          <Ionicons
            name={saved ? 'bookmark' : 'bookmark-outline'}
            size={20}
            color={colors.primary}
          />
        </Pressable>
      </View>
    </View>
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
  answer: { gap: spacing.sm, marginTop: spacing.sm },
  hint: {
    color: colors.textMuted,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  body: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '400',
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
  section: { gap: spacing.xs },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    fontWeight: '700',
  },
  correction: {
    gap: 2,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
  },
  strike: {
    color: colors.danger,
    textDecorationLine: 'line-through',
    fontSize: typography.body.fontSize,
  },
  phrase: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
  },
  phraseText: {
    flex: 1,
    color: colors.success,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '700',
  },
  phraseMuted: { color: colors.text, fontWeight: '400' },
  icon: { padding: spacing.xs },
  correct: { color: colors.success, fontWeight: '700', fontSize: typography.body.fontSize },
  almost: { color: colors.warning, fontWeight: '700', fontSize: typography.body.fontSize },
  wrong: { color: colors.danger, fontWeight: '700', fontSize: typography.body.fontSize },
  error: { color: colors.danger, fontSize: typography.body.fontSize },
});
