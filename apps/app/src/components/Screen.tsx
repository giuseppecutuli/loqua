import { colors, layout, spacing, typography } from '@loqua/ui';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, Text, YStack } from 'tamagui';

export interface ScreenProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly children: ReactNode;
  readonly footer?: ReactNode;
  readonly scroll?: boolean;
  /** Keeps the newest content visible (chat). */
  readonly stickToEnd?: boolean;
  /** True while an answer is shown: brings its feedback and next step into view. */
  readonly revealEnd?: boolean;
  readonly close?: { readonly label: string; onPress(): void };
}

export function Screen({
  title,
  subtitle,
  children,
  footer,
  scroll = true,
  stickToEnd = false,
  revealEnd = false,
  close,
}: ScreenProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const followsEnd = stickToEnd || revealEnd;

  // A new question starts from its top, not from where the last answer was scrolled to.
  useEffect(() => {
    if (!followsEnd) scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [followsEnd]);

  const content = (
    <YStack
      style={{
        width: '100%',
        maxWidth: layout.maxContentWidth,
        alignSelf: 'center',
        paddingTop: spacing.lg,
        gap: spacing.lg,
      }}
    >
      <YStack gap={spacing.xs}>
        {close ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={close.label}
            onPress={close.onPress}
            hitSlop={8}
            style={{
              width: layout.minTouchTarget,
              height: layout.minTouchTarget,
              marginStart: -spacing.sm,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
        ) : null}
        <Text
          role="heading"
          color={colors.text}
          fontSize={typography.display.fontSize}
          lineHeight={`${typography.display.lineHeight}px`}
          fontWeight={typography.display.fontWeight}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            color={colors.textMuted}
            fontSize={typography.body.fontSize}
            lineHeight={`${typography.body.lineHeight}px`}
          >
            {subtitle}
          </Text>
        ) : null}
      </YStack>
      {children}
    </YStack>
  );

  // Edge-to-edge Android draws the keyboard over the app, so the space must be made here.
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <SafeAreaView
        style={{ flex: 1, backgroundColor: colors.background }}
        edges={footer ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
      >
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            flex={1}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={
              followsEnd ? () => scrollRef.current?.scrollToEnd({ animated: true }) : undefined
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              paddingHorizontal: spacing.lg,
              paddingBottom: layout.tabBarHeight + spacing.xxl,
            }}
          >
            {content}
          </ScrollView>
        ) : (
          <YStack
            style={{
              flex: 1,
              paddingHorizontal: spacing.lg,
              paddingBottom: layout.tabBarHeight + spacing.xxl,
            }}
          >
            {content}
          </YStack>
        )}
        {footer ? (
          <YStack
            style={{
              padding: spacing.lg,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              backgroundColor: colors.background,
            }}
          >
            {footer}
          </YStack>
        ) : null}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
