import { colors, typography } from '@loqua/ui';
import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { Screen } from '../../src/components/Screen';
import { StateCard } from '../../src/components/StateCard';
import { ScenarioCard } from '../../src/features/conversation/ScenarioCard';
import { ScenarioFilters } from '../../src/features/conversation/ScenarioFilters';
import { useTalk } from '../../src/features/conversation/useTalk';
import { useProfile } from '../../src/providers/ProfileProvider';

export default function TalkScreen() {
  const { t, aiAllowed, grant, hydrated } = useProfile();
  const talk = useTalk();
  const { loading, error, scenarios, mode, total, starting } = talk;

  async function onStart(scenarioId: string) {
    const conversationId = await talk.start(scenarioId);
    if (conversationId) {
      router.push({ pathname: '/conversation', params: { id: conversationId } });
    }
  }

  return (
    <Screen title={t('talk.title')}>
      {hydrated && !loading && !aiAllowed ? (
        <Card>
          <Text style={styles.body}>{t('talk.consentAi')}</Text>
          <Button
            label={t('talk.grantAi')}
            variant="secondary"
            onPress={() => void grant('ai_processing')}
          />
        </Card>
      ) : null}

      {talk.levels.length > 0 ? (
        <ScenarioFilters
          t={t}
          filter={talk.filter}
          levels={talk.levels}
          topics={talk.topics}
          onChange={talk.setFilter}
        />
      ) : null}

      {loading ? <StateCard variant="loading" message={t('talk.loading')} /> : null}

      {error ? (
        <StateCard
          variant="error"
          message={t('talk.error')}
          actionLabel={t('common.retry')}
          onAction={talk.reload}
        />
      ) : null}

      {!loading && !error && scenarios.length === 0 ? (
        <StateCard message={t('talk.empty')} />
      ) : null}

      {!loading && !error && scenarios.length > 0 ? (
        <>
          <Text style={styles.title}>
            {mode === 'recommended' ? t('talk.forYou') : t('talk.browse')}
          </Text>
          <Text style={styles.meta}>
            {mode === 'recommended' ? t('talk.forYouHint') : t('talk.count', { count: total })}
          </Text>
        </>
      ) : null}

      {!loading && !error
        ? scenarios.map((scenario) => (
            <ScenarioCard
              key={scenario.id}
              scenario={scenario}
              t={t}
              disabled={!aiAllowed || starting !== null}
              onStart={(id) => void onStart(id)}
            />
          ))
        : null}

      {!loading && !error && talk.hasMore ? (
        <Button
          label={t('talk.more')}
          variant="secondary"
          onPress={talk.loadMore}
          disabled={talk.loadingMore}
        />
      ) : null}

      {talk.startError ? <Text style={styles.error}>{t('talk.error')}</Text> : null}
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
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
  error: {
    color: colors.danger,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
});
