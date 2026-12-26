import { examReport, isExamLevel, lessonForTopic, type SessionRationaleCode } from '@loqua/core';
import { colors, typography, type TranslationKey } from '@loqua/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Card } from '../src/components/Card';
import { Screen } from '../src/components/Screen';
import { StateCard } from '../src/components/StateCard';
import { ReportProblem } from '../src/features/feedback/ReportProblem';
import { ExamReportCard } from '../src/features/session/ExamReportCard';
import { SessionExerciseCard } from '../src/features/session/SessionExerciseCard';
import { SessionSummaryCard } from '../src/features/session/SessionSummaryCard';
import { useSession } from '../src/features/session/useSession';
import { useTheory } from '../src/features/theory/useTheory';
import { trackEvent } from '../src/features/events/api';
import { SKILL_TITLES } from '../src/lib/labels';
import { useProfile } from '../src/providers/ProfileProvider';

const BLOCK_LABELS: Record<'review' | 'input' | 'production', TranslationKey> = {
  review: 'session.block.review',
  input: 'session.block.input',
  production: 'session.block.production',
};

function isRationale(value: string): value is SessionRationaleCode {
  switch (value) {
    case 'due_review':
    case 'weak_skill':
    case 'new_concept':
    case 'production_practice':
    case 'fallback_foundation':
    case 'error_drill':
    case 'topic_practice':
    case 'exam':
    case 'level_check':
      return true;
    default:
      return false;
  }
}

const RATIONALE_LABELS: Record<SessionRationaleCode, TranslationKey> = {
  due_review: 'session.rationale.due_review',
  weak_skill: 'session.rationale.weak_skill',
  new_concept: 'session.rationale.new_concept',
  production_practice: 'session.rationale.production_practice',
  fallback_foundation: 'session.rationale.fallback_foundation',
  error_drill: 'session.rationale.error_drill',
  topic_practice: 'session.rationale.topic_practice',
  exam: 'session.rationale.exam',
  level_check: 'session.rationale.level_check',
};

export default function SessionScreen() {
  const { t } = useProfile();
  const params = useLocalSearchParams<{ exam?: string; practice?: string; topics?: string }>();
  const examLevel = isExamLevel(params.exam) ? params.exam : null;
  const topicPractice = params.practice === 'topic' && params.topics ? params.topics : null;
  const practising = topicPractice !== null || params.practice === 'errors';
  const session = useSession(examLevel, practising ? { topics: topicPractice } : null);
  const lesson = lessonForTopic(useTheory() ?? [], topicPractice?.split(',')[0] ?? '');
  const skill = session.session?.current?.item.skill;
  // The topic of a question would give its answer away: only a rule chosen by the learner is named.
  const title = examLevel
    ? t('exam.screenTitle', { level: examLevel })
    : topicPractice
      ? (lesson?.title ?? t('theory.practice'))
      : practising
        ? t('screen.errors')
        : t(
            session.session?.status === 'completed'
              ? 'screen.done'
              : skill
                ? SKILL_TITLES[skill]
                : 'session.title',
          );
  const completedSessionId = useRef<string | null>(null);

  useEffect(() => {
    const value = session.session;
    if (!value) return;
    if (value.status !== 'completed' && value.current) return;
    if (completedSessionId.current === value.id) return;
    completedSessionId.current = value.id;
    void trackEvent('session_completed', {
      kind: value.mode ?? 'lesson',
      items: value.total,
    });
  }, [session.session]);

  if (session.loading) {
    return (
      <Screen title={title}>
        <StateCard variant="loading" message={t('session.loading')} />
      </Screen>
    );
  }

  if (session.errorCode === 'no_errors' || session.errorCode === 'no_items') {
    return (
      <Screen title={title}>
        <StateCard
          message={t(topicPractice ? 'theory.noExercises' : 'errorPractice.empty')}
          actionLabel={t('phrases.back')}
          onAction={() => router.replace('/(tabs)/practice')}
        />
      </Screen>
    );
  }

  if (session.error && !session.session) {
    return (
      <Screen title={title}>
        <StateCard
          variant="error"
          message={t('session.error')}
          actionLabel={t('common.retry')}
          onAction={session.reload}
        />
      </Screen>
    );
  }

  if (!session.session) {
    return (
      <Screen title={title}>
        <StateCard message={t('session.empty')} />
      </Screen>
    );
  }

  if (!session.session.current && session.session.status === 'completed') {
    return (
      <Screen title={title}>
        {examLevel && session.results.answers.length > 0 ? (
          <ExamReportCard report={examReport(session.results.answers)} />
        ) : null}
        <SessionSummaryCard
          exam={examLevel !== null}
          results={session.results}
          promotedTo={session.promotedTo}
          total={session.session.total}
          onAnother={session.reload}
          onTalk={() => router.replace('/(tabs)/talk')}
          onDone={() => router.replace('/(tabs)')}
        />
      </Screen>
    );
  }

  if (!session.session.current) {
    return (
      <Screen title={title}>
        <Card>
          <Text style={styles.body}>{t('session.empty')}</Text>
        </Card>
      </Screen>
    );
  }

  const current = session.session.current;
  const rationale = isRationale(current.rationale)
    ? t(RATIONALE_LABELS[current.rationale])
    : current.rationale;
  const eyebrow = examLevel ? rationale : `${t(BLOCK_LABELS[current.block])} · ${rationale}`;

  return (
    <Screen
      title={title}
      close={{ label: t('session.exit'), onPress: () => router.replace('/(tabs)') }}
      revealEnd={session.feedback !== null && session.production === null}
    >
      <SessionExerciseCard
        item={current.item}
        playback={current.playback}
        progress={{ answered: session.session.answered, target: session.session.total }}
        eyebrow={eyebrow}
        selected={session.selected}
        feedback={session.feedback}
        production={session.production}
        assisted={examLevel === null}
        busy={session.busy}
        error={session.error}
        errorCode={session.errorCode}
        phraseSaved={session.phraseSaved}
        onChoose={(answer) => void session.choose(answer)}
        onSkip={() => void session.skip()}
        onSavePhrase={(text) => void session.saveCurrentPhrase(text, current.itemId)}
        onAdvance={session.advance}
      />
      {session.feedback ? (
        <ReportProblem key={current.id} targetType="exercise" targetId={current.itemId} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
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
});
