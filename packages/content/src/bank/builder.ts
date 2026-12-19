import type { CefrLevel, SkillDomain } from '@loqua/core';

import type { FoundationItem } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

// Shared authoring helpers for hand-written packs. Item ids are `<idPrefix>.<key>.<n>`, so a
// pack keeps stable ids as long as each concept key and the spec order stay the same.

export const LEVEL_DIFFICULTY: Record<CefrLevel, number> = {
  A1: -2,
  A2: -1,
  B1: 0,
  B2: 1,
  C1: 2,
};

const OPTION_IDS = ['a', 'b', 'c', 'd', 'e'] as const;

export interface ConceptRef {
  readonly id: string;
  readonly skill: SkillDomain;
  readonly level: CefrLevel;
  readonly key: string;
}

export interface ChoiceSpec {
  readonly prompt: string;
  /** First entry is the correct answer. */
  readonly answers: readonly string[];
  readonly explanation: string;
  readonly topic: string;
  readonly offset?: number;
}

export interface ListenSpec {
  readonly audio: string;
  readonly question: string;
  /** First entry is the correct answer. */
  readonly answers: readonly string[];
  readonly explanation: string;
  readonly topic: string;
  readonly offset?: number;
}

export interface TextSpec {
  readonly sentence: string;
  /** Short context shown in the prompt; also keeps prompts unique. */
  readonly hint: string;
  readonly explanation: string;
  readonly topic: string;
  readonly offset?: number;
}

export interface RewriteSpec {
  /** Shown to the learner, e.g. a sentence with a mistake to fix. */
  readonly prompt: string;
  /** Accepted answers, the preferred one first (max 5). Contractions are normalized by grading. */
  readonly accepted: readonly string[];
  readonly explanation: string;
  readonly topic: string;
  readonly offset?: number;
}

export interface TaskSpec {
  // What the learner must say or write.
  readonly prompt: string;
  // A short natural model answer, shown after the attempt.
  readonly sample: string;
  // One-line tip shown with the feedback.
  readonly tip: string;
  readonly topic: string;
  readonly offset?: number;
}

export interface PackBuilderOptions {
  readonly idPrefix: string;
  readonly tag: string;
  readonly register: 'casual' | 'neutral' | 'formal';
  readonly concepts: readonly Concept[];
}

// The correct answer rotates through positions so it is not always the first option.
function options(answers: readonly string[], index: number) {
  const position = index % answers.length;
  const ordered = [...answers.slice(1)];
  ordered.splice(position, 0, answers[0] ?? '');
  const mapped = ordered.map((text, i) => ({ id: OPTION_IDS[i] ?? `o${i}`, text }));
  return { options: mapped, correctOptionId: OPTION_IDS[position] ?? 'a' };
}

// Deterministic scramble: reverse, then rotate by one, so the bank never shows the answer order.
function scramble(words: readonly string[]): string[] {
  const reversed = [...words].reverse();
  return [...reversed.slice(1), reversed[0] ?? ''];
}

export function createPackBuilder(config: PackBuilderOptions) {
  function concept(id: string, key: string): ConceptRef {
    const found = config.concepts.find((entry) => entry.id === id);
    if (!found) throw new Error(`unknown concept ${id} in ${config.idPrefix}`);
    return { id, skill: found.domain, level: found.level, key };
  }

  function base(ref: ConceptRef, index: number, offset: number, topic: string, type: string) {
    return {
      id: `${config.idPrefix}.${ref.key}.${index + 1}`,
      conceptId: ref.id,
      skill: ref.skill,
      cefrLevel: ref.level,
      difficultyB: LEVEL_DIFFICULTY[ref.level] + offset,
      topic,
      register: config.register,
      tags: ['practice', config.tag, type],
    };
  }

  function choices(
    ref: ConceptRef,
    type: 'cloze' | 'reading_mcq',
    specs: readonly ChoiceSpec[],
    start = 0,
  ): FoundationItem[] {
    return specs.map((spec, index) => ({
      ...base(ref, start + index, spec.offset ?? 0, spec.topic, type),
      type,
      prompt: spec.prompt,
      ...options(spec.answers, start + index),
      explanation: spec.explanation,
    }));
  }

  function listening(ref: ConceptRef, specs: readonly ListenSpec[], start = 0): FoundationItem[] {
    return specs.map((spec, index) => ({
      ...base(ref, start + index, spec.offset ?? 0, spec.topic, 'listening_mcq'),
      type: 'listening_mcq',
      prompt: spec.question,
      audioText: spec.audio,
      ...options(spec.answers, start + index),
      explanation: spec.explanation,
    }));
  }

  function dictations(
    ref: ConceptRef,
    start: number,
    specs: readonly TextSpec[],
  ): FoundationItem[] {
    return specs.map((spec, index) => ({
      ...base(ref, start + index, spec.offset ?? 0.3, spec.topic, 'dictation'),
      type: 'dictation',
      prompt: `Listen and write what you hear: ${spec.hint}.`,
      audioText: spec.sentence,
      answerMode: 'text',
      options: [{ id: 'a', text: spec.sentence }],
      correctOptionId: 'a',
      explanation: spec.explanation,
    }));
  }

  function wordOrders(
    ref: ConceptRef,
    start: number,
    specs: readonly TextSpec[],
  ): FoundationItem[] {
    return specs.map((spec, index) => {
      const words = spec.sentence.replace(/[.?!]$/, '').split(' ');
      return {
        ...base(ref, start + index, spec.offset ?? 0.2, spec.topic, 'word_order'),
        type: 'word_order',
        prompt: `Put the words in order: ${spec.hint}.`,
        answerMode: 'order',
        wordBank: scramble(words),
        options: [{ id: 'a', text: spec.sentence }],
        correctOptionId: 'a',
        explanation: spec.explanation,
      };
    });
  }

  function rewrites(
    ref: ConceptRef,
    start: number,
    specs: readonly RewriteSpec[],
  ): FoundationItem[] {
    return specs.map((spec, index) => ({
      ...base(ref, start + index, spec.offset ?? 0.4, spec.topic, 'transformation'),
      type: 'transformation',
      prompt: spec.prompt,
      answerMode: 'text',
      options: spec.accepted.map((text, i) => ({ id: OPTION_IDS[i] ?? `o${i}`, text })),
      correctOptionId: 'a',
      explanation: spec.explanation,
    }));
  }

  function tasks(
    ref: ConceptRef,
    mode: 'write' | 'speak',
    specs: readonly TaskSpec[],
    start = 0,
  ): FoundationItem[] {
    const type = mode === 'write' ? 'free_writing' : 'roleplay';
    return specs.map((spec, index) => ({
      ...base(ref, start + index, spec.offset ?? 0, spec.topic, type),
      type,
      prompt: spec.prompt,
      answerMode: mode,
      options: [{ id: 'a', text: spec.sample }],
      correctOptionId: 'a',
      explanation: spec.tip,
    }));
  }

  return { concept, choices, listening, dictations, wordOrders, rewrites, tasks };
}
