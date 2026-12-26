import {
  CEFR_LEVELS,
  THEORY_AREAS,
  lessonsForErrors,
  type ErrorTopic,
  type TheoryArea,
  type TheoryLesson,
} from '@loqua/core';
import type { TranslationKey } from '@loqua/ui';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState, type ComponentProps } from 'react';

import { NavRow } from '../src/components/NavRow';
import { Screen } from '../src/components/Screen';
import { Section } from '../src/components/Section';
import { StateCard } from '../src/components/StateCard';
import { fetchInsights } from '../src/features/progress/api';
import { openTheoryLesson } from '../src/features/theory/navigation';
import { useTheory } from '../src/features/theory/useTheory';
import { leaveTo } from '../src/lib/navigation';
import { useProfile } from '../src/providers/ProfileProvider';

const AREAS: Record<
  TheoryArea,
  { readonly icon: ComponentProps<typeof NavRow>['icon']; readonly label: TranslationKey }
> = {
  grammar: { icon: 'construct-outline', label: 'theory.area.grammar' },
  words: { icon: 'text-outline', label: 'theory.area.words' },
  conversation: { icon: 'chatbubbles-outline', label: 'theory.area.conversation' },
  skills: { icon: 'headset-outline', label: 'theory.area.skills' },
};

/** The rules worth reading now come first: those behind the learner's own mistakes. */
export default function TheoryScreen() {
  const { t } = useProfile();
  const lessons = useTheory();
  const [errors, setErrors] = useState<readonly ErrorTopic[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void fetchInsights()
        .then(({ errorTopics = [] }) => {
          if (active) setErrors(errorTopics);
        })
        // The lessons are in the app: without a connection only the personal list is missing.
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, []),
  );

  const personal = lessonsForErrors(lessons ?? [], errors);
  const byLevel = [...(lessons ?? [])].sort(
    (left, right) => CEFR_LEVELS.indexOf(left.level) - CEFR_LEVELS.indexOf(right.level),
  );
  const row = (lesson: TheoryLesson, testID: string) => (
    <NavRow
      key={lesson.id}
      testID={testID}
      icon={AREAS[lesson.area].icon}
      title={lesson.title}
      badge={lesson.level}
      onPress={() => openTheoryLesson(lesson.id)}
    />
  );

  return (
    <Screen
      title={t('screen.theory')}
      subtitle={t('theory.subtitle')}
      close={{ label: t('common.back'), onPress: () => leaveTo('/practice') }}
    >
      {lessons === null ? <StateCard variant="loading" message={t('common.loading')} /> : null}
      {lessons?.length === 0 ? <StateCard message={t('theory.missing')} /> : null}
      {personal.length > 0 ? (
        <Section title={t('theory.forYou')}>
          {personal.map((lesson) => row(lesson, 'theory-for-you'))}
        </Section>
      ) : null}
      {byLevel.length > 0
        ? THEORY_AREAS.map((area) => (
            <Section key={area} title={t(AREAS[area].label)}>
              {byLevel
                .filter((lesson) => lesson.area === area)
                .map((lesson) => row(lesson, `theory-${lesson.id}`))}
            </Section>
          ))
        : null}
    </Screen>
  );
}
