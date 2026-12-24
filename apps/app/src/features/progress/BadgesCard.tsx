import Ionicons from '@expo/vector-icons/Ionicons';
import type { GamificationBadge } from '@loqua/core';
import { colors, spacing, typography, type TranslationKey } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { useProfile } from '../../providers/ProfileProvider';

const LABELS: Readonly<Record<string, TranslationKey>> = {
  'first-step': 'gamification.badge.firstStep',
  'streak-3': 'gamification.badge.streak3',
  'streak-7': 'gamification.badge.streak7',
  'xp-500': 'gamification.badge.xp500',
  'conversation-1': 'gamification.badge.conversation1',
};

export function BadgesCard({ badges }: { readonly badges: readonly GamificationBadge[] }) {
  const { t } = useProfile();
  const earned = badges.filter((badge) => badge.earned).length;
  return (
    <Card testID="badges">
      <View style={styles.row}>
        <Text style={styles.title}>{t('progress.badges')}</Text>
        <Text style={styles.meta}>
          {t('progress.badges.count', { earned, total: badges.length })}
        </Text>
      </View>
      {badges.map((badge) => {
        const key = LABELS[badge.id];
        if (!key) return null;
        const state = t(badge.earned ? 'progress.badges.earned' : 'progress.badges.locked');
        return (
          <View
            key={badge.id}
            style={styles.badge}
            accessible
            accessibilityLabel={`${t(key)}: ${state}`}
          >
            <Ionicons
              name={badge.earned ? 'ribbon' : 'lock-closed-outline'}
              size={20}
              color={badge.earned ? colors.accent : colors.textMuted}
            />
            <Text style={badge.earned ? styles.earned : styles.locked}>{t(key)}</Text>
          </View>
        );
      })}
    </Card>
  );
}

const label = {
  fontSize: typography.body.fontSize,
  lineHeight: typography.body.lineHeight,
  flexShrink: 1,
} as const;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
  earned: { ...label, color: colors.text, fontWeight: '600' },
  locked: { ...label, color: colors.textMuted },
});
