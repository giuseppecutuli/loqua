import english from '../words/en.json' with { type: 'json' };

interface WordList {
  /** The essential words, most used first. */
  readonly path: readonly string[];
  /** Other dictionary words that can be practised once the learner saves them. */
  readonly more: readonly string[];
}

const WORD_LISTS: Readonly<Record<string, WordList>> = { en: english };

const KNOWN_WORDS = new Map(
  Object.entries(WORD_LISTS).map(([lang, list]) => [lang, new Set([...list.path, ...list.more])]),
);

/** The essential words of a language, most used first; empty when there is no list yet. */
export function wordPath(targetLang: string): readonly string[] {
  return WORD_LISTS[targetLang]?.path ?? [];
}

/** Words with a dictionary entry: only these can be practised. */
export function isPractisableWord(targetLang: string, word: string): boolean {
  return KNOWN_WORDS.get(targetLang)?.has(word) ?? false;
}
