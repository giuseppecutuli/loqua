import {
  CEFR_LEVELS,
  recommendScenarios,
  type CefrLevel,
  type ConversationScenarioList,
  type ConversationScenarioView,
} from '@loqua/core';
import { SCENARIO_TOPICS, type ConversationScenario } from '@loqua/content';

/** Daily suggestions shown on the Talk tab. */
export const RECOMMENDED_SCENARIOS = 12;
/** A scenario practised within this window is not suggested again (unless nothing else fits). */
export const RECENT_SCENARIO_DAYS = 14;
export const SCENARIO_PAGE_SIZE = 20;
export const SCENARIO_PAGE_MAX = 50;

export interface ScenarioListQuery {
  readonly level?: CefrLevel;
  readonly topic?: string;
  readonly cursor?: number;
  readonly limit?: number;
}

export interface ScenarioListContext {
  readonly userId: string;
  readonly learnerLevel: CefrLevel | null;
  readonly recentIds: readonly string[];
  readonly now: Date;
}

export function scenarioView(scenario: ConversationScenario): ConversationScenarioView {
  return {
    id: scenario.id,
    level: scenario.level,
    title: scenario.title,
    setting: scenario.setting,
    goal: scenario.goal,
    learnerRole: scenario.learnerRole,
    tutorRole: scenario.tutorRole,
    register: scenario.register,
    topic: scenario.topic,
    targetPhrases: [...scenario.targetPhrases],
    openingLine: scenario.openingLine,
    maxTurns: scenario.maxTurns,
  };
}

function facets(scenarios: readonly ConversationScenario[], level?: CefrLevel) {
  const inLevel = level ? scenarios.filter((scenario) => scenario.level === level) : scenarios;
  return {
    topics: SCENARIO_TOPICS.map((topic) => ({
      topic,
      count: inLevel.filter((scenario) => scenario.topic === topic).length,
    })).filter((entry) => entry.count > 0),
    levels: CEFR_LEVELS.map((entry) => ({
      level: entry,
      count: scenarios.filter((scenario) => scenario.level === entry).length,
    })).filter((entry) => entry.count > 0),
  };
}

/**
 * Talk tab listing. Without filters: a small daily set fitted to the learner (never the whole
 * bank). With a level or topic: one page of the filtered bank in a stable order.
 */
export function listScenarios(
  bank: readonly ConversationScenario[],
  query: ScenarioListQuery,
  context: ScenarioListContext,
): ConversationScenarioList {
  if (!query.level && !query.topic) {
    const picks = recommendScenarios(bank, {
      learnerLevel: context.learnerLevel,
      recentIds: context.recentIds,
      seed: `${context.userId}|${context.now.toISOString().slice(0, 10)}`,
      limit: RECOMMENDED_SCENARIOS,
    });
    return {
      scenarios: picks.map(scenarioView),
      mode: 'recommended',
      nextCursor: null,
      total: picks.length,
      ...facets(bank, context.learnerLevel ?? undefined),
    };
  }

  const recent = new Set(context.recentIds);
  const filtered = bank
    .filter(
      (scenario) =>
        (!query.level || scenario.level === query.level) &&
        (!query.topic || scenario.topic === query.topic),
    )
    // Unpractised first, then by title, so paging is stable and fresh situations surface first.
    .sort(
      (left, right) =>
        Number(recent.has(left.id)) - Number(recent.has(right.id)) ||
        left.title.localeCompare(right.title),
    );
  const cursor = Math.max(0, query.cursor ?? 0);
  const limit = Math.min(SCENARIO_PAGE_MAX, Math.max(1, query.limit ?? SCENARIO_PAGE_SIZE));
  const page = filtered.slice(cursor, cursor + limit);
  return {
    scenarios: page.map(scenarioView),
    mode: 'browse',
    nextCursor: cursor + limit < filtered.length ? cursor + limit : null,
    total: filtered.length,
    ...facets(bank, query.level),
  };
}
