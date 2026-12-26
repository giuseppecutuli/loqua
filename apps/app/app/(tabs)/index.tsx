import Ionicons from '@expo/vector-icons/Ionicons';
import { lessonForTopic, sessionSizeFor, type SkillDomain } from '@loqua/core';
import { colors, radii, spacing, typography, type TranslationKey } from '@loqua/ui';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { Chip } from '../../src/components/Chip';
import { NavRow } from '../../src/components/NavRow';
import { ProgressBar } from '../../src/components/ProgressBar';
import { Screen } from '../../src/components/Screen';
import { NotificationBanner } from '../../src/features/notifications/NotificationBanner';
import { openErrorPractice } from '../../src/features/session/navigation';
import { openTheoryLesson } from '../../src/features/theory/navigation';
import { useTheory } from '../../src/features/theory/useTheory';
import { useToday } from '../../src/features/today/useToday';
import { WordsCard } from '../../src/features/words/WordsCard';
import { GOAL_LABELS, QUEST_LABELS } from '../../src/lib/labels';
import { useProfile } from '../../src/providers/ProfileProvider';

const LESSON_MINUTES = [5, 10, 20] as const;
const DEFAULT_MINUTES = 20;

const SKILL_KEYS: Record<SkillDomain, TranslationKey> = {
  grammar: 'progress.skill.grammar',
  vocabulary: 'progress.skill.vocabulary',
  listening: 'progress.skill.listening',
  speaking: 'progress.skill.speaking',
  reading: 'progress.skill.reading',
  writing: 'progress.skill.writing',
  pragmatics: 'progress.skill.pragmatics',
};

function greeting(hour: number): TranslationKey {
  if (hour >= 5 && hour < 13) return 'screen.morning';
  return hour >= 13 && hour < 18 ? 'screen.afternoon' : 'screen.evening';
}

export default function TodayScreen() {
  const { t, profile } = useProfile();
  const { gamification, planDay, focusReason, difficulty, busy, error, start } = useToday();
  const lesson = lessonForTopic(useTheory() ?? [], difficulty?.topic ?? '');
  const daily = profile?.dailyMinutes ?? DEFAULT_MINUTES;
  const [chosen, setChosen] = useState<number | null>(null);
  const minutes = chosen ?? daily;
  const lengths = [...new Set([...LESSON_MINUTES, daily])].sort((left, right) => left - right);

  async function onStart() {
    if (await start(minutes)) {
      router.push('/session');
    }
  }

  const quests = gamification ? [...gamification.quests, gamification.weeklyMission] : [];

  return (
    <Screen
      title={t(greeting(new Date().getHours()))}
      subtitle={t.formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}
    >
      <View style={styles.hero} testID="today-hero">
        {planDay ? (
          <>
            <Text style={styles.heroTitle}>
              {t('today.focus', { skill: t(SKILL_KEYS[planDay.focusSkill]) })}
            </Text>
            <Text style={styles.heroBody}>
              {t('today.questions', { count: sessionSizeFor(minutes) })}
            </Text>
            {focusReason === 'weak' ? (
              <Text style={styles.heroMuted}>{t('today.reason.weak')}</Text>
            ) : null}
            <View style={styles.heroMeta}>
              {lengths.map((count) => (
                <Chip
                  key={count}
                  testID={`today-minutes-${count}`}
                  label={t('common.minutes', { count })}
                  onPrimary
                  selected={count === minutes}
                  onPress={() => setChosen(count)}
                />
              ))}
            </View>
          </>
        ) : (
          <Text style={styles.heroBody}>{t('today.empty')}</Text>
        )}
        {profile?.goal ? (
          <Text style={styles.heroMuted}>{t(GOAL_LABELS[profile.goal])}</Text>
        ) : null}
        {error ? <Text style={styles.heroError}>{t('session.error')}</Text> : null}
        <Button
          label={t('today.cta')}
          variant="secondary"
          onPress={() => void onStart()}
          disabled={busy}
          testID="today-start"
        />
      </View>

      {gamification ? (
        <View style={styles.stats}>
          <StatTile
            icon="flame"
            color={colors.accent}
            label={t('today.streak', { days: gamification.streak.current })}
          />
          <StatTile
            icon="trophy"
            color={colors.primary}
            label={t('today.level', { level: gamification.level })}
          />
          <StatTile
            icon="flash"
            color={colors.warning}
            label={t('today.xp', { xp: gamification.xpToday })}
          />
        </View>
      ) : null}

      {difficulty ? (
        <NavRow
          testID="today-difficulty"
          icon="refresh-outline"
          title={t('today.difficulty', { topic: lesson?.title ?? difficulty.title ?? '' })}
          description={t(
            difficulty.stage === 'practising' ? 'progress.error.practising' : 'today.difficulty.hint',
            { done: difficulty.correctDays, needed: difficulty.neededDays, count: difficulty.count },
          )}
          onPress={() => (lesson ? openTheoryLesson(lesson.id) : openErrorPractice())}
        />
      ) : null}

      <WordsCard />

      <NotificationBanner />

      {quests.length > 0 ? (
        <Card>
          <Text style={styles.title}>{t('today.quests')}</Text>
          {quests.map((quest) => {
            const label = t(QUEST_LABELS[quest.id] ?? 'gamification.quest.streak');
            return (
              <View key={quest.id} style={styles.quest}>
                <View style={styles.questRow}>
                  <Ionicons
                    name={quest.completed ? 'checkmark-circle' : 'ellipse-outline'}
                    size={18}
                    color={quest.completed ? colors.success : colors.textMuted}
                  />
                  <Text style={styles.questLabel}>{label}</Text>
                  <Text style={styles.meta}>
                    {Math.min(quest.progress, quest.target)}/{quest.target}
                  </Text>
                </View>
                <ProgressBar
                  value={quest.progress}
                  max={quest.target}
                  label={label}
                  color={quest.completed ? colors.success : colors.primary}
                />
              </View>
            );
          })}
        </Card>
      ) : null}
    </Screen>
  );
}

function StatTile({
  icon,
  color,
  label,
}: {
  readonly icon: ComponentProps<typeof Ionicons>['name'];
  readonly color: string;
  readonly label: string;
}) {
  return (
    <View style={styles.tile}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  heroTitle: {
    color: colors.primaryContrast,
    fontSize: typography.title.fontSize,
    lineHeight: typography.title.lineHeight,
    fontWeight: typography.title.fontWeight,
  },
  heroBody: {
    color: colors.primaryContrast,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  heroMuted: {
    color: colors.primaryContrast,
    opacity: 0.8,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
  heroError: {
    color: colors.primaryContrast,
    fontSize: typography.body.fontSize,
    fontWeight: '600',
  },
  heroMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileLabel: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '600',
    textAlign: 'center',
  },
  title: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    fontWeight: typography.subtitle.fontWeight,
  },
  quest: {
    gap: spacing.xs,
  },
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  questLabel: {
    flex: 1,
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
});
