import { spacing, type TranslationKey } from '@loqua/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { Section } from '../../components/Section';
import { useProfile } from '../../providers/ProfileProvider';
import { GuideList } from './GuideList';
import type { MediaGuideView } from './types';

const STEPS = ['before', 'during', 'after'] as const;
type Step = (typeof STEPS)[number];

const STEP_LABELS: Record<Step, TranslationKey> = {
  before: 'practice.media.guide.before',
  during: 'practice.media.guide.during',
  after: 'practice.media.guide.after',
};

/** One moment at a time: the whole guide at once is a wall of text. */
export function TitleGuideCard({ guide }: { readonly guide: MediaGuideView }) {
  const { t } = useProfile();
  const [step, setStep] = useState<Step>('before');
  return (
    <Section title={t('practice.media.guide.title')}>
      <View style={styles.steps}>
        {STEPS.map((entry) => (
          <Chip
            key={entry}
            testID={`guide-${entry}`}
            label={t(STEP_LABELS[entry])}
            selected={entry === step}
            onPress={() => setStep(entry)}
          />
        ))}
      </View>
      <Card testID="title-guide">
        <GuideList title={t(STEP_LABELS[step])} items={guide[step]} />
        {step === 'during' ? (
          <GuideList title={t('practice.media.guide.phrases')} items={guide.functionalPhrases} />
        ) : null}
        {step === 'after' ? (
          <GuideList
            title={t('practice.media.guide.questions')}
            items={guide.comprehensionPrompts}
          />
        ) : null}
      </Card>
    </Section>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
