import { EXAM_LEVELS, type ExamLevel } from '@loqua/core';
import { colors, spacing, typography } from '@loqua/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { useProfile } from '../../providers/ProfileProvider';

const DEFAULT_LEVEL: ExamLevel = 'B1';

export function ExamStartCard() {
  const { t } = useProfile();
  const [level, setLevel] = useState<ExamLevel>(DEFAULT_LEVEL);
  return (
    <Card>
      <Text style={styles.title}>{t('exam.title')}</Text>
      <Text style={styles.body}>{t('exam.intro')}</Text>
      <View style={styles.levels}>
        {EXAM_LEVELS.map((entry) => (
          <Chip
            key={entry}
            testID={`exam-level-${entry}`}
            label={entry}
            selected={entry === level}
            onPress={() => setLevel(entry)}
          />
        ))}
      </View>
      <Button
        testID="exam-start"
        label={t('exam.start', { level })}
        onPress={() => router.push({ pathname: '/session', params: { exam: level } })}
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
  },
  body: {
    color: colors.textMuted,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  levels: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
