import { CEFR_LEVELS, type CefrLevel } from './skills.js';

export interface RecommendableScenario {
  readonly id: string;
  readonly level: CefrLevel;
  readonly topic: string;
}

export interface ScenarioRecommendationOptions {
  readonly learnerLevel: CefrLevel | null;
  /** Scenarios practised recently; they come back only when nothing else fits. */
  readonly recentIds: readonly string[];
  /** Rotation seed, e.g. `${userId}|${utcDay}`: stable within a day, new picks the next. */
  readonly seed: string;
  readonly limit: number;
}

/** Share of picks one CEFR step above the learner (i+1 stretch). */
const STRETCH_SHARE = 0.25;
/** At most this share of the picks from one topic, so the list feels varied. */
const MAX_TOPIC_SHARE = 0.25;

function hash(text: string): number {
  // FNV-1a: tiny, deterministic, good enough to shuffle a list.
  let value = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

function shuffled<T extends RecommendableScenario>(items: readonly T[], seed: string): T[] {
  return items
    .map((item) => ({ item, key: hash(`${seed}|${item.id}`) }))
    .sort((left, right) => left.key - right.key)
    .map(({ item }) => item);
}

function bands(learnerLevel: CefrLevel | null): { core: CefrLevel[]; stretch: CefrLevel[] } {
  if (!learnerLevel) return { core: ['A1'], stretch: ['A2'] };
  const rank = CEFR_LEVELS.indexOf(learnerLevel);
  const at = (offset: number): CefrLevel[] => {
    const level = CEFR_LEVELS[rank + offset];
    return level ? [level] : [];
  };
  const stretch = at(1);
  // At C1 there is nothing above: stretch with B2 review instead.
  return { core: [learnerLevel], stretch: stretch.length > 0 ? stretch : at(-1) };
}

function pickVaried<T extends RecommendableScenario>(
  pool: readonly T[],
  count: number,
  topicCap: number,
  perTopic: Map<string, number>,
  taken: Set<string>,
): T[] {
  const picks: T[] = [];
  for (const scenario of pool) {
    if (picks.length >= count) break;
    if (taken.has(scenario.id)) continue;
    if ((perTopic.get(scenario.topic) ?? 0) >= topicCap) continue;
    picks.push(scenario);
    taken.add(scenario.id);
    perTopic.set(scenario.topic, (perTopic.get(scenario.topic) ?? 0) + 1);
  }
  return picks;
}

/**
 * Daily conversation suggestions: mostly at the learner's level plus an i+1 stretch, varied by
 * topic, skipping recently practised scenarios, shuffled deterministically per seed.
 */
export function recommendScenarios<T extends RecommendableScenario>(
  scenarios: readonly T[],
  options: ScenarioRecommendationOptions,
): T[] {
  const limit = Math.max(0, options.limit);
  const recent = new Set(options.recentIds);
  const { core, stretch } = bands(options.learnerLevel);
  const fresh = shuffled(
    scenarios.filter((scenario) => !recent.has(scenario.id)),
    options.seed,
  );
  const topicCap = Math.max(1, Math.ceil(limit * MAX_TOPIC_SHARE));
  const perTopic = new Map<string, number>();
  const taken = new Set<string>();

  const stretchCount = Math.round(limit * STRETCH_SHARE);
  const picks = [
    ...pickVaried(
      fresh.filter((s) => core.includes(s.level)),
      limit - stretchCount,
      topicCap,
      perTopic,
      taken,
    ),
  ];
  picks.push(
    ...pickVaried(
      fresh.filter((s) => stretch.includes(s.level)),
      limit - picks.length,
      topicCap,
      perTopic,
      taken,
    ),
  );
  // Small banks or many recent sessions: relax the topic cap, then allow repeats, never empty.
  const inBand = (s: T) => core.includes(s.level) || stretch.includes(s.level);
  picks.push(...pickVaried(fresh.filter(inBand), limit - picks.length, limit, perTopic, taken));
  picks.push(
    ...pickVaried(
      shuffled(scenarios.filter(inBand), options.seed),
      limit - picks.length,
      limit,
      perTopic,
      taken,
    ),
  );
  return picks.slice(0, limit);
}
