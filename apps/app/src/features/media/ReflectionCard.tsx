import { colors, spacing, typography } from '@loqua/ui';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Field } from '../../components/Field';
import { useProfile } from '../../providers/ProfileProvider';
import { GuideList } from './GuideList';
import type { MediaReflectionInput, MediaReflectionView } from './types';

const EMPTY_PHRASES: readonly string[] = ['', '', ''];

export interface ReflectionCardProps {
  readonly task: string;
  readonly startOpen: boolean;
  readonly busy: boolean;
  readonly failed: boolean;
  readonly result: MediaReflectionView | null;
  onSubmit(input: MediaReflectionInput): Promise<boolean>;
}

/** The learner tells back what they understood; closed until they ask for it or finish. */
export function ReflectionCard(props: ReflectionCardProps) {
  const { t } = useProfile();
  const { task, startOpen, busy, failed, result, onSubmit } = props;
  const [opened, setOpened] = useState(false);
  const [text, setText] = useState('');
  const [phrases, setPhrases] = useState(EMPTY_PHRASES);
  const written = text.trim();
  const words = written.length === 0 ? 0 : written.split(/\s+/).length;

  if (result) return <ReflectionResult result={result} />;

  const submit = async () => {
    const saved = await onSubmit({
      text: written,
      phrases: phrases.map((value) => value.trim()).filter((value) => value.length > 0),
    });
    if (saved) {
      setText('');
      setPhrases(EMPTY_PHRASES);
    }
  };

  return (
    <Card testID="title-reflection">
      <Text style={styles.title}>{t('practice.media.reflection.title')}</Text>
      <Text style={styles.meta}>{t('practice.media.reflection.hint')}</Text>
      {opened || startOpen ? (
        <>
          {task.length > 0 ? <Text style={styles.body}>{task}</Text> : null}
          <Field
            label={t('practice.media.reflection.title')}
            placeholder={t('practice.media.reflection.placeholder')}
            value={text}
            onChangeText={setText}
            multiline
            numberOfLines={5}
          />
          <Text style={styles.meta}>{t('practice.media.reflection.words', { count: words })}</Text>
          <Text style={styles.label}>{t('practice.media.reflection.phrases')}</Text>
          {phrases.map((value, index) => (
            <Field
              key={index}
              label={t('practice.media.reflection.phrasePlaceholder')}
              placeholder={t('practice.media.reflection.phrasePlaceholder')}
              value={value}
              onChangeText={(next) =>
                setPhrases((current) =>
                  current.map((entry, position) => (position === index ? next : entry)),
                )
              }
            />
          ))}
          <Text style={styles.meta}>{t('practice.media.consent')}</Text>
          {failed ? <Text style={styles.error}>{t('practice.media.actionError')}</Text> : null}
          <Button
            testID="reflection-send"
            label={t(
              busy ? 'practice.media.reflection.submitting' : 'practice.media.reflection.submit',
            )}
            onPress={() => void submit()}
            disabled={busy || written.length === 0}
          />
        </>
      ) : (
        <Button
          testID="reflection-open"
          label={t('practice.media.reflection.open')}
          variant="secondary"
          onPress={() => setOpened(true)}
        />
      )}
    </Card>
  );
}

function ReflectionResult({ result }: { readonly result: MediaReflectionView }) {
  const { t } = useProfile();
  const { reflection, savedPhrases, xpAwarded } = result;
  return (
    <Card testID="reflection-saved">
      <Text style={styles.saved}>{t('practice.media.reflection.saved')}</Text>
      {xpAwarded > 0 ? (
        <Text style={styles.saved}>{t('practice.media.reflection.xp', { xp: xpAwarded })}</Text>
      ) : null}
      <Text style={styles.meta}>
        {t(
          reflection.countsAsProduction
            ? 'practice.media.reflection.production'
            : 'practice.media.reflection.notProduction',
        )}
      </Text>
      {reflection.praise ? <Text style={styles.body}>{reflection.praise}</Text> : null}
      <GuideList title={t('practice.media.reflection.nextFocus')} items={reflection.nextFocus} />
      {savedPhrases.length > 0 ? (
        <View>
          {savedPhrases.map((phrase) => (
            <Text key={phrase.id} style={styles.meta}>
              {phrase.text}
            </Text>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
  },
  label: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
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
  saved: {
    color: colors.primary,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: '600',
  },
});
