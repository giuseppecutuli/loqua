import type { MediaKind } from '@loqua/core';
import { spacing, type TranslationKey } from '@loqua/ui';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Chip } from '../src/components/Chip';
import { NavRow } from '../src/components/NavRow';
import { Screen } from '../src/components/Screen';
import { Section } from '../src/components/Section';
import { StateCard } from '../src/components/StateCard';
import { openTitle } from '../src/features/media/navigation';
import { MEDIA_KIND_ICONS, mediaFacts } from '../src/features/media/presentation';
import { isInProgress } from '../src/features/media/types';
import { useLibrary } from '../src/features/media/useLibrary';
import { MEDIA_KIND_LABELS } from '../src/lib/labels';
import { leaveTo } from '../src/lib/navigation';
import { useProfile } from '../src/providers/ProfileProvider';

const KINDS: readonly { readonly kind: MediaKind | null; readonly label: TranslationKey }[] = [
  { kind: null, label: 'practice.media.all' },
  { kind: 'movie', label: 'practice.media.movies' },
  { kind: 'series', label: 'practice.media.seriesList' },
  { kind: 'book', label: 'practice.media.books' },
];

export default function LibraryScreen() {
  const { t } = useProfile();
  const library = useLibrary();
  const started = library.titles.filter(isInProgress);
  const finished = library.titles.filter((entry) => entry.status === 'finished');
  const ready = !library.loading && !library.error;

  return (
    <Screen
      title={t('practice.media.section')}
      subtitle={t('practice.media.subtitle')}
      close={{ label: t('practice.back'), onPress: () => leaveTo('/practice') }}
    >
      <View style={styles.filters}>
        {KINDS.map(({ kind, label }) => (
          <Chip
            key={label}
            testID={`library-${kind ?? 'all'}`}
            label={t(label)}
            selected={library.kind === kind}
            onPress={() => library.setKind(kind)}
          />
        ))}
      </View>

      {library.loading ? (
        <StateCard variant="loading" message={t('practice.media.loading')} />
      ) : null}
      {library.error ? (
        <StateCard
          variant="error"
          message={t('practice.media.error')}
          actionLabel={t('common.retry')}
          onAction={library.reload}
        />
      ) : null}

      {ready && started.length > 0 ? (
        <Section title={t('practice.media.progress.watching')}>
          {started.map((entry) => (
            <NavRow
              key={entry.id}
              icon={MEDIA_KIND_ICONS[entry.kind]}
              title={entry.title}
              description={t('practice.media.continueHint')}
              onPress={() => openTitle(entry.mediaId)}
            />
          ))}
        </Section>
      ) : null}

      {ready ? (
        <Section title={t('practice.media.recs')}>
          {library.recommendations.length === 0 ? (
            <StateCard message={t('practice.media.empty')} />
          ) : (
            library.recommendations.map(({ media }) => (
              <NavRow
                key={media.id}
                testID={`title-${media.id}`}
                icon={MEDIA_KIND_ICONS[media.kind]}
                title={media.title}
                description={mediaFacts(media, t)}
                badge={media.difficultyBand}
                onPress={() => openTitle(media.id)}
              />
            ))
          )}
          <NavRow
            testID="library-taste"
            icon="options-outline"
            title={t(library.hasTaste ? 'practice.media.taste.edit' : 'practice.media.taste.add')}
            description={t('practice.media.taste.about')}
            onPress={() => router.push('/taste')}
          />
        </Section>
      ) : null}

      {ready && finished.length > 0 ? (
        <Section title={t('practice.media.finishedList')}>
          {finished.map((entry) => (
            <NavRow
              key={entry.id}
              icon="checkmark-circle-outline"
              title={entry.title}
              description={t(MEDIA_KIND_LABELS[entry.kind])}
              onPress={() => openTitle(entry.mediaId)}
            />
          ))}
        </Section>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
