import { cefrRank, type CefrLevel } from './skills.js';

// Comprehensible input: content at the learner's level first, then one step above (i+1 stretch)
// before anything easier, so the first suggestion is never below what the learner can handle.
function fitScore(itemLevel: CefrLevel, learnerLevel: CefrLevel): number {
  const gap = cefrRank(itemLevel) - cefrRank(learnerLevel);
  return gap >= 0 ? gap * 2 : -gap * 2 + 1;
}

export function orderByLevelFit<T extends { readonly level: CefrLevel }>(
  items: readonly T[],
  learnerLevel: CefrLevel | null,
): T[] {
  if (!learnerLevel) return [...items];
  return items
    .map((item, index) => ({ item, index, score: fitScore(item.level, learnerLevel) }))
    .sort((left, right) => left.score - right.score || left.index - right.index)
    .map(({ item }) => item);
}
