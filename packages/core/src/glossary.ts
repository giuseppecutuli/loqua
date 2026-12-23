import type { AssessmentItem } from './assessment.js';
import { baseLanguage } from './speech.js';

/** One dictionary entry, written for learners: short translation, simple definition, one example. */
export interface GlossaryEntry {
  readonly word: string;
  /** Part of speech and meaning in both languages, one per sense, most common first. */
  readonly senses: readonly GlossarySense[];
}

export interface GlossarySense {
  readonly pos: string;
  readonly translation: string;
  readonly definition: string;
  readonly example: string;
}

export interface Glossary {
  readonly entries: Readonly<Record<string, readonly GlossarySense[]>>;
  /** Irregular forms that no rule can derive: went -> go. */
  readonly forms: Readonly<Record<string, string>>;
}

export interface TextToken {
  readonly text: string;
  readonly isWord: boolean;
}

const WORD = /\p{L}+(?:['’]\p{L}+)*/gu;

/** Splits a text into words and what lies between them; joining the tokens gives the text back. */
export function tokenizeText(text: string): readonly TextToken[] {
  const tokens: TextToken[] = [];
  let end = 0;
  for (const match of text.matchAll(WORD)) {
    if (match.index > end) tokens.push({ text: text.slice(end, match.index), isWord: false });
    tokens.push({ text: match[0], isWord: true });
    end = match.index + match[0].length;
  }
  if (end < text.length) tokens.push({ text: text.slice(end), isWord: false });
  return tokens;
}

type SuffixRule = readonly [suffix: string, replacements: readonly string[]];

/**
 * Regular endings per language, longest first; unknown languages match exact words only.
 * English tries the silent e first: "hoping" is "hope", since "hop" would give "hopping".
 */
const SUFFIX_RULES: Readonly<Record<string, readonly SuffixRule[]>> = {
  en: [
    ["'s", ['']],
    ["s'", ['s']],
    ['iest', ['y']],
    ['ies', ['y', 'ie']],
    ['ied', ['y', 'ie']],
    ['ier', ['y']],
    ['ily', ['y']],
    ['ying', ['y', 'ie']],
    ['ing', ['e', '']],
    ['est', ['e', '']],
    ['ed', ['e', '']],
    ['er', ['e', '']],
    ['es', ['e', '']],
    ['ly', ['', 'le']],
    ['s', ['']],
  ],
};

const MIN_WORD = 2;

function withoutDoubledEnd(stem: string): string | null {
  return stem.length > MIN_WORD && stem.at(-1) === stem.at(-2) ? stem.slice(0, -1) : null;
}

/** Dictionary words a written form may come from, the form itself first. */
export function baseForms(form: string, targetLang: string): readonly string[] {
  const word = form.toLowerCase().replaceAll('’', "'");
  const candidates = [word];
  for (const [suffix, replacements] of SUFFIX_RULES[baseLanguage(targetLang)] ?? []) {
    if (!word.endsWith(suffix)) continue;
    const stem = word.slice(0, -suffix.length);
    for (const replacement of replacements) candidates.push(stem + replacement);
    const single = withoutDoubledEnd(stem);
    if (single && /^(ing|ed|er|est)$/.test(suffix)) candidates.push(single);
  }
  return [...new Set(candidates)].filter((entry) => entry === word || entry.length >= MIN_WORD);
}

function own<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

/**
 * Entries behind a written form, base word first: "saw" is both the past of "see" and a tool,
 * "leaves" both "leaf" and "leave". Empty when the dictionary does not know the word.
 */
export function lookUpWord(
  glossary: Glossary,
  form: string,
  targetLang: string,
): readonly GlossaryEntry[] {
  const [exact = '', ...derived] = baseForms(form, targetLang);
  const base = own(glossary.forms, exact);
  const known = (word: string) => own(glossary.entries, word) !== undefined;
  const regular = known(exact) ? exact : derived.find(known);
  return [...new Set([base, regular])].flatMap((word) => {
    const senses = word === undefined ? undefined : own(glossary.entries, word);
    return word !== undefined && senses ? [{ word, senses }] : [];
  });
}

type TestedItem = Pick<AssessmentItem, 'type' | 'skill' | 'prompt' | 'options'>;

function wordsOf(text: string): readonly string[] {
  return tokenizeText(text)
    .filter((token) => token.isWord)
    .map((token) => token.text.toLowerCase());
}

/** Words whose meaning is the answer itself: a vocabulary gap's options, or the word to use well. */
export function testedWords(item: TestedItem): readonly string[] {
  if (item.skill !== 'vocabulary') return [];
  if (item.type === 'cloze') return item.options.flatMap((option) => wordsOf(option.text));
  if (item.type !== 'reuse_lexicon') return [];
  return [...item.prompt.matchAll(/['"‘“]([^'"’”]+)['"’”]/g)].flatMap((match) =>
    wordsOf(match[1] ?? ''),
  );
}
