import type { MediaKind } from '@loqua/core';
import { colors, spacing, typography, type TranslationKey } from '@loqua/ui';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../src/components/Button';
import { Chip } from '../../src/components/Chip';
import { Screen } from '../../src/components/Screen';
import { StateCard } from '../../src/components/StateCard';
import { MediaCard } from '../../src/features/media/MediaCard';
import { MediaDetail } from '../../src/features/media/MediaDetail';
import { MediaPlanCard } from '../../src/features/media/MediaPlanCard';
import { MediaProgressList } from '../../src/features/media/MediaProgressList';
import { TasteForm } from '../../src/features/media/TasteForm';
import { useMedia } from '../../src/features/media/useMedia';
import { ErrorPracticeCard } from '../../src/features/session/ErrorPracticeCard';
import { ExamStartCard } from '../../src/features/session/ExamStartCard';
import { SavedPhrasesCard } from '../../src/features/phrases/SavedPhrasesCard';
import { useProfile } from '../../src/providers/ProfileProvider';

const KIND_FILTERS: readonly { readonly kind: MediaKind | null; readonly label: TranslationKey }[] =
  [
    { kind: null, label: 'practice.media.all' },
    { kind: 'movie', label: 'practice.media.movies' },
    { kind: 'series', label: 'practice.media.seriesList' },
    { kind: 'book', label: 'practice.media.books' },
  ];

export default function PracticeScreen() {
  const { t } = useProfile();
  const media = useMedia();
  const [showTaste, setShowTaste] = useState(false);

  const title = t('practice.title');
  const subtitle = t('practice.immersion');

  const exercises = (
    <>
      <ErrorPracticeCard />
      <SavedPhrasesCard />
      <ExamStartCard />
    </>
  );

  if (media.loading) {
    return (
      <Screen title={title} subtitle={subtitle}>
        {exercises}
        <StateCard variant="loading" message={t('practice.media.loading')} />
      </Screen>
    );
  }

  if (media.error) {
    return (
      <Screen title={title} subtitle={subtitle}>
        {exercises}
        <StateCard
          variant="error"
          message={t('practice.media.error')}
          actionLabel={t('common.retry')}
          onAction={media.reload}
        />
      </Screen>
    );
  }

  return (
    <Screen title={title} subtitle={subtitle}>
      {exercises}
      <Text style={styles.sectionTitle}>{t('practice.media.section')}</Text>
      <View style={styles.filters}>
        {KIND_FILTERS.map(({ kind, label }) => (
          <Chip
            key={label}
            label={t(label)}
            selected={media.kind === kind}
            onPress={() => media.setKind(kind)}
          />
        ))}
      </View>
      {media.taste === null ? (
        <Text style={styles.meta}>{t('practice.media.tasteHint')}</Text>
      ) : null}
      {media.taste !== null && media.plan ? <MediaPlanCard plan={media.plan} /> : null}

      {media.recommendations.length === 0 ? (
        <StateCard message={t('practice.media.empty')} />
      ) : (
        media.recommendations.map((recommendation) => (
          <MediaCard
            key={recommendation.recommendationId}
            recommendation={recommendation}
            busy={media.busy}
            onStart={(mediaId) => void media.startGuide(mediaId)}
            onOpen={(mediaId) => void media.startGuide(mediaId)}
            onReject={(mediaId) => void media.reject(mediaId)}
            onTooHard={(mediaId) => void media.tooHard(mediaId)}
          />
        ))
      )}

      <Button
        testID="media-taste-toggle"
        label={t(
          showTaste
            ? 'common.cancel'
            : media.taste === null
              ? 'practice.media.taste.add'
              : 'practice.media.taste.edit',
        )}
        variant="secondary"
        onPress={() => setShowTaste((current) => !current)}
      />
      {showTaste ? (
        <TasteForm
          initial={media.taste}
          onSave={async (taste) => {
            await media.saveTaste(taste);
            setShowTaste(false);
          }}
          onReset={async () => {
            await media.resetTaste();
            setShowTaste(false);
          }}
          busy={media.busy}
        />
      ) : null}

      <MediaProgressList
        progress={media.progress}
        recommendations={media.recommendations}
        plan={media.plan}
      />

      {media.selected ? (
        <MediaDetail
          recommendation={media.selected}
          guide={media.guide}
          guideLoading={media.guideLoading}
          progress={media.selectedProgress}
          busy={media.busy}
          reflection={media.reflection}
          onFinish={media.finish}
          onAbandon={media.abandon}
          onReflect={media.reflect}
        />
      ) : null}

      <Text style={styles.meta}>{t('practice.media.consent')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    paddingHorizontal: spacing.xs,
  },
});
