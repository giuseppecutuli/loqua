import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, layout, radii, spacing, typography } from '@loqua/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { Screen } from '../src/components/Screen';
import { StateCard } from '../src/components/StateCard';
import { ConversationReportCard } from '../src/features/conversation/ConversationReportCard';
import { ConversationVoiceButton } from '../src/features/conversation/ConversationVoiceButton';
import { TappableText } from '../src/features/glossary/TappableText';
import { useConversation } from '../src/features/conversation/useConversation';
import { speakText } from '../src/lib/speech';
import { isStreamingAudioSupported } from '../src/lib/streaming-audio';
import { useProfile } from '../src/providers/ProfileProvider';

export default function ConversationScreen() {
  const { t, profile, aiAllowed, voiceAllowed, grant } = useProfile();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : null;
  const conversation = useConversation(id);
  const level = conversation.conversation?.level;
  const [text, setText] = useState('');
  const [voicePanel, setVoicePanel] = useState(false);
  const voiceReady = aiAllowed && voiceAllowed;

  async function enableVoice() {
    if (!aiAllowed) await grant('ai_processing');
    if (!voiceAllowed) await grant('voice');
  }
  const streamingSupported = isStreamingAudioSupported();

  if (conversation.loading) {
    return (
      <Screen title={t('talk.loading')}>
        <StateCard variant="loading" message={t('talk.loading')} />
      </Screen>
    );
  }

  if (conversation.error && !conversation.conversation) {
    return (
      <Screen title={t('talk.title')}>
        <StateCard
          variant="error"
          message={t('talk.error')}
          actionLabel={t('common.retry')}
          onAction={conversation.reload}
        />
      </Screen>
    );
  }

  if (!conversation.conversation) {
    return (
      <Screen title={t('talk.title')}>
        <StateCard
          variant="error"
          message={t('talk.error')}
          actionLabel={t('common.back')}
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  async function send() {
    const value = text.trim();
    if (value.length === 0) return;
    // Keep the text when sending fails, so the learner can retry without typing it again.
    if (await conversation.send(value)) setText('');
  }

  return (
    <Screen
      title={conversation.conversation.title}
      subtitle={t('talk.level') + ': ' + conversation.conversation.level}
      stickToEnd={!conversation.done}
      close={{ label: t('talk.leave'), onPress: () => router.replace('/(tabs)/talk') }}
      footer={
        conversation.done ? undefined : (
          <View style={styles.composer}>
            {voicePanel && !voiceReady ? (
              <View style={styles.voiceConsent}>
                <Text style={[styles.meta, styles.flex]}>{t('talk.voice.consent')}</Text>
                <Button
                  label={t('talk.voice.enable')}
                  variant="secondary"
                  onPress={() => void enableVoice()}
                />
              </View>
            ) : null}
            {voicePanel && voiceReady ? (
              <View style={styles.voicePanel}>
                {streamingSupported ? (
                  <>
                    <Button
                      label={
                        conversation.streaming ? t('talk.stream.stop') : t('talk.stream.record')
                      }
                      variant={conversation.streaming ? 'secondary' : 'primary'}
                      onPress={() => {
                        if (conversation.streaming) conversation.stopVoiceStreaming();
                        else void conversation.sendVoiceStreaming();
                      }}
                      disabled={conversation.busy && !conversation.streaming}
                    />
                    {conversation.streaming ? (
                      <Text style={styles.meta}>
                        {conversation.partialTranscript && conversation.partialTranscript.length > 0
                          ? conversation.partialTranscript
                          : t('talk.stream.listening')}
                      </Text>
                    ) : null}
                  </>
                ) : (
                  <ConversationVoiceButton
                    busy={conversation.busy}
                    disabled={conversation.done}
                    language={profile?.targetLang ?? 'en'}
                    onSend={(audioBase64, durationSec) =>
                      void conversation.sendVoice(audioBase64, durationSec)
                    }
                    onText={(value) => void conversation.send(value)}
                  />
                )}
              </View>
            ) : null}
            <View style={styles.inputRow}>
              <IconButton
                icon={voicePanel ? 'close' : 'mic'}
                label={t(voicePanel ? 'talk.voice.close' : 'talk.voice.open')}
                onPress={() => setVoicePanel((open) => !open)}
                disabled={conversation.streaming}
              />
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={t('talk.placeholder')}
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                editable={!conversation.busy}
                multiline
              />
              <IconButton
                icon="send"
                label={t('talk.send')}
                primary
                onPress={() => void send()}
                disabled={conversation.busy || text.trim().length === 0}
              />
            </View>
          </View>
        )
      }
    >
      {conversation.conversation.goal ? (
        <Card>
          <Text style={styles.body}>
            {t('talk.goal')}: {conversation.conversation.goal}
          </Text>
          <Text style={styles.meta}>
            {t('talk.phrases')}: {(conversation.conversation.targetPhrases ?? []).join(' · ')}
          </Text>
        </Card>
      ) : null}

      {conversation.conversation.turns.map((turn) => (
        <View
          key={turn.id}
          style={[styles.bubble, turn.role === 'user' ? styles.userBubble : styles.tutorBubble]}
        >
          <Text style={styles.role}>{turn.role === 'user' ? t('talk.you') : t('talk.tutor')}</Text>
          {turn.role === 'tutor' ? (
            <TappableText
              text={turn.content}
              targetLang={profile?.targetLang ?? 'en'}
              level={level}
              style={styles.body}
            />
          ) : (
            <Text style={styles.body}>{turn.content}</Text>
          )}
          {turn.role === 'tutor' ? (
            <Button
              label={t('talk.listen')}
              variant="ghost"
              onPress={() => speakText(turn.content, profile?.targetLang ?? 'en')}
            />
          ) : null}
        </View>
      ))}

      {conversation.hint ? (
        <Card>
          <Text style={styles.meta}>{t('talk.hint')}</Text>
          <TappableText
            text={conversation.hint}
            targetLang={profile?.targetLang ?? 'en'}
            level={level}
            style={styles.body}
          />
        </Card>
      ) : null}

      {!conversation.done ? (
        <Button
          label={t('talk.end')}
          variant="ghost"
          onPress={() => void conversation.end()}
          disabled={conversation.busy}
        />
      ) : null}

      {conversation.done ? (
        <Card>
          <Text style={styles.title}>{t('talk.done')}</Text>
          {!conversation.report ? (
            <Button label={t('talk.report.show')} onPress={() => void conversation.loadReport()} />
          ) : (
            <ConversationReportCard report={conversation.report} conversationId={id} />
          )}
          <Button label={t('common.back')} onPress={() => router.back()} />
        </Card>
      ) : null}

      {conversation.error ? <Text style={styles.error}>{t('talk.actionError')}</Text> : null}
    </Screen>
  );
}

function IconButton({
  icon,
  label,
  onPress,
  disabled = false,
  primary = false,
}: {
  readonly icon: ComponentProps<typeof Ionicons>['name'];
  readonly label: string;
  onPress(): void;
  readonly disabled?: boolean;
  readonly primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.iconButton,
        primary ? styles.iconPrimary : styles.iconSecondary,
        disabled ? styles.iconDisabled : null,
      ]}
    >
      <Ionicons name={icon} size={22} color={primary ? colors.primaryContrast : colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  voiceConsent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  voicePanel: {
    gap: spacing.xs,
  },
  flex: {
    flex: 1,
  },
  iconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPrimary: {
    backgroundColor: colors.primary,
  },
  iconSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconDisabled: {
    opacity: 0.45,
  },
  composer: {
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    backgroundColor: colors.background,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  bubble: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.xs,
    maxWidth: '92%',
  },
  tutorBubble: {
    backgroundColor: colors.surface,
    alignSelf: 'flex-start',
  },
  userBubble: {
    backgroundColor: colors.surfaceMuted,
    alignSelf: 'flex-end',
  },
  role: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '600',
  },
  title: {
    color: colors.text,
    fontSize: typography.subtitle.fontSize,
    lineHeight: typography.subtitle.lineHeight,
    fontWeight: typography.subtitle.fontWeight,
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
  report: {
    gap: spacing.sm,
  },
  error: {
    color: colors.danger,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
});
