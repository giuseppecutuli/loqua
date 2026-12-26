import { lessonForTopic } from '@loqua/core';

import { Button } from '../../components/Button';
import { useProfile } from '../../providers/ProfileProvider';
import { openTheoryLesson } from './navigation';
import { useTheory } from './useTheory';

export interface TheoryLinkProps {
  /** A concept or a rule. Nothing is shown when no lesson explains it. */
  readonly topic: string;
  /** During a session the lesson is only read: practising would leave the one under way. */
  readonly readOnly?: boolean;
}

export function TheoryLink({ topic, readOnly = false }: TheoryLinkProps) {
  const { t } = useProfile();
  const lesson = lessonForTopic(useTheory() ?? [], topic);
  if (!lesson) return null;
  return (
    <Button
      testID="theory-link"
      label={t('theory.link', { title: lesson.title })}
      variant="ghost"
      onPress={() => openTheoryLesson(lesson.id, readOnly)}
    />
  );
}
