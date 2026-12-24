import { colors, typography } from '@loqua/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { StateCard } from '../../components/StateCard';
import { useProfile } from '../../providers/ProfileProvider';
import { ScenarioCard } from './ScenarioCard';
import type { TalkController } from './useTalk';

export interface ScenarioListProps {
  readonly talk: TalkController;
  /** Shows only this many until the learner asks for the rest. */
  readonly firstShown?: number;
}

/** The situations of the current list with every state around them, shared by both Talk pages. */
export function ScenarioList({ talk, firstShown }: ScenarioListProps) {
  const { t, aiAllowed, grant, hydrated } = useProfile();

  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? talk.scenarios : talk.scenarios.slice(0, firstShown);
  const collapsed = visible.length < talk.scenarios.length;

  async function onStart(scenarioId: string) {
    const conversationId = await talk.start(scenarioId);
    if (conversationId) router.push({ pathname: '/conversation', params: { id: conversationId } });
  }

  if (talk.loading) return <StateCard variant="loading" message={t('talk.loadingList')} />;
  if (talk.error) {
    return (
      <StateCard
        variant="error"
        message={t('talk.listError')}
        actionLabel={t('common.retry')}
        onAction={talk.reload}
      />
    );
  }
  if (talk.scenarios.length === 0) {
    return <StateCard message={t(talk.mode === 'browse' ? 'talk.noneAtLevel' : 'talk.empty')} />;
  }
  return (
    <>
      {hydrated && !aiAllowed ? (
        <Card>
          <Text style={styles.body}>{t('talk.consentAi')}</Text>
          <Button
            label={t('talk.grantAi')}
            variant="secondary"
            onPress={() => void grant('ai_processing')}
          />
        </Card>
      ) : null}
      {talk.startError ? <Text style={styles.error}>{t('talk.error')}</Text> : null}
      {visible.map((scenario) => (
        <ScenarioCard
          key={scenario.id}
          scenario={scenario}
          disabled={!aiAllowed || talk.starting !== null}
          onStart={(id) => void onStart(id)}
        />
      ))}
      {collapsed || talk.hasMore ? (
        <Button
          label={t('talk.more')}
          variant="secondary"
          onPress={collapsed ? () => setExpanded(true) : talk.loadMore}
          disabled={talk.loadingMore}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  body: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  error: {
    color: colors.danger,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
});
