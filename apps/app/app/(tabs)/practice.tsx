import { router } from 'expo-router';

import { NavRow } from '../../src/components/NavRow';
import { Screen } from '../../src/components/Screen';
import { Section } from '../../src/components/Section';
import { openTitle } from '../../src/features/media/navigation';
import { MEDIA_KIND_ICONS } from '../../src/features/media/presentation';
import { useStartedTitles } from '../../src/features/media/useStartedTitles';
import { usePhrases } from '../../src/features/phrases/usePhrases';
import { openErrorPractice } from '../../src/features/session/navigation';
import { useProfile } from '../../src/providers/ProfileProvider';

/** An index: every row says what it is for and opens its own page. */
export default function PracticeScreen() {
  const { t } = useProfile();
  const { due } = usePhrases();
  const current = useStartedTitles()[0];

  return (
    <Screen title={t('screen.practice')} subtitle={t('practice.subtitle')}>
      <Section title={t('practice.group.exercises')}>
        <NavRow
          testID="errors-start"
          icon="refresh-outline"
          title={t('errorPractice.title')}
          description={t('errorPractice.intro')}
          onPress={openErrorPractice}
        />
        <NavRow
          testID="practice-theory"
          icon="bulb-outline"
          title={t('theory.title')}
          description={t('theory.about')}
          onPress={() => router.push('/theory')}
        />
        <NavRow
          testID="practice-phrases"
          icon="bookmark-outline"
          title={t('practice.phrases.title')}
          description={t('practice.phrases.about')}
          badge={due > 0 ? t('practice.phrases.due', { count: due }) : undefined}
          onPress={() => router.push('/saved')}
        />
        <NavRow
          testID="practice-exam"
          icon="school-outline"
          title={t('exam.title')}
          description={t('exam.about')}
          onPress={() => router.push('/exam')}
        />
      </Section>

      <Section title={t('practice.group.library')}>
        {current ? (
          <NavRow
            testID="practice-continue"
            icon={MEDIA_KIND_ICONS[current.kind]}
            title={t('practice.media.continue', { title: current.title })}
            description={t('practice.media.continueHint')}
            onPress={() => openTitle(current.mediaId)}
          />
        ) : null}
        <NavRow
          testID="practice-library"
          icon="library-outline"
          title={t('practice.media.section')}
          description={t('practice.media.about')}
          onPress={() => router.push('/library')}
        />
      </Section>
    </Screen>
  );
}
