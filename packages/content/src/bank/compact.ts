import type { FoundationItem } from '../item-bank.js';

import type { createPackBuilder, ConceptRef } from './builder.js';

// One line per exercise, so a pack reads like a word list and a mistake is easy to spot:
//   [+]answer/also accepted | wrong ; wrong ; wrong | sentence with ___ | meaning or rule | clue
// `+` marks a gap to type: only when nothing but the listed answers fits the sentence.

type Builder = ReturnType<typeof createPackBuilder>;

export interface GapLine {
  readonly typed: boolean;
  readonly answers: readonly string[];
  readonly wrong: readonly string[];
  readonly prompt: string;
  readonly note: string;
  readonly clue: string | null;
}

export interface TextWithQuestions {
  readonly topic: string;
  readonly text: string;
  /** `question | right ; wrong ; wrong ; wrong | why` */
  readonly questions: string;
}

const parts = (text: string, separator: string) =>
  text
    .split(separator)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

const lines = (text: string) => parts(text, '\n');

export function parseGap(line: string): GapLine {
  const [head = '', wrong = '', prompt = '', note = '', clue = null] = parts(line, '|');
  const typed = head.startsWith('+');
  const gap: GapLine = {
    typed,
    answers: parts(typed ? head.slice(1) : head, '/'),
    wrong: parts(wrong, ';'),
    prompt,
    note,
    clue,
  };
  if (gap.answers.length === 0 || gap.wrong.length < 2 || !prompt.includes('___') || !note) {
    throw new Error(`malformed gap line: ${line}`);
  }
  return gap;
}

function toItem(base: FoundationItem, gap: GapLine, clue: string): FoundationItem {
  if (!gap.typed) return { ...base, clue };
  return {
    ...base,
    clue,
    answerMode: 'text',
    options: gap.answers.map((text, index) => ({ id: 'abcde'[index] ?? `o${index}`, text })),
    correctOptionId: 'a',
    choices: base.options.map((option) => option.text),
  };
}

function gapItems(
  builder: Builder,
  ref: ConceptRef,
  topic: string,
  text: string,
  describe: (gap: GapLine) => { readonly explanation: string; readonly clue: string },
): FoundationItem[] {
  const gaps = lines(text).map(parseGap);
  const bases = builder.choices(
    ref,
    'cloze',
    gaps.map((gap) => ({
      prompt: gap.prompt,
      answers: [gap.answers[0] ?? '', ...gap.wrong],
      explanation: describe(gap).explanation,
      topic,
    })),
  );
  return bases.map((base, index) => {
    const gap = gaps[index];
    return gap ? toItem(base, gap, describe(gap).clue) : base;
  });
}

/** Vocabulary: the note is the meaning, which is also the nudge for a stuck learner. */
export function wordGaps(
  builder: Builder,
  ref: ConceptRef,
  topic: string,
  text: string,
): FoundationItem[] {
  return gapItems(builder, ref, topic, text, (gap) => ({
    explanation: `"${gap.answers[0]}": ${gap.note}.`,
    clue: gap.clue ?? `It means: ${gap.note}.`,
  }));
}

/** Grammar: the note explains the rule, the clue only points at what to look for. */
export function ruleGaps(
  builder: Builder,
  ref: ConceptRef,
  topic: string,
  defaultClue: string,
  text: string,
): FoundationItem[] {
  return gapItems(builder, ref, topic, text, (gap) => ({
    explanation: gap.note,
    clue: gap.clue ?? defaultClue,
  }));
}

/** `task => answer / also accepted | rule` */
export function rewriteLines(
  builder: Builder,
  ref: ConceptRef,
  start: number,
  topic: string,
  clue: string,
  text: string,
): FoundationItem[] {
  const specs = lines(text).map((line) => {
    const [task = '', rest = ''] = parts(line, '=>');
    const [accepted = '', explanation = ''] = parts(rest, '|');
    if (!task || !accepted || !explanation) throw new Error(`malformed rewrite line: ${line}`);
    return { prompt: task, accepted: parts(accepted, ' / '), explanation, topic };
  });
  return builder.rewrites(ref, start, specs).map((item) => ({ ...item, clue }));
}

function parseQuestions(entry: TextWithQuestions) {
  return lines(entry.questions).map((line) => {
    const [question = '', answers = '', explanation = ''] = parts(line, '|');
    const options = parts(answers, ';');
    if (!question || options.length < 3 || !explanation) {
      throw new Error(`malformed question line: ${line}`);
    }
    return { question, answers: options, explanation, topic: entry.topic };
  });
}

export function readingItems(
  builder: Builder,
  ref: ConceptRef,
  texts: readonly TextWithQuestions[],
): FoundationItem[] {
  const specs = texts.flatMap((entry) =>
    parseQuestions(entry).map(({ question, ...spec }) => ({
      ...spec,
      prompt: `Passage: ${entry.text.trim()}\n\nQuestion: ${question}`,
    })),
  );
  return builder.choices(ref, 'reading_mcq', specs);
}

export function listeningItems(
  builder: Builder,
  ref: ConceptRef,
  texts: readonly TextWithQuestions[],
): FoundationItem[] {
  const specs = texts.flatMap((entry) =>
    parseQuestions(entry).map((spec) => ({ ...spec, audio: entry.text.trim() })),
  );
  return builder.listening(ref, specs);
}

/** `task => model answer | tip` */
export function taskLines(
  builder: Builder,
  ref: ConceptRef,
  mode: 'write' | 'speak',
  topic: string,
  text: string,
): FoundationItem[] {
  const specs = lines(text).map((line) => {
    const [task = '', rest = ''] = parts(line, '=>');
    const [sample = '', tip = ''] = parts(rest, '|');
    if (!task || !sample || !tip) throw new Error(`malformed task line: ${line}`);
    return { prompt: mode === 'speak' ? `Say it out loud: ${task}` : task, sample, tip, topic };
  });
  return builder.tasks(ref, mode, specs);
}
