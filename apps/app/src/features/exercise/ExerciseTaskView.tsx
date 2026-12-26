import { describeExercise, taskBrief, type PlacementItem } from '@loqua/core';
import { colors, radii, spacing, typography } from '@loqua/ui';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { LookupText, type WordLookup } from '../../components/LookupText';
import { useProfile } from '../../providers/ProfileProvider';
import { SentenceBox } from './SentenceBox';
import { TaskInstruction } from './TaskInstruction';

export interface ExerciseTaskViewProps {
  readonly item: PlacementItem;
  /** The whole exercise in the learner's language; absent where help is not allowed. */
  readonly translation?: string | null;
  /** The right word, once the answer is in. */
  readonly filled?: string | null;
  readonly lookup?: WordLookup;
  /** The recording and its controls, between the instruction and the question on it. */
  readonly audio?: ReactNode;
}

/** An exercise read top to bottom: what to do, the text, the request, the sentence, the word to use. */
export function ExerciseTaskView(props: ExerciseTaskViewProps) {
  const { item, translation = null, filled, lookup, audio } = props;
  const { t } = useProfile();
  const task = describeExercise(item);
  const brief = taskBrief(task, translation);
  const { passage, question, sentence, cue } = task;
  return (
    <View style={styles.task}>
      <TaskInstruction kind={task.kind} />
      {audio}
      {passage ? (
        <View style={styles.passage}>
          <LookupText text={passage} style={styles.body} lookup={lookup} />
        </View>
      ) : null}
      {brief ? <Text style={styles.brief}>{brief}</Text> : null}
      {question ? (
        <LookupText
          text={question}
          style={sentence || brief ? styles.request : styles.question}
          lookup={lookup}
        />
      ) : null}
      {sentence ? <SentenceBox sentence={sentence} filled={filled} lookup={lookup} /> : null}
      {cue ? (
        <View style={styles.cue}>
          <Text style={styles.cueText}>{t('exercise.cue', { text: cue })}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function AnswerLabel() {
  const { t } = useProfile();
  return <Text style={styles.answerLabel}>{t('exercise.answer')}</Text>;
}

const body = {
  color: colors.text,
  fontSize: typography.body.fontSize,
  lineHeight: typography.body.lineHeight,
} as const;

const styles = StyleSheet.create({
  task: { gap: spacing.md },
  passage: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  body,
  brief: { ...body, fontWeight: '700' },
  request: { ...body, color: colors.textMuted },
  question: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  cue: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  cueText: { ...body, fontWeight: '700' },
  answerLabel: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
});
