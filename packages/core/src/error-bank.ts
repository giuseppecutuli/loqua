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

export const ERROR_PRACTICE_DAYS = 28;
export const ERROR_PRACTICE_SIZE = 10;
const ERROR_PRACTICE_TOPICS = 5;
const ERROR_PRACTICE_PER_TOPIC = 3;

export interface ErrorPracticeInput<Item extends ErrorPracticeCandidate> {
  readonly errors: readonly { readonly ruleId: string | null; readonly errorType: string }[];
  readonly candidates: readonly Item[];
  readonly seenItemIds: ReadonlySet<string>;
  /** Ability per skill id, on the item difficulty scale. */
  readonly skillThetas: Readonly<Record<string, number>>;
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
  const counts = new Map<string, number>();
  for (const error of input.errors) {
    const topic = error.ruleId ?? error.errorType;
    counts.set(topic, (counts.get(topic) ?? 0) + 1);
  }
  const distance = (item: Item) =>
    Math.abs(item.difficultyB - (input.skillThetas[item.skillId] ?? 0));
  const byTopic = [...counts]
    .sort(([topicA, a], [topicB, b]) => b - a || topicA.localeCompare(topicB))
    .map(([topic]) =>
      input.candidates
        .filter((item) => item.conceptId === topic)
        .sort(
          (a, b) =>
            Number(input.seenItemIds.has(a.id)) - Number(input.seenItemIds.has(b.id)) ||
            distance(a) - distance(b) ||
            a.id.localeCompare(b.id),
        )
        .slice(0, ERROR_PRACTICE_PER_TOPIC),
    )
    .filter((items) => items.length > 0)
    .slice(0, ERROR_PRACTICE_TOPICS);
  return Array.from({ length: ERROR_PRACTICE_PER_TOPIC }, (_, round) =>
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
