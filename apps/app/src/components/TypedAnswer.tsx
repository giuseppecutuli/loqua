import { colors, layout, radii, spacing, typography } from '@loqua/ui';
import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { useProfile } from '../providers/ProfileProvider';
import { Button } from './Button';

export interface TypedAnswerProps {
  readonly disabled: boolean;
  readonly testID: string;
  onSubmit(given: string): void;
}

/** One missing word to type. */
export function TypedAnswer({ disabled, testID, onSubmit }: TypedAnswerProps) {
  const { t } = useProfile();
  const [text, setText] = useState('');
  const canSubmit = !disabled && text.trim().length > 0;
  const submit = () => {
    if (canSubmit) onSubmit(text);
  };
  return (
    <>
      <TextInput
        testID={testID}
        value={text}
        onChangeText={setText}
        editable={!disabled}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        maxLength={60}
        onSubmitEditing={submit}
        placeholder={t('words.placeholder')}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />
      {disabled ? null : (
        <Button label={t('session.exercise.check')} disabled={!canSubmit} onPress={submit} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  input: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    padding: spacing.md,
    minHeight: layout.minTouchTarget,
  },
});
