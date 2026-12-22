import type { ConversationScenarioView } from '@loqua/core';
import { colors, spacing, typography, type TranslationKey, type Translator } from '@loqua/ui';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { topicLabelKey } from './topics';

const REGISTER_LABELS: Record<ConversationScenarioView['register'], TranslationKey> = {
  casual: 'talk.register.casual',
  neutral: 'talk.register.neutral',
  formal: 'talk.register.formal',
};

export interface ScenarioCardProps {
  readonly scenario: ConversationScenarioView;
  readonly t: Translator;
  readonly disabled: boolean;
  onStart(scenarioId: string): void;
}

export function ScenarioCard({ scenario, t, disabled, onStart }: ScenarioCardProps) {
  return (
    <Card>
      <Text style={styles.title}>{scenario.title}</Text>
      <Text style={styles.meta}>
        {t('talk.level')}: {scenario.level} · {t(topicLabelKey(scenario.topic))} ·{' '}
        {t(REGISTER_LABELS[scenario.register])}
      </Text>
      <Text style={styles.body}>{scenario.setting}</Text>
      <Text style={styles.meta}>
        {t('talk.goal')}: {scenario.goal}
      </Text>
      <View style={styles.phrases}>
        {scenario.targetPhrases.slice(0, 3).map((phrase) => (
          <Text key={phrase} style={styles.phrase}>
            “{phrase}”
          </Text>
        ))}
      </View>
      <Button label={t('talk.start')} onPress={() => onStart(scenario.id)} disabled={disabled} />
    </Card>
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
  phrases: {
    gap: spacing.xs,
  },
});
