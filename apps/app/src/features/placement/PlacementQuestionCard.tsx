import Ionicons from '@expo/vector-icons/Ionicons';
import {
  PLACEMENT_UNKNOWN_OPTION_ID,
  type PlacementFeedback,
  type PlacementItem,
  type PlacementStart,
} from '@loqua/core';
import { colors, radii, spacing, typography } from '@loqua/ui';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { LookupText, PromptText, type WordLookup } from '../../components/PromptText';
import { ProgressBar } from '../../components/ProgressBar';
import { SKILL_LABELS } from '../../lib/labels';
import { speakText, stopSpeaking } from '../../lib/speech';
import { useProfile } from '../../providers/ProfileProvider';
import type { PlaybackControls } from '../listening/usePlayback';
import { TappableText } from '../glossary/TappableText';

export interface PlacementQuestionCardProps {
  readonly item: PlacementItem;
  readonly progress: PlacementStart['progress'];
  readonly eyebrow?: string;
  readonly selected: string | null;
  readonly feedback: PlacementFeedback | null;
  readonly busy: boolean;
  readonly error: boolean;
  readonly phraseSaved?: boolean;
  /** Level check only: lets the learner skip a guess. */
  readonly allowUnknown?: boolean;
  readonly hints?: ReactNode;
  /** Lessons only: accent and speed of the recording, with the controls to change them. */
  readonly listening?: PlaybackControls;
  /** Lessons only: tapping a word shows its meaning. */
  readonly lookup?: WordLookup;
  onChoose(optionId: string): void;
  onAdvance(): void;
  onSavePhrase?(): void;
}

export function PlacementQuestionCard({
  item,
  progress,
  eyebrow,
  selected,
  feedback,
  busy,
  error,
  phraseSaved = false,
  allowUnknown = false,
  hints,
  listening,
  lookup,
  onChoose,
  onAdvance,
  onSavePhrase,
}: PlacementQuestionCardProps) {
  const { t } = useProfile();
  const [speaking, setSpeaking] = useState(false);
  const unknown = selected === PLACEMENT_UNKNOWN_OPTION_ID;

  useEffect(() => {
    stopSpeaking();
    setSpeaking(false);
    return () => stopSpeaking();
  }, [item.id]);

  function toggleAudio() {
    if (!item.audioText) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speakText(item.audioText, item.targetLang, {
      recorded: true,
      ...(listening ? { playback: listening.playback } : {}),
      onDone: () => setSpeaking(false),
    });
  }

  return (
    <Card>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.progress}>
        {t('placement.progress', {
          current: progress.answered + 1,
          target: progress.target,
        })}
      </Text>
      <View style={styles.progressBar}>
        <ProgressBar
          value={progress.answered}
          max={progress.target}
          label={t('placement.progress', {
            current: progress.answered + 1,
            target: progress.target,
          })}
        />
      </View>
      <Text style={styles.skill}>
        {t(SKILL_LABELS[item.skill])} · {item.cefrLevel}
      </Text>
      <PromptText prompt={item.prompt} lookup={lookup} />

      {item.audioText ? (
        <Button
          label={speaking ? t('item.stop') : t('item.listen')}
          variant="secondary"
          onPress={toggleAudio}
        />
      ) : null}
      {item.audioText ? listening?.controls : null}

      <View style={styles.options}>
        {item.options.map((option) => {
          const isCorrect = feedback?.correctOptionId === option.id;
          const isWrong = feedback !== null && selected === option.id && !feedback.correct;
          const disabled = busy || feedback !== null;
          return (
            <Pressable
              key={option.id}
              testID={`placement-option-${option.id}`}
              accessibilityRole="button"
              accessibilityLabel={option.text}
              accessibilityState={{ disabled, selected: selected === option.id }}
              disabled={disabled}
              onPress={() => onChoose(option.id)}
              style={({ pressed }) => [
                styles.option,
                pressed ? styles.optionPressed : null,
                selected === option.id ? styles.optionSelected : null,
                isCorrect ? styles.optionCorrect : null,
                isWrong ? styles.optionWrong : null,
              ]}
            >
              {lookup ? (
                <TappableText
                  text={option.text}
                  style={styles.optionText}
                  {...lookup}
                  onPress={feedback ? undefined : () => !busy && onChoose(option.id)}
                />
              ) : (
                <Text style={styles.optionText}>{option.text}</Text>
              )}
              {isCorrect || isWrong ? (
                <Ionicons
                  name={isCorrect ? 'checkmark-circle' : 'close-circle'}
                  size={20}
                  color={isCorrect ? colors.success : colors.danger}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {hints}
      {allowUnknown && !feedback ? (
        <Button
          testID="placement-unknown"
          label={t('placement.unknown')}
          variant="ghost"
          onPress={() => onChoose(PLACEMENT_UNKNOWN_OPTION_ID)}
          disabled={busy}
        />
      ) : null}

      {feedback ? (
        <View style={styles.feedback}>
          <Text
            style={
              feedback.correct ? styles.correct : unknown ? styles.feedbackNeutral : styles.wrong
            }
          >
            {t(
              feedback.correct
                ? 'placement.feedback.correct'
                : unknown
                  ? 'placement.feedback.unknown'
                  : 'placement.feedback.wrong',
            )}
          </Text>
          <LookupText text={feedback.explanation} style={styles.body} lookup={lookup} />
          {onSavePhrase ? (
            <Button
              label={phraseSaved ? t('session.savedPhrase') : t('session.savePhrase')}
              variant="secondary"
              onPress={onSavePhrase}
              disabled={phraseSaved}
            />
          ) : null}
          <Button label={t('placement.next')} onPress={onAdvance} />
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{t('placement.error')}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  progressBar: {
    marginBottom: spacing.md,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  body: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  progress: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '600',
  },
  skill: {
    color: colors.primary,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  options: {
    gap: spacing.sm,
  },
  option: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  optionPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  optionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceMuted,
  },
  optionCorrect: {
    borderColor: colors.success,
    backgroundColor: colors.surface,
  },
  optionWrong: {
    borderColor: colors.danger,
    backgroundColor: colors.surface,
  },
  optionText: {
    flex: 1,
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  feedback: {
    gap: spacing.sm,
  },
  feedbackNeutral: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '700',
  },
  correct: {
    color: colors.success,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '700',
  },
  wrong: {
    color: colors.danger,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '700',
  },
  error: {
    color: colors.danger,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
});
