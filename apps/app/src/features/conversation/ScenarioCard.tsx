import Ionicons from '@expo/vector-icons/Ionicons';
import type { ConversationScenarioView } from '@loqua/core';
import { colors, layout, spacing, typography, type TranslationKey } from '@loqua/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { useProfile } from '../../providers/ProfileProvider';
import { topicLabelKey } from './topics';

const REGISTER_LABELS: Record<ConversationScenarioView['register'], TranslationKey> = {
  casual: 'talk.register.casual',
  neutral: 'talk.register.neutral',
  formal: 'talk.register.formal',
};
const VISIBLE_PHRASES = 3;

export interface ScenarioCardProps {
  readonly scenario: ConversationScenarioView;
  readonly disabled: boolean;
  onStart(scenarioId: string): void;
}

/** Title and level at a glance; a tap opens what the situation is about and its start button. */
export function ScenarioCard({ scenario, disabled, onStart }: ScenarioCardProps) {
  const { t } = useProfile();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <Pressable
        testID="scenario-open"
        accessibilityRole="button"
        accessibilityLabel={scenario.title}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen((current) => !current)}
        style={styles.header}
      >
        <View style={styles.headerText}>
          <Text style={styles.title}>{scenario.title}</Text>
          <Text style={styles.meta}>
            {scenario.level} · {t(topicLabelKey(scenario.topic))} ·{' '}
            {t(REGISTER_LABELS[scenario.register])}
          </Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
      </Pressable>
      {open ? (
        <>
          <Text style={styles.body}>{scenario.setting}</Text>
          <Text style={styles.body}>
            {t('talk.goal')}: {scenario.goal}
          </Text>
          <View style={styles.phrases}>
            <Text style={styles.meta}>{t('talk.phrases')}</Text>
            {scenario.targetPhrases.slice(0, VISIBLE_PHRASES).map((phrase) => (
              <Text key={phrase} style={styles.phrase}>
                “{phrase}”
              </Text>
            ))}
          </View>
          <Button
            testID="scenario-start"
            icon="chatbubbles-outline"
            label={t('talk.start')}
            onPress={() => onStart(scenario.id)}
            disabled={disabled}
          />
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.minTouchTarget,
  },
  headerText: { flex: 1, gap: spacing.xxs },
  title: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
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
  },
  phrase: {
    color: colors.primary,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  phrases: { gap: spacing.xs },
});
