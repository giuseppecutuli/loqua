import type { AssessmentItem } from './assessment.js';
import { splitPassage } from './passage.js';
import { rankBySeed } from './presentation-order.js';
import type { CefrLevel, SkillDomain } from './skills.js';

// A mock exam: a fixed mix at one level, texts and recordings kept with all their questions,
// no hints and no corrections until the end.

export const EXAM_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const satisfies readonly CefrLevel[];
export type ExamLevel = (typeof EXAM_LEVELS)[number];

/** Usual pass mark of general English exams. */
export const EXAM_PASS_RATIO = 0.6;

interface ExamSection {
  readonly skills: readonly SkillDomain[];
  readonly size: number;
}

const EXAM_SECTIONS: readonly ExamSection[] = [
  { skills: ['reading'], size: 4 },
  { skills: ['listening'], size: 4 },
  { skills: ['grammar'], size: 4 },
  { skills: ['vocabulary'], size: 3 },
  { skills: ['writing'], size: 1 },
  { skills: ['speaking'], size: 1 },
];

export function isExamLevel(value: unknown): value is ExamLevel {
  return EXAM_LEVELS.some((level) => level === value);
}

export interface ExamInput {
  readonly items: readonly AssessmentItem[];
  readonly level: ExamLevel;
  readonly seenItemIds: readonly string[];
  readonly seed: string;
}

/** Questions on the same passage or recording share a source; any other item is its own. */
function sourceOf(item: AssessmentItem): string {
  if (item.audioText) return `audio:${item.audioText}`;
  const { passage } = splitPassage(item.prompt);
  return passage === null ? item.id : `text:${passage}`;
}

function pickSection(input: ExamInput, section: ExamSection, seen: ReadonlySet<string>) {
  const pool = input.items.filter(
    (item) => item.cefrLevel === input.level && section.skills.includes(item.skill),
  );
  const groups = new Map<string, readonly AssessmentItem[]>();
  for (const item of pool) {
    const source = sourceOf(item);
    groups.set(source, [...(groups.get(source) ?? []), item]);
  }
  const isNew = (group: readonly AssessmentItem[]) => group.every((item) => !seen.has(item.id));
  const shuffled = rankBySeed([...groups.values()], `${input.seed}|${section.skills.join()}`);
  // Fresh sources first, longer sets of questions before single ones.
  const ordered = [...shuffled].sort(
    (a, b) => Number(isNew(b)) - Number(isNew(a)) || b.length - a.length,
  );
  const picked: AssessmentItem[] = [];
  const concepts = new Set<string>();
  for (const group of ordered) {
    if (picked.length >= section.size) break;
    const first = group[0];
    // One question per topic, so four grammar items do not all test the same rule.
    if (group.length === 1 && first && concepts.has(first.conceptId)) continue;
    if (first) concepts.add(first.conceptId);
    picked.push(...group.slice(0, section.size - picked.length));
  }
  return picked;
}

export function buildExam(input: ExamInput): readonly AssessmentItem[] {
  const seen = new Set(input.seenItemIds);
  return EXAM_SECTIONS.flatMap((section) => pickSection(input, section, seen));
}

export interface ExamAnswer {
  readonly skill: SkillDomain;
  readonly correct: boolean;
}

export interface ExamSkillScore {
  readonly skill: SkillDomain;
  readonly correct: number;
  readonly total: number;
}

export interface ExamReport {
  readonly correct: number;
  readonly total: number;
  readonly passed: boolean;
  readonly skills: readonly ExamSkillScore[];
}

/** Skipped questions are answers too: they count as wrong, like a blank on paper. */
export function examReport(answers: readonly ExamAnswer[]): ExamReport {
  const correct = answers.filter((answer) => answer.correct).length;
  const skills = [...new Set(answers.map((answer) => answer.skill))].map((skill) => {
    const own = answers.filter((answer) => answer.skill === skill);
    return { skill, correct: own.filter((answer) => answer.correct).length, total: own.length };
  });
  return {
    correct,
    total: answers.length,
    passed: answers.length > 0 && correct / answers.length >= EXAM_PASS_RATIO,
    skills,
  };
}
