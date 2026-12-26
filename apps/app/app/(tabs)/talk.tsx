import { router } from 'expo-router';

import { NavRow } from '../../src/components/NavRow';
import { Screen } from '../../src/components/Screen';
import { Section } from '../../src/components/Section';
import { ScenarioList } from '../../src/features/conversation/ScenarioList';
import { topicIcon, topicLabelKey } from '../../src/features/conversation/topics';
import { useTalk } from '../../src/features/conversation/useTalk';
import { useProfile } from '../../src/providers/ProfileProvider';

/** Few enough that the topics below stay within reach. */
const SUGGESTIONS_SHOWN = 4;

/** Today's suggestions first; the whole bank is one tap away, one page per topic. */
export default function TalkScreen() {
  const { t } = useProfile();
  const talk = useTalk();
  return (
    <Screen title={t('screen.talk')} subtitle={t('talk.subtitle')}>
      <Section title={t('talk.forYou')} hint={t('talk.forYouHint')}>
        <ScenarioList talk={talk} firstShown={SUGGESTIONS_SHOWN} />
      </Section>
      {talk.topics.length > 0 ? (
        <Section title={t('talk.browse')}>
          {talk.topics.map(({ topic }) => (
            <NavRow
              key={topic}
              testID={`topic-${topic}`}
              icon={topicIcon(topic)}
              title={t(topicLabelKey(topic))}
              onPress={() => router.push({ pathname: '/scenarios', params: { topic } })}
            />
          ))}
        </Section>
      ) : null}
    </Screen>
  );
}
