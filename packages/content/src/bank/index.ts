import type { FoundationItem, FoundationItemPack } from '../item-bank.js';
import { CONCEPTS, type Concept } from '../knowledge-graph.js';
import { applyRevisions, type ItemRevisions } from '../revisions.js';

import { ASSESSMENT_A1A2_BANK } from './assessment-a1a2.js';
import { ASSESSMENT_B1_BANK } from './assessment-b1.js';
import { ASSESSMENT_B2_BANK } from './assessment-b2.js';
import { ASSESSMENT_C1_BANK } from './assessment-c1.js';
import { DEPTH_GRAMMAR_A1A2_BANK } from './depth-grammar-a1a2.js';
import { DEPTH_GRAMMAR_B1C1_BANK } from './depth-grammar-b1c1.js';
import {
  DEPTH_READING_PRAGMATICS_BANK,
  DEPTH_READING_PRAGMATICS_CONCEPTS,
} from './depth-reading-pragmatics.js';
import { COMMON_ERROR_CONCEPTS, COMMON_ERRORS_BANK } from './common-errors.js';
import { CONVERSATION_BANK, CONVERSATION_CONCEPTS } from './conversation.js';
import { LISTENING_LIFE_BANK, LISTENING_LIFE_CONCEPTS } from './listening-life.js';
import { GENERATED_BANK } from './generated.js';
import { LISTENING_MORE_BANK, LISTENING_MORE_CONCEPTS } from './listening-more.js';
import { PLAIN_SPEECH_BANK, PLAIN_SPEECH_CONCEPTS } from './plain-speech.js';
import { PRODUCTION_TASKS_BANK } from './production-tasks.js';
import { PRODUCTION_TASKS_MORE_BANK } from './production-tasks-more.js';
import { EVERYDAY_VOCAB_BANK, EVERYDAY_VOCAB_CONCEPTS } from './everyday-vocab.js';
import { DEPTH_VOCABULARY_BANK, DEPTH_VOCABULARY_CONCEPTS } from './depth-vocabulary.js';
import { EXERCISE_MODES_BANK } from './exercise-modes.js';
import { GRAMMAR_BANK } from './grammar.js';
import { LEGACY_GRAMMAR_DEPTH_BANK } from './legacy-grammar-depth.js';
import { LISTENING_BANK } from './listening.js';
import { LEGACY_CONCEPTS } from './legacy-concepts.js';
import { MISSING_CONCEPTS_BANK } from './missing-concepts.js';
import { M2_PRACTICE_A_BANK } from './m2-practice-a.js';
import { M2_PRACTICE_B_BANK } from './m2-practice-b.js';
import { M2_PRACTICE_C_BANK } from './m2-practice-c.js';
import { M2_LISTENING_BANK } from './m2-listening.js';
import { PRODUCTION_MODES_BANK } from './production-modes.js';
import { READING_PRAGMATICS_BANK } from './reading-pragmatics.js';
import REVISIONS_JSON from './revisions.json' with { type: 'json' };
import { VOCAB_TOPICS_A2B1_BANK, VOCAB_TOPICS_A2B1_CONCEPTS } from './vocab-topics-a2b1.js';
import { VOCAB_TOPICS_B2C1_BANK, VOCAB_TOPICS_B2C1_CONCEPTS } from './vocab-topics-b2c1.js';
import { GRAMMAR_MORE_BANK, GRAMMAR_MORE_CONCEPTS } from './grammar-more.js';
import { GRAMMAR_BASICS_BANK, GRAMMAR_BASICS_CONCEPTS } from './grammar-basics.js';
import { GRAMMAR_CHOICES_BANK, GRAMMAR_CHOICES_CONCEPTS } from './grammar-choices.js';
import { READING_MORE_BANK, READING_MORE_CONCEPTS } from './reading-more.js';
import { LISTENING_LONG_BANK, LISTENING_LONG_CONCEPTS } from './listening-long.js';
import { PRODUCTION_TOPICS_BANK, PRODUCTION_TOPICS_CONCEPTS } from './production-topics.js';
import { RULE_GAPS_BANK, RULE_GAPS_CONCEPTS } from './rule-gaps.js';
import { VOCABULARY_BANK } from './vocabulary.js';

export {
  ASSESSMENT_A1A2_BANK,
  ASSESSMENT_B1_BANK,
  ASSESSMENT_B2_BANK,
  ASSESSMENT_C1_BANK,
  CONVERSATION_BANK,
  COMMON_ERROR_CONCEPTS,
  COMMON_ERRORS_BANK,
  LISTENING_LIFE_BANK,
  LISTENING_LIFE_CONCEPTS,
  LISTENING_MORE_BANK,
  LISTENING_MORE_CONCEPTS,
  GENERATED_BANK,
  PLAIN_SPEECH_BANK,
  PLAIN_SPEECH_CONCEPTS,
  PRODUCTION_TASKS_BANK,
  PRODUCTION_TASKS_MORE_BANK,
  EVERYDAY_VOCAB_BANK,
  EVERYDAY_VOCAB_CONCEPTS,
  CONVERSATION_CONCEPTS,
  DEPTH_GRAMMAR_A1A2_BANK,
  DEPTH_GRAMMAR_B1C1_BANK,
  DEPTH_READING_PRAGMATICS_BANK,
  DEPTH_READING_PRAGMATICS_CONCEPTS,
  DEPTH_VOCABULARY_BANK,
  DEPTH_VOCABULARY_CONCEPTS,
  EXERCISE_MODES_BANK,
  GRAMMAR_BANK,
  LEGACY_GRAMMAR_DEPTH_BANK,
  LISTENING_BANK,
  M2_LISTENING_BANK,
  M2_PRACTICE_A_BANK,
  M2_PRACTICE_B_BANK,
  M2_PRACTICE_C_BANK,
  MISSING_CONCEPTS_BANK,
  PRODUCTION_MODES_BANK,
  READING_PRAGMATICS_BANK,
  VOCABULARY_BANK,
  PRODUCTION_TOPICS_BANK,
  PRODUCTION_TOPICS_CONCEPTS,
  LISTENING_LONG_BANK,
  LISTENING_LONG_CONCEPTS,
  READING_MORE_BANK,
  READING_MORE_CONCEPTS,
  GRAMMAR_MORE_BANK,
  GRAMMAR_MORE_CONCEPTS,
  VOCAB_TOPICS_B2C1_BANK,
  VOCAB_TOPICS_B2C1_CONCEPTS,
  VOCAB_TOPICS_A2B1_BANK,
  VOCAB_TOPICS_A2B1_CONCEPTS,
  RULE_GAPS_BANK,
  RULE_GAPS_CONCEPTS,
  GRAMMAR_BASICS_BANK,
  GRAMMAR_BASICS_CONCEPTS,
  GRAMMAR_CHOICES_BANK,
  GRAMMAR_CHOICES_CONCEPTS,
};

export const FOUNDATION_BANKS: readonly FoundationItemPack[] = [
  GRAMMAR_BANK,
  VOCABULARY_BANK,
  READING_PRAGMATICS_BANK,
  MISSING_CONCEPTS_BANK,
  ASSESSMENT_A1A2_BANK,
  ASSESSMENT_B1_BANK,
  ASSESSMENT_B2_BANK,
  ASSESSMENT_C1_BANK,
  DEPTH_GRAMMAR_A1A2_BANK,
  DEPTH_GRAMMAR_B1C1_BANK,
  DEPTH_READING_PRAGMATICS_BANK,
  DEPTH_VOCABULARY_BANK,
  LEGACY_GRAMMAR_DEPTH_BANK,
  LISTENING_BANK,
  M2_PRACTICE_A_BANK,
  M2_PRACTICE_B_BANK,
  M2_PRACTICE_C_BANK,
  M2_LISTENING_BANK,
  EXERCISE_MODES_BANK,
  PRODUCTION_MODES_BANK,
  CONVERSATION_BANK,
  COMMON_ERRORS_BANK,
  LISTENING_LIFE_BANK,
  PLAIN_SPEECH_BANK,
  EVERYDAY_VOCAB_BANK,
  PRODUCTION_TASKS_BANK,
  PRODUCTION_TASKS_MORE_BANK,
  LISTENING_MORE_BANK,
  GENERATED_BANK,
  VOCAB_TOPICS_A2B1_BANK,
  VOCAB_TOPICS_B2C1_BANK,
  GRAMMAR_MORE_BANK,
  READING_MORE_BANK,
  LISTENING_LONG_BANK,
  PRODUCTION_TOPICS_BANK,
  RULE_GAPS_BANK,
  GRAMMAR_BASICS_BANK,
  GRAMMAR_CHOICES_BANK,
];

const ALL_CONCEPTS_BY_ID = new Map(
  [
    ...CONCEPTS,
    ...LEGACY_CONCEPTS,
    ...DEPTH_READING_PRAGMATICS_CONCEPTS,
    ...DEPTH_VOCABULARY_CONCEPTS,
    ...CONVERSATION_CONCEPTS,
    ...COMMON_ERROR_CONCEPTS,
    ...LISTENING_LIFE_CONCEPTS,
    ...LISTENING_MORE_CONCEPTS,
    ...PLAIN_SPEECH_CONCEPTS,
    ...EVERYDAY_VOCAB_CONCEPTS,
    ...VOCAB_TOPICS_A2B1_CONCEPTS,
    ...VOCAB_TOPICS_B2C1_CONCEPTS,
    ...GRAMMAR_MORE_CONCEPTS,
    ...READING_MORE_CONCEPTS,
    ...LISTENING_LONG_CONCEPTS,
    ...PRODUCTION_TOPICS_CONCEPTS,
    ...RULE_GAPS_CONCEPTS,
    ...GRAMMAR_BASICS_CONCEPTS,
    ...GRAMMAR_CHOICES_CONCEPTS,
  ].map((concept) => [concept.id, concept]),
);

export const ALL_CONCEPTS: readonly Concept[] = [...ALL_CONCEPTS_BY_ID.values()];

const REVISIONS: ItemRevisions = REVISIONS_JSON;

/** The banks as authored, before the editorial review. */
export const SOURCE_ITEMS: readonly FoundationItem[] = FOUNDATION_BANKS.flatMap(
  (bank) => bank.items,
);

export const FOUNDATION_ITEMS: readonly FoundationItem[] = applyRevisions(SOURCE_ITEMS, REVISIONS);

/** Items a review withdrew: copies already seeded must be retired, not left behind. */
export const RETIRED_ITEM_IDS: readonly string[] = SOURCE_ITEMS.filter(
  (item) => Object.hasOwn(REVISIONS, item.id) && REVISIONS[item.id]?.retire,
).map((item) => item.id);
