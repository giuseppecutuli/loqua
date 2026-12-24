import { colors, spacing, typography, type TranslationKey } from '@loqua/ui';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { useProfile } from '../../providers/ProfileProvider';
import type { MediaDetailView } from './types';
import type { RejectReason } from './useTitle';

const REJECT_REASONS: readonly { readonly value: RejectReason; readonly label: TranslationKey }[] =
  [
    { value: undefined, label: 'practice.media.reject.notForMe' },
    { value: 'too_hard', label: 'practice.media.tooHard' },
    { value: 'too_easy', label: 'practice.media.tooEasy' },
  ];

export interface TitleSummaryCardProps {
  readonly detail: MediaDetailView;
  readonly state: 'new' | 'started' | 'finished';
  readonly busy: boolean;
  readonly failed: boolean;
  onStart(): void;
  onFinish(): void;
  onStop(): void;
  onReject(difficulty: RejectReason): void;
}

/** What the title is and the one next step for it. */
export function TitleSummaryCard({
  detail,
  state,
  busy,
  failed,
  onStart,
  onFinish,
  onStop,
  onReject,
}: TitleSummaryCardProps) {
  const { t } = useProfile();
  const [rejecting, setRejecting] = useState(false);
  const { media, reason, guide } = detail;

  return (
    <Card testID={`title-${state}`}>
      <Text style={styles.meta}>
        {t('practice.media.level')} {media.difficultyBand}
        {media.availabilityProviders.length > 0
          ? ` · ${t('practice.media.providers')}: ${media.availabilityProviders.join(', ')}`
          : ''}
      </Text>
      {state === 'new' ? (
        <>
          <Text style={styles.body}>{reason.whyItFits}</Text>
          <Text style={styles.meta}>{reason.levelNote}</Text>
          <Text style={styles.body}>{t('practice.media.how')}</Text>
          <Button
            testID="title-start"
            icon="play"
            label={t(busy ? 'practice.media.starting' : 'practice.media.start')}
            onPress={onStart}
            disabled={busy}
          />
          {rejecting ? (
            <View style={styles.reasons}>
              <Text style={styles.body}>{t('practice.media.reject.why')}</Text>
              <View style={styles.chips}>
                {REJECT_REASONS.map(({ value, label }) => (
                  <Chip
                    key={label}
                    testID={`title-reject-${value ?? 'other'}`}
                    label={t(label)}
                    onPress={() => onReject(value)}
                    disabled={busy}
                  />
                ))}
              </View>
            </View>
          ) : (
            <Button
              testID="title-reject"
              icon="thumbs-down-outline"
              label={t('practice.media.reject')}
              variant="ghost"
              onPress={() => setRejecting(true)}
              disabled={busy}
            />
          )}
        </>
      ) : null}
      {state === 'started' ? (
        <>
          <Text style={styles.body}>{t('practice.media.startedHint')}</Text>
          {guide === null ? (
            <Button
              label={t(busy ? 'practice.media.starting' : 'practice.media.guide.show')}
              onPress={onStart}
              disabled={busy}
            />
          ) : null}
          <Button
            testID="title-finish"
            icon="checkmark"
            label={t('practice.media.progress.finish')}
            variant={guide === null ? 'secondary' : 'primary'}
            onPress={onFinish}
            disabled={busy}
          />
          <Button
            label={t('practice.media.progress.abandon')}
            variant="ghost"
            onPress={onStop}
            disabled={busy}
          />
        </>
      ) : null}
      {state === 'finished' ? (
        <Text style={styles.body}>{t('practice.media.finishedHint')}</Text>
      ) : null}
      {failed ? <Text style={styles.error}>{t('practice.media.actionError')}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  body: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
  error: {
    color: colors.danger,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
  reasons: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
