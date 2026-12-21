import type { AssessmentItem } from './assessment.js';

type PresentedOption = AssessmentItem['options'][number];

function hash(value: string): number {
  let result = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    result = Math.imul(result ^ value.charCodeAt(index), 0x01000193);
  }
  // Final avalanche: near-identical seeds must not keep the authored order.
  result = Math.imul(result ^ (result >>> 16), 0x85ebca6b);
  result = Math.imul(result ^ (result >>> 13), 0xc2b2ae35);
  return (result ^ (result >>> 16)) >>> 0;
}

/** A stable shuffle: the same seed always gives the same order. */
export function rankBySeed<T>(values: readonly T[], seed: string): readonly T[] {
  return shuffled(values, seed);
}

function shuffled<T>(values: readonly T[], seed: string): readonly T[] {
  return values
    .map((value, index) => ({ value, index, rank: hash(`${index}|${seed}`) }))
    .sort((left, right) => left.rank - right.rank || left.index - right.index)
    .map((entry) => entry.value);
}

/**
 * Authors tend to write the correct option first, so the authored order leaks the answer. The
 * order shown is fixed per item: resuming or reviewing an exercise never moves the options.
 * In "find the mistake" items the single option that is not a "x → y" fix stays last.
 */
export function presentOptions(
  options: readonly PresentedOption[],
  seed: string,
): PresentedOption[] {
  const isFix = (option: PresentedOption) => option.text.includes('→');
  const others = options.filter((option) => !isFix(option));
  if (others.length === 1 && options.length > 2) {
    return [...shuffled(options.filter(isFix), seed), ...others];
  }
  return [...shuffled(options, seed)];
}

/** Shuffles word-order tokens, never showing them already in the order of the answer. */
export function presentWordBank(tokens: readonly string[], answer: string, seed: string): string[] {
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  const target = normalize(answer);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = shuffled(tokens, `${seed}|${attempt}`);
    if (normalize(candidate.join(' ')) !== target) return [...candidate];
  }
  return [...tokens].reverse();
}
