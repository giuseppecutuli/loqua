import type { SkillDomain } from './skills.js';

export const ERROR_DRILL_THRESHOLD = 3;
export const ERROR_WINDOW_DAYS = 14;

export interface DrillCandidate {
  readonly itemId: string;
  readonly skill: SkillDomain;
  readonly conceptId: string;
}

export function shouldTriggerErrorDrill(previousOccurrences: number): boolean {
  return previousOccurrences + 1 >= ERROR_DRILL_THRESHOLD;
}

export const ERROR_PRACTICE_SIZE = 10;
const ERROR_PRACTICE_TOPICS = 5;
const ERROR_PRACTICE_PER_TOPIC = 3;

export interface ErrorPracticeInput<Item extends ErrorPracticeCandidate> {
  /** What to practise, the most important first, with the concepts that train it. */
  readonly topics: readonly { readonly conceptIds: readonly string[] }[];
  readonly candidates: readonly Item[];
  readonly seenItemIds: ReadonlySet<string>;
  /** Ability per skill id, on the item difficulty scale. */
  readonly skillThetas: Readonly<Record<string, number>>;
  /** More than usual when the learner chose the topic themselves. */
  readonly perTopic?: number;
}

export interface ErrorPracticeCandidate {
  readonly id: string;
  readonly skillId: string;
  readonly conceptId: string;
  readonly difficultyB: number;
}

/**
 * Questions on what the learner gets wrong most often: a few per topic, new ones first, then the
 * closest to the learner's level. Topics alternate, so the same rule never comes twice in a row
 * while others are left.
 */
export function buildErrorPractice<Item extends ErrorPracticeCandidate>(
  input: ErrorPracticeInput<Item>,
): readonly Item[] {
  const perTopic = input.perTopic ?? ERROR_PRACTICE_PER_TOPIC;
  const distance = (item: Item) =>
    Math.abs(item.difficultyB - (input.skillThetas[item.skillId] ?? 0));
  const byTopic = input.topics
    .map(({ conceptIds }) =>
      input.candidates
        .filter((item) => conceptIds.includes(item.conceptId))
        .sort(
          (a, b) =>
            Number(input.seenItemIds.has(a.id)) - Number(input.seenItemIds.has(b.id)) ||
            distance(a) - distance(b) ||
            a.id.localeCompare(b.id),
        )
        .slice(0, perTopic),
    )
    .filter((items) => items.length > 0)
    .slice(0, ERROR_PRACTICE_TOPICS);
  return Array.from({ length: perTopic }, (_, round) =>
    byTopic.flatMap((items) => items.slice(round, round + 1)),
  )
    .flat()
    .slice(0, ERROR_PRACTICE_SIZE);
}

export function selectDrillItem(
  candidates: readonly DrillCandidate[],
  usedItemIds: ReadonlySet<string>,
  attemptedItemId: string,
  skill: SkillDomain,
  conceptId?: string,
): DrillCandidate | null {
  const eligible = candidates
    .filter(
      (candidate) =>
        candidate.skill === skill &&
        candidate.itemId !== attemptedItemId &&
        !usedItemIds.has(candidate.itemId),
    )
    .sort((first, second) => first.itemId.localeCompare(second.itemId));
  const sameConcept = conceptId
    ? eligible.filter((candidate) => candidate.conceptId === conceptId)
    : [];
  return sameConcept[0] ?? eligible[0] ?? null;
}
