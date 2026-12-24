import { colors, spacing, typography } from '@loqua/ui';
import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { useProfile } from '../../providers/ProfileProvider';

export function openErrorPractice(): void {
  router.push({ pathname: '/session', params: { practice: 'errors' } });
}

export function ErrorPracticeCard() {
  const { t } = useProfile();
  return (
    <Card>
      <Text style={styles.title}>{t('errorPractice.title')}</Text>
      <Text style={styles.body}>{t('errorPractice.intro')}</Text>
      <Button
        testID="errors-start"
        label={t('errorPractice.start')}
        onPress={openErrorPractice}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
    marginBottom: -spacing.xs,
  },
  body: {
    color: colors.textMuted,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
});
