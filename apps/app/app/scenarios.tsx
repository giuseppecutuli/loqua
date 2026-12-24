import { spacing } from '@loqua/ui';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Chip } from '../src/components/Chip';
import { Screen } from '../src/components/Screen';
import { ScenarioList } from '../src/features/conversation/ScenarioList';
import { topicLabelKey } from '../src/features/conversation/topics';
import { useTalk } from '../src/features/conversation/useTalk';
import { leaveTo } from '../src/lib/navigation';
import { useProfile } from '../src/providers/ProfileProvider';

/** Every situation of one topic, starting from the learner's level. */
export default function ScenariosScreen() {
  const { t, profile } = useProfile();
  const { topic } = useLocalSearchParams<{ topic: string }>();
  const talk = useTalk({
    topic,
    ...(profile?.proficiencyEstimate ? { level: profile.proficiencyEstimate } : {}),
  });
  const { level: selected } = talk.filter;

  return (
    <Screen
      title={t(topicLabelKey(topic))}
      subtitle={talk.loading ? undefined : t('talk.count', { count: talk.total })}
      close={{ label: t('talk.leave'), onPress: () => leaveTo('/talk') }}
    >
      <View style={styles.levels}>
        <Chip
          label={t('talk.filter.all')}
          selected={!selected}
          onPress={() => talk.setFilter({ topic })}
        />
        {talk.levels.map(({ level }) => (
          <Chip
            key={level}
            testID={`scenarios-level-${level}`}
            label={level}
            selected={selected === level}
            onPress={() => talk.setFilter({ topic, level })}
          />
        ))}
      </View>
      <ScenarioList talk={talk} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  levels: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
