import Ionicons from '@expo/vector-icons/Ionicons';
import {
  type CefrLevel,
  nextQuest,
  sessionEncouragement,
  splitPassage,
  type GamificationSnapshot,
  type SessionEncouragement,
} from '@loqua/core';
import { colors, radii, spacing, typography, type TranslationKey } from '@loqua/ui';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ProgressBar } from '../../components/ProgressBar';
import { QUEST_LABELS } from '../../lib/labels';
import { useProfile } from '../../providers/ProfileProvider';
import { fetchGamification } from '../progress/api';
import { TheoryLink } from '../theory/TheoryLink';
import type { SessionResults } from './useSession';

const ENCOURAGEMENT_KEYS: Record<SessionEncouragement, TranslationKey> = {
  perfect: 'session.summary.perfect',
  great: 'session.summary.great',
  keep_going: 'session.summary.keepGoing',
};

export interface SessionSummaryCardProps {
  readonly results: SessionResults;
  readonly total: number;
  readonly exam?: boolean;
  readonly promotedTo?: CefrLevel | null;
  onAnother(): void;
  onTalk(): void;
  onDone(): void;
}

export function SessionSummaryCard({
  results,
  total,
  exam = false,
  promotedTo = null,
  onAnother,
  onTalk,
  onDone,
}: SessionSummaryCardProps) {
  const { t } = useProfile();
  const [gamification, setGamification] = useState<GamificationSnapshot | null>(null);

  useEffect(() => {
    let active = true;
    fetchGamification()
      .then((snapshot) => {
        if (active) setGamification(snapshot);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // A resumed session only knows the answers given on this screen; fall back to the total.
  const answered = exam ? total : results.answered > 0 ? results.answered : total;
  const correct = exam || results.answered > 0 ? results.correct : total;
  const encouragement = sessionEncouragement(correct, answered);
  const goal = gamification
    ? nextQuest([...gamification.quests, gamification.weeklyMission])
    : null;

  return (
    <View style={styles.stack}>
      <View style={styles.hero}>
        <Ionicons
          name={encouragement === 'perfect' ? 'trophy' : 'sparkles'}
          size={32}
          color={colors.primaryContrast}
        />
        <Text style={styles.heroTitle}>{t(exam ? 'exam.done' : 'session.summary.title')}</Text>
        <Text style={styles.score}>{t('session.summary.score', { correct, total: answered })}</Text>
        {exam ? null : <Text style={styles.heroBody}>{t(ENCOURAGEMENT_KEYS[encouragement])}</Text>}
        {promotedTo ? (
          <Text style={styles.heroBody}>{t('session.summary.promoted', { level: promotedTo })}</Text>
        ) : null}
        {gamification ? (
          <View style={styles.heroStats}>
            <Text style={styles.heroStat}>{t('today.xp', { xp: gamification.xpToday })}</Text>
            <Text style={styles.heroStat}>
              {t('today.streak', { days: gamification.streak.current })}
            </Text>
          </View>
        ) : null}
      </View>

      <Card>
        {gamification ? (
          <Text style={styles.sectionTitle}>{t('session.summary.nextGoal')}</Text>
        ) : null}
        {goal ? (
          <View style={styles.goal}>
            <View style={styles.goalRow}>
              <Text style={styles.body}>
                {t(QUEST_LABELS[goal.id] ?? 'gamification.quest.streak')}
              </Text>
              <Text style={styles.muted}>
                {goal.progress}/{goal.target}
              </Text>
            </View>
            <ProgressBar
              value={goal.progress}
              max={goal.target}
              label={t(QUEST_LABELS[goal.id] ?? 'gamification.quest.streak')}
            />
          </View>
        ) : gamification ? (
          <Text style={styles.body}>{t('session.summary.allGoals')}</Text>
        ) : null}
        <View style={styles.actions}>
          <Button
            label={t(exam ? 'exam.another' : 'session.summary.another')}
            onPress={onAnother}
          />
          <Button label={t('session.summary.talk')} variant="secondary" onPress={onTalk} />
          <Button label={t('session.backToday')} variant="ghost" onPress={onDone} />
        </View>
      </Card>

      {results.missed.length > 0 ? (
        <Card>
          <Text style={styles.sectionTitle}>{t('session.summary.review')}</Text>
          <Text style={styles.muted}>{t('session.summary.reviewHint')}</Text>
          {results.missed.map((item, index) => (
            <View key={`${item.prompt}-${index}`} style={styles.missed}>
              <Text style={styles.body}>{splitPassage(item.prompt).question}</Text>
              <Text style={styles.answer}>
                {t('session.summary.correctAnswer', { answer: item.answer })}
              </Text>
              <Text style={styles.muted}>{item.explanation}</Text>
              <TheoryLink topic={item.conceptId} />
            </View>
          ))}
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.lg,
  },
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  heroTitle: {
    color: colors.primaryContrast,
    fontSize: typography.title.fontSize,
    lineHeight: typography.title.lineHeight,
    fontWeight: typography.title.fontWeight,
  },
  score: {
    color: colors.primaryContrast,
    fontSize: typography.display.fontSize,
    lineHeight: typography.display.lineHeight,
    fontWeight: typography.display.fontWeight,
  },
  heroBody: {
    color: colors.primaryContrast,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  heroStats: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.xs,
  },
  heroStat: {
    color: colors.primaryContrast,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '600',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
    marginBottom: spacing.sm,
  },
  goal: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  goalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  missed: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  body: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    flexShrink: 1,
  },
  answer: {
    color: colors.success,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
  },
  muted: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
});
