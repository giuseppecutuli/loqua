import {
  AiGatewayError,
  scenarioGenerateOutputSchema,
  scenarioGeneratePrompt,
  type AiGateway,
  type ScenarioGenerateInput,
  type ScenarioGenerateOutput,
} from '@loqua/ai';
import {
  isNearDuplicate,
  SCENARIO_DOMAINS,
  toScenario,
  validateScenarioDraft,
  type ConversationScenario,
  type ScenarioBatch,
  type ScenarioBatchEntry,
  type ScenarioGenerationSpec,
} from '@loqua/content';

/** How many earlier titles of the same domain the model sees, to steer away from repeats. */
const AVOID_TITLES = 60;

export interface ScenarioBatchProgress {
  readonly done: number;
  readonly total: number;
  readonly spec: ScenarioGenerationSpec;
  readonly accepted: number;
  readonly rejected: number;
  readonly costUsd: number;
  readonly snapshot: ScenarioBatch;
}

export interface RunScenarioBatchOptions {
  readonly ai: AiGateway;
  readonly specs: readonly ScenarioGenerationSpec[];
  /** Approved and pending scenarios already in the bank, for dedupe and avoid lists. */
  readonly existing: readonly ConversationScenario[];
  readonly language: {
    readonly targetLang: string;
    readonly nativeLang: string;
    readonly proficiencyFramework: string;
  };
  readonly batchId: string;
  readonly model: string;
  readonly concurrency?: number;
  readonly now: () => Date;
  readonly onProgress?: (progress: ScenarioBatchProgress) => void;
}

/**
 * Generates scenario drafts through the AI gateway, keeps those that pass deterministic checks
 * and dedupe, and returns them as a pending batch for human review. Never publishes anything.
 */
export async function runScenarioBatch(options: RunScenarioBatchOptions): Promise<ScenarioBatch> {
  const known: ConversationScenario[] = [...options.existing];
  const ids = new Set(known.map((scenario) => scenario.id));
  const items: ScenarioBatchEntry[] = [];
  const rejected: { reason: string; title: string }[] = [];
  let costUsd = 0;
  let done = 0;
  let stopped = false;
  const createdAt = options.now().toISOString();
  const snapshot = (): ScenarioBatch => ({
    batchId: options.batchId,
    createdAt,
    model: options.model,
    costUsd,
    items: [...items],
    rejected: [...rejected],
  });

  const runSpec = async (spec: ScenarioGenerationSpec): Promise<void> => {
    const domain = SCENARIO_DOMAINS.find((entry) => entry.id === spec.domainId);
    if (!domain) {
      rejected.push({ reason: 'unknown_domain', title: spec.domainId });
      return;
    }
    const input: ScenarioGenerateInput = {
      ...options.language,
      domain: { id: domain.id, label: domain.label, hints: [...domain.hints] },
      level: spec.level,
      count: spec.count,
      registers: [...new Set(spec.registers)],
      angles: [...spec.angles],
      avoidTitles: known
        .filter((scenario) => scenario.domain === domain.id)
        .slice(-AVOID_TITLES)
        .map((scenario) => scenario.title),
    };
    let accepted = 0;
    let dropped = 0;
    try {
      const result = await options.ai.call<ScenarioGenerateInput, ScenarioGenerateOutput>({
        promptId: scenarioGeneratePrompt.id,
        promptVersion: scenarioGeneratePrompt.version,
        tier: 'fast',
        input,
        schema: scenarioGenerateOutputSchema,
        maxRepairs: 2,
      });
      costUsd += result.meta.costUsd;
      for (const draft of result.data.scenarios.slice(0, spec.count)) {
        const reason =
          validateScenarioDraft(draft, spec.level, spec.registers) ??
          (isNearDuplicate(
            draft,
            known.filter(
              (scenario) => scenario.level === spec.level || scenario.domain === domain.id,
            ),
          )
            ? 'near_duplicate'
            : null);
        if (reason) {
          rejected.push({ reason, title: draft.title });
          dropped += 1;
          continue;
        }
        const scenario = toScenario(draft, domain, spec.level, options.language.targetLang, ids);
        ids.add(scenario.id);
        known.push(scenario);
        items.push({ status: 'pending', scenario });
        accepted += 1;
      }
    } catch (error) {
      const code = error instanceof AiGatewayError ? error.code : 'unexpected';
      rejected.push({
        reason: `generation_failed:${code}`,
        title: `${spec.domainId}/${spec.level}`,
      });
      if (code === 'budget_blocked') stopped = true;
    }
    done += 1;
    options.onProgress?.({
      done,
      total: options.specs.length,
      spec,
      accepted,
      rejected: dropped,
      costUsd,
      snapshot: snapshot(),
    });
  };

  let next = 0;
  const worker = async (): Promise<void> => {
    while (!stopped && next < options.specs.length) {
      const spec = options.specs[next];
      next += 1;
      if (spec) await runSpec(spec);
    }
  };
  const lanes = Math.max(1, Math.min(options.concurrency ?? 6, options.specs.length));
  await Promise.all(Array.from({ length: lanes }, () => worker()));
  return snapshot();
}
