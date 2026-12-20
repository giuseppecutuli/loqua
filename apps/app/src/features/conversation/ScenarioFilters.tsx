import type { CefrLevel, ConversationScenarioList } from '@loqua/core';
import { spacing, type Translator } from '@loqua/ui';
import { ScrollView, StyleSheet } from 'react-native';

import { Chip } from '../../components/Chip';
import type { ScenarioFilter } from './api';
import { topicLabelKey } from './topics';

export interface ScenarioFiltersProps {
  readonly t: Translator;
  readonly filter: ScenarioFilter;
  readonly levels: ConversationScenarioList['levels'];
  readonly topics: ConversationScenarioList['topics'];
  onChange(filter: ScenarioFilter): void;
}

/** Level and topic chips; picking neither returns to today's suggestions. */
export function ScenarioFilters({ t, filter, levels, topics, onChange }: ScenarioFiltersProps) {
  const setLevel = (level: CefrLevel | undefined) =>
    onChange({ ...(level ? { level } : {}), ...(filter.topic ? { topic: filter.topic } : {}) });
  const setTopic = (topic: string | undefined) =>
    onChange({ ...(filter.level ? { level: filter.level } : {}), ...(topic ? { topic } : {}) });

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        <Chip
          label={t('talk.filter.all')}
          selected={!filter.level}
          onPress={() => setLevel(undefined)}
        />
        {levels.map((entry) => (
          <Chip
            key={entry.level}
            label={entry.level}
            selected={filter.level === entry.level}
            onPress={() => setLevel(filter.level === entry.level ? undefined : entry.level)}
          />
        ))}
      </ScrollView>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        <Chip
          label={t('talk.filter.allTopics')}
          selected={!filter.topic}
          onPress={() => setTopic(undefined)}
        />
        {topics.map((entry) => (
          <Chip
            key={entry.topic}
            label={t(topicLabelKey(entry.topic))}
            selected={filter.topic === entry.topic}
            onPress={() => setTopic(filter.topic === entry.topic ? undefined : entry.topic)}
          />
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
