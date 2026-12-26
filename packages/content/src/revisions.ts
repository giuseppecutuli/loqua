import type { FoundationItem } from './item-bank.js';

/**
 * Editorial corrections on top of the authored banks, one entry per item id. Keeping them apart
 * leaves an auditable record of what a review changed and why.
 */
export interface ItemRevision {
  readonly retire?: boolean;
  readonly issues?: readonly string[];
  readonly prompt?: string;
  readonly correct?: string;
  readonly others?: readonly string[];
  readonly explanation?: string;
  readonly clue?: string;
  /** What the learner hears, for a listening item whose recording made no sense. */
  readonly audioText?: string;
  /** Turns a gap from multiple choice into typing: every answer accepted in the gap. */
  readonly typed?: readonly string[];
}

export type ItemRevisions = Readonly<Record<string, ItemRevision>>;

function correctText(item: FoundationItem): string {
  return item.options.find((option) => option.id === item.correctOptionId)?.text ?? '';
}

function reviseOptions(item: FoundationItem, revision: ItemRevision): FoundationItem['options'] {
  const wrong = item.options.filter((option) => option.id !== item.correctOptionId);
  return item.options.map((option) =>
    option.id === item.correctOptionId
      ? { ...option, text: revision.correct ?? option.text }
      : { ...option, text: revision.others?.[wrong.indexOf(option)] ?? option.text },
  );
}

/** An item that is typed already only gains answers: it never had wrong options to show. */
function acceptedAnswers(item: FoundationItem, revision: ItemRevision): FoundationItem['options'] {
  const old = item.options.map((option) => option.text);
  // A rewritten key makes the old alternatives wrong; the revision lists the new ones.
  const known = revision.correct ? [revision.correct] : old;
  const texts = [...new Set([...known, ...(revision.typed ?? [])])].slice(0, 5);
  return texts.map((text, index) => ({ id: 'abcde'[index] ?? `o${index}`, text }));
}

export function reviseItem(item: FoundationItem, revision: ItemRevision): FoundationItem {
  const options = reviseOptions(item, revision);
  const revised: FoundationItem = {
    ...item,
    prompt: revision.prompt ?? item.prompt,
    explanation: revision.explanation ?? item.explanation,
    options,
    ...(revision.clue ? { clue: revision.clue } : {}),
    ...(revision.audioText ? { audioText: revision.audioText } : {}),
  };
  if (item.answerMode === 'text') {
    return { ...revised, correctOptionId: 'a', options: acceptedAnswers(item, revision) };
  }
  if (!revision.typed || revision.typed.length === 0) return revised;
  const answer = correctText(revised);
  const accepted = [answer, ...revision.typed.filter((text) => text !== answer)].slice(0, 5);
  return {
    ...revised,
    answerMode: 'text',
    options: accepted.map((text, index) => ({ id: 'abcde'[index] ?? `o${index}`, text })),
    correctOptionId: 'a',
    choices: options.map((option) => option.text),
  };
}

export function applyRevisions(
  items: readonly FoundationItem[],
  revisions: ItemRevisions,
): readonly FoundationItem[] {
  return items.flatMap((item) => {
    const revision = Object.hasOwn(revisions, item.id) ? revisions[item.id] : undefined;
    if (!revision) return [item];
    return revision.retire ? [] : [reviseItem(item, revision)];
  });
}
