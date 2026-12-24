import { ALL_CONCEPTS } from './bank/index.js';
import { RULES } from './rule-bank.js';

/**
 * Corrections cite rules, exercises train concepts. Most rules have a concept with the same id;
 * these are the ones whose exercises live under other ids. The first concept is the closest one.
 */
const RELATED_CONCEPTS: Readonly<Record<string, readonly string[]>> = {
  'en.gram.tense.present_simple': ['concept-en-present-simple'],
  'en.gram.tense.past_simple': ['concept-en-past-simple'],
  'en.gram.tense.present_perfect': [
    'en.gram.tense.present_perfect_form',
    'en.gram.tense.present_perfect_experience',
    'concept-en-present-perfect',
  ],
  'en.gram.conditional.first': ['concept-en-first-conditional'],
  'en.gram.inversion.negative': ['concept-en-inversion'],
  'en.lex.false_friend.actually': ['en.vocab.false_friend.actually'],
  'en.lex.phrasal.look_after': ['en.vocab.phrasal.look_after'],
  'en.lex.collocation.make_do': ['en.vocab.collocation.make_do', 'concept-en-make-do'],
  'en.lex.idiom.break_the_ice': ['en.vocab.idioms'],
  'en.lex.register.formal_informal': ['en.vocab.register.nuance'],
  'en.prag.requests': ['concept-en-polite-request'],
  'en.prag.disagreeing_politely': ['concept-en-disagree'],
  'en.prag.indirectness': ['en.prag.indirectness_humor'],
  'en.disc.connectors': ['en.vocab.conv.connectors', 'en.gram.linkers.contrast'],
};

const CONCEPT_IDS = new Set(ALL_CONCEPTS.map((concept) => concept.id));

const CONCEPTS_BY_RULE = new Map(
  RULES.map((rule) => [
    rule.id,
    [rule.id, ...(RELATED_CONCEPTS[rule.id] ?? [])].filter((id) => CONCEPT_IDS.has(id)),
  ]),
);

const RULE_BY_CONCEPT = new Map(
  [...CONCEPTS_BY_RULE].flatMap(([ruleId, conceptIds]) =>
    conceptIds.map((conceptId) => [conceptId, ruleId] as const),
  ),
);

/** The concepts whose exercises train a rule, the closest first. */
export function conceptsForRule(ruleId: string): readonly string[] {
  return CONCEPTS_BY_RULE.get(ruleId) ?? [];
}

/** The rule a concept belongs to; null for vocabulary topics and other concepts without one. */
export function ruleForConcept(conceptId: string): string | null {
  return RULE_BY_CONCEPT.get(conceptId) ?? null;
}

/**
 * One name for the same difficulty wherever it shows up: a wrong exercise is filed under its
 * concept, a correction in a conversation under its rule.
 */
export function errorTopic(error: {
  readonly ruleId: string | null;
  readonly errorType: string;
}): string {
  return error.ruleId ?? ruleForConcept(error.errorType) ?? error.errorType;
}

/** The concepts to practise for a topic returned by `errorTopic`. */
export function conceptsForTopic(topic: string): readonly string[] {
  const concepts = conceptsForRule(topic);
  return concepts.length > 0 ? concepts : [topic];
}
