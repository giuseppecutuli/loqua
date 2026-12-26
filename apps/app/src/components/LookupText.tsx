import { Text, type StyleProp, type TextStyle } from 'react-native';

import { TappableText, type TappableTextProps } from '../features/glossary/TappableText';

/** How words are looked up in an exercise; absent where help is not allowed (level check, exam). */
export type WordLookup = Pick<TappableTextProps, 'targetLang' | 'level' | 'withheld'>;

export function LookupText({
  text,
  style,
  lookup,
}: {
  readonly text: string;
  readonly style?: StyleProp<TextStyle>;
  readonly lookup?: WordLookup;
}) {
  return lookup ? (
    <TappableText text={text} style={style} {...lookup} />
  ) : (
    <Text style={style}>{text}</Text>
  );
}
