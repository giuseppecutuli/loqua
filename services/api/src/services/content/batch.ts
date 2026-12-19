import {
  AiGatewayError,
  exerciseGenerateOutputSchema,
  type AiGateway,
  type ExerciseGenerateInput,
  type ExerciseGenerateOutput,
} from '@loqua/ai';
import {
  acceptGeneratedDrafts,
  RULES,
  type Concept,
  type DraftRejection,
  type FoundationItem,
  type GenerationBatch,
  type GenerationBatchItem,
  type GenerationSpec,
} from '@loqua/content';

export const EXERCISE_GENERATE_PROMPT = { id: 'exercise.generate', version: 1 } as const;
const AVOID_PROMPTS = 40;
const AVOID_PROMPT_CHARS = 400;

export interface BatchLanguage {
  readonly targetLang: string;
  readonly nativeLang: string;
  readonly explanationMode: 'target_simple' | 'native';
  readonly proficiencyFramework: string;
}

export interface GenerationRunOptions {
  readonly ai: AiGateway;
  readonly specs: readonly GenerationSpec[];
  readonly concepts: readonly Concept[];
  /** Every item that new drafts must not duplicate: the bank plus pending batches. */
  readonly existing: readonly FoundationItem[];
  readonly language: BatchLanguage;
  /** Hard stop for the run; checked before each call against the cost so far. */
  readonly maxUsd: number;
  readonly batchId: string;
  readonly model: string;
  readonly now: () => Date;
  readonly onProgress?: (event: GenerationProgress) => void;
}

export interface GenerationProgress {
  readonly index: number;
  readonly total: number;
  readonly conceptId: string;
  readonly accepted: number;
  readonly rejected: number;
  readonly costUsd: number;
}

function avoidPrompts(items: readonly FoundationItem[], conceptId: string): string[] {
  return items
    .filter((item) => item.conceptId === conceptId)
    .slice(-AVOID_PROMPTS)
    .map((item) => (item.audioText ? `${item.audioText} ${item.prompt}` : item.prompt))
    .map((text) => text.slice(0, AVOID_PROMPT_CHARS));
}

export async function runGenerationBatch(options: GenerationRunOptions): Promise<GenerationBatch> {
  const byId = new Map(options.concepts.map((concept) => [concept.id, concept]));
  const known: FoundationItem[] = [...options.existing];
  const items: GenerationBatchItem[] = [];
  const rejected: DraftRejection[] = [];
  let costUsd = 0;
  let lastCallUsd = 0;

  for (const [index, spec] of options.specs.entries()) {
    if (costUsd + lastCallUsd > options.maxUsd) break;
    const concept = byId.get(spec.conceptId);
    if (!concept || concept.domain === 'speaking' || concept.domain === 'writing') {
      rejected.push({ prompt: spec.conceptId, reason: 'generation_failed', detail: 'concept' });
      continue;
    }
    const input: ExerciseGenerateInput = {
      ...options.language,
      concept: {
        id: concept.id,
        label: concept.title,
        description: concept.description,
        ruleId: RULES.find((rule) => rule.id === concept.id)?.id ?? null,
        skill: concept.domain,
        cefrLevel: concept.level,
      },
      purpose: spec.purpose,
      types: [...spec.types],
      count: spec.count,
      topics: [...spec.topics],
      avoidPrompts: avoidPrompts(known, concept.id),
    };

    let accepted = 0;
    let dropped = 0;
    try {
      const result = await options.ai.call<ExerciseGenerateInput, ExerciseGenerateOutput>({
        promptId: EXERCISE_GENERATE_PROMPT.id,
        promptVersion: EXERCISE_GENERATE_PROMPT.version,
        tier: 'fast',
        input,
        schema: exerciseGenerateOutputSchema,
        maxRepairs: 2,
      });
      lastCallUsd = result.meta.costUsd;
      costUsd += result.meta.costUsd;
      const { batchSelfCheck } = result.data;
      if (!batchSelfCheck.allUniqueAnswers || !batchSelfCheck.noDuplicates) {
        for (const draft of result.data.items) {
          rejected.push({ prompt: draft.prompt, reason: 'self_check', detail: 'batch' });
        }
        dropped = result.data.items.length;
      } else {
        const outcome = acceptGeneratedDrafts({
          drafts: result.data.items,
          spec,
          concept,
          existing: known,
        });
        for (const item of outcome.accepted) {
          items.push({ status: 'pending', purpose: spec.purpose, item });
          known.push(item);
        }
        rejected.push(...outcome.rejected);
        accepted = outcome.accepted.length;
        dropped = outcome.rejected.length;
      }
    } catch (error) {
      const detail = error instanceof AiGatewayError ? error.code : 'unexpected';
      rejected.push({ prompt: spec.conceptId, reason: 'generation_failed', detail });
      if (error instanceof AiGatewayError && error.code === 'budget_blocked') break;
    }
    options.onProgress?.({
      index,
      total: options.specs.length,
      conceptId: spec.conceptId,
      accepted,
      rejected: dropped,
      costUsd,
    });
  }

  return {
    batchId: options.batchId,
    createdAt: options.now().toISOString(),
    promptId: EXERCISE_GENERATE_PROMPT.id,
    promptVersion: EXERCISE_GENERATE_PROMPT.version,
    model: options.model,
    costUsd: Math.round(costUsd * 1_000_000) / 1_000_000,
    items,
    rejected,
  };
}
