import {
  LISTENING_RATES,
  accentsFor,
  playbackFor,
  type Playback,
  type PlacementItem,
} from '@loqua/core';
import { spacing, type TranslationKey } from '@loqua/ui';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip } from '../../components/Chip';
import { useProfile } from '../../providers/ProfileProvider';

const ACCENT_LABELS: Readonly<Record<string, TranslationKey>> = {
  US: 'listening.accent.US',
  GB: 'listening.accent.GB',
  AU: 'listening.accent.AU',
};

export interface PlaybackControls {
  readonly playback: Playback;
  readonly controls: ReactNode;
}

/**
 * Accent and speed of a listening question. They start from what fits the learner; a change lasts
 * for this question only, so that the next one follows the learner's progress again.
 */
export function usePlayback(item: PlacementItem, planned: Playback | undefined): PlaybackControls {
  const { t, profile } = useProfile();
  const [chosen, setChosen] = useState<Partial<Playback>>({});

  useEffect(() => setChosen({}), [item.id]);

  const level = profile?.proficiencyEstimate ?? item.cefrLevel;
  const playback = { ...(planned ?? playbackFor(item.targetLang, level, item.id)), ...chosen };
  const controls = (
    <View style={styles.stack}>
      <View style={styles.row}>
        {accentsFor(item.targetLang).map((accent) => {
          const label = ACCENT_LABELS[accent];
          return (
            <Chip
              key={accent}
              testID={`accent-${accent}`}
              label={label ? t(label) : accent}
              selected={playback.accent === accent}
              onPress={() => setChosen((current) => ({ ...current, accent }))}
            />
          );
        })}
      </View>
      <View style={styles.row}>
        {LISTENING_RATES.map((rate) => (
          <Chip
            key={rate}
            testID={`rate-${rate}`}
            label={t('listening.rate', { rate: t.formatNumber(rate) })}
            selected={playback.rate === rate}
            onPress={() => setChosen((current) => ({ ...current, rate }))}
          />
        ))}
      </View>
    </View>
  );
  return { playback, controls };
}

const styles = StyleSheet.create({
  stack: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
