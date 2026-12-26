import type { AssessmentItem } from './assessment.js';
import { splitPassage } from './passage.js';

/** What the learner has to do, whatever words the exercise uses to ask for it. */
export const EXERCISE_TASK_KINDS = [
  'choose_word',
  'type_word',
  'find_mistake',
  'choose_correct',
  'choose_answer',
  'rewrite',
  'order_words',
  'dictation',
  'listen',
  'read',
  'speak',
  'write',
] as const;

export type ExerciseTaskKind = (typeof EXERCISE_TASK_KINDS)[number];

/** An exercise taken apart, so that a screen can show what to do and what to work on separately. */
export interface ExerciseTask {
  readonly kind: ExerciseTaskKind;
  /** A text to read before answering. */
  readonly passage: string | null;
  /** The sentence to complete, correct, rewrite or reply to. */
  readonly sentence: string | null;
  /** The request in the target language, when it adds something to the kind. */
  readonly question: string | null;
  /** The word or words to use in the answer. */
  readonly cue: string | null;
}

type TaskItem = Pick<AssessmentItem, 'type' | 'answerMode' | 'prompt' | 'audioText'>;

export const GAP = '___';

const TRAILING_CUE = /^([\s\S]*\S)\s*\(([^()]+)\)$/;
const QUOTED_LAST = /^([^\n]+?[:?])\s*(["'“‘])([\s\S]+)["'”’](?:\s*\(([^()]+)\))?\.?$/;
const QUOTED_FIRST = /^(["“])([^"”]+)["”]\s+([^"“”]+\?)$/;
const UNQUOTED = /^([^\n:]+):\s+([^"'“‘\n]+[.!?])$/;
const ABOUT = /:\s*([^:]+?)\.?$/;
const MISTAKE = /\b(mistake|error|incorrect|incorrectly|wrong|missing)\b/i;
const CORRECT = /\b(correct|correctly)\b/i;

function kindOf(item: TaskItem): ExerciseTaskKind {
  switch (item.answerMode) {
    case 'speak':
      return 'speak';
    case 'write':
      return 'write';
    case 'order':
      return 'order_words';
    default:
  }
  if (item.type === 'dictation') return 'dictation';
  if (item.audioText) return 'listen';
  if (item.prompt.includes(GAP)) return item.answerMode === 'text' ? 'type_word' : 'choose_word';
  if (item.answerMode === 'text') return item.type === 'transformation' ? 'rewrite' : 'write';
  if (splitPassage(item.prompt).passage) return 'read';
  if (MISTAKE.test(item.prompt)) return 'find_mistake';
  return CORRECT.test(item.prompt) ? 'choose_correct' : 'choose_answer';
}

/** The quotation is a single one: "'He is late.' The speaker means 'now'" holds two. */
function isOneQuotation(text: string, open: string): boolean {
  return open === '"' || open === '“' ? !/["“”]/.test(text) : !/[.,?!]['’]\s/.test(text);
}

function splitQuotation(prompt: string): Pick<ExerciseTask, 'sentence' | 'question' | 'cue'> {
  const last = QUOTED_LAST.exec(prompt);
  if (last?.[1] && last[2] && last[3] && isOneQuotation(last[3], last[2])) {
    return { question: last[1], sentence: last[3], cue: last[4] ?? null };
  }
  const first = QUOTED_FIRST.exec(prompt);
  if (first?.[2] && first[3]) return { question: first[3], sentence: first[2], cue: null };
  return { question: prompt, sentence: null, cue: null };
}

const capitalised = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** What follows the first colon: "Say it out loud: thank a friend." asks to thank a friend. */
function afterColon(text: string): string | null {
  const rest = text.slice(text.indexOf(':') + 1).trim();
  return text.includes(':') && rest.length > 0 ? capitalised(rest) : null;
}

export function describeExercise(item: TaskItem): ExerciseTask {
  const kind = kindOf(item);
  const prompt = item.prompt.trim();
  const base = { kind, passage: null, sentence: null, question: null, cue: null };
  switch (kind) {
    case 'choose_word':
    case 'type_word': {
      const { passage, question } = splitPassage(prompt);
      const cue = TRAILING_CUE.exec(question);
      return cue?.[1]?.includes(GAP) && cue[2]
        ? { ...base, passage, sentence: cue[1], cue: cue[2] }
        : { ...base, passage, sentence: question };
    }
    case 'order_words':
    case 'dictation': {
      const about = ABOUT.exec(prompt)?.[1];
      return { ...base, question: about ? capitalised(about) : null };
    }
    case 'speak':
      return { ...base, question: afterColon(prompt) ?? prompt };
    case 'write':
      return { ...base, question: prompt };
    default: {
      const { passage, question } = splitPassage(prompt);
      const plain = kind === 'rewrite' ? UNQUOTED.exec(question) : null;
      if (plain?.[1] && plain[2]) return { ...base, question: `${plain[1]}:`, sentence: plain[2] };
      return { ...base, passage, ...splitQuotation(question) };
    }
  }
}

/**
 * The request in the learner's language, from the translation of the whole exercise. Only for
 * tasks where the request is an instruction: a question on a text is part of what is tested.
 */
export function taskBrief(task: ExerciseTask, translation: string | null): string | null {
  if (!translation || !task.question) return null;
  const text = translation.trim();
  switch (task.kind) {
    case 'order_words':
    case 'dictation':
      return ABOUT.exec(text)?.[1] ? capitalised(ABOUT.exec(text)?.[1] ?? '') : null;
    case 'speak':
      return afterColon(text) ?? text;
    case 'write':
      return text;
    case 'rewrite':
    case 'find_mistake':
    case 'choose_correct':
      return task.sentence
        ? (/^([^\n]+?)[:?]\s*["'“‘]/.exec(text)?.[1] ?? /^([^\n:]+):/.exec(text)?.[1] ?? null)
        : text;
    default:
      return null;
  }
}
