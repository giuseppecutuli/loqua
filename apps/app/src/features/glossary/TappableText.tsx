import { tokenizeText, type CefrLevel } from '@loqua/core';
import { useMemo } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';

import { useOpenWord } from './GlossaryProvider';

export interface TappableTextProps {
  readonly text: string;
  readonly targetLang: string;
  readonly level?: CefrLevel;
  readonly style?: StyleProp<TextStyle>;
  /** Words the exercise is testing, lowercase; their meaning is not shown yet. */
  readonly withheld?: readonly string[];
  /** When the text is itself a button: a tap keeps doing this and a long press looks the word up. */
  readonly onPress?: () => void;
}

/** Plain-looking text where a tap on any word opens its meaning. */
export function TappableText({
  text,
  targetLang,
  level,
  style,
  withheld = [],
  onPress,
}: TappableTextProps) {
  const openWord = useOpenWord();
  const tokens = useMemo(() => tokenizeText(text), [text]);
  return (
    <Text style={style}>
      {tokens.map((token, index) => {
        if (!token.isWord) return token.text;
        const lookUp = () =>
          openWord({
            form: token.text,
            targetLang,
            level,
            withheld: withheld.includes(token.text.toLowerCase()),
          });
        return (
          <Text
            key={index}
            onPress={onPress ?? lookUp}
            onLongPress={lookUp}
            suppressHighlighting
            tabIndex={-1}
          >
            {token.text}
          </Text>
        );
      })}
    </Text>
  );
}
