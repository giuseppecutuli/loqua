import {
  assessmentItemSchema,
  cefrLevelSchema,
  isAnswerMode,
  itemSummarySchema,
  placementResultSchema,
  placementStageSchema,
  placementStateSchema,
  skillDomainSchema,
  speakingTaskSchema,
  writingEvaluationSchema,
  writingTaskSchema,
  type AnswerMode,
  type AssessmentItem,
  type CefrLevel,
  type ItemSummary,
  type PlacementResult,
  type PlacementState,
  type SkillDomain,
  type SpeakingTask,
  type WritingEvaluation,
  type WritingTask,
} from '@loqua/core';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

export interface PlacementRaw {
  readonly state: PlacementState;
  readonly items: Record<string, AssessmentItem>;
  readonly currentItemId: string | null;
  readonly stage: 'objective' | 'writing' | 'speaking' | 'completed';
  readonly writingTask?: WritingTask;
  readonly speakingTask?: SpeakingTask;
  readonly speakingIndex?: number;
  readonly speakingEvaluations?: readonly WritingEvaluation[];
  readonly speakingTranscripts?: readonly string[];
  readonly writingText?: string;
  readonly writingEvaluation?: WritingEvaluation;
  readonly result?: PlacementResult;
}

export type PlacementStatus = 'in_progress' | 'completed' | 'abandoned';

export interface PlacementRecord {
  readonly id: string;
  readonly userId: string;
  readonly profileId: string;
  readonly targetLang: string;
  readonly status: PlacementStatus;
  readonly overallLevel: CefrLevel | null;
  readonly confidence: number | null;
  readonly raw: PlacementRaw;
  readonly createdAt: string;
  readonly completedAt: string | null;
}

export interface AssessmentScoreRecord {
  readonly id: string;
  readonly assessmentId: string;
  readonly dimension: SkillDomain;
  readonly score: number;
  readonly confidence: number;
  readonly notes: string | null;
  readonly createdAt: string;
}

export interface LevelEventRecord {
  readonly id: string;
  readonly userId: string;
  readonly profileId: string;
  readonly skillId: string | null;
  readonly fromLevel: CefrLevel | null;
  readonly toLevel: CefrLevel | null;
  readonly reason:
    'placement' | 'test_out' | 'promotion' | 'remediation' | 'challenge_pass' | 'challenge_fail';
  readonly detail: Record<string, unknown>;
  readonly createdAt: string;
}

export interface SkillStateRecord {
  readonly userId: string;
  readonly skillId: string;
  readonly theta: number;
  readonly se: number;
  readonly nObs: number;
  readonly mastery: number;
  readonly lastSeenAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ConceptStateRecord {
  readonly userId: string;
  readonly conceptId: string;
  readonly mastery: number;
  readonly evidenceCount: number;
  readonly lastSeenAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CompleteAssessmentInput {
  readonly assessment: PlacementRecord;
  readonly scores: readonly AssessmentScoreRecord[];
  readonly levelEvents: readonly LevelEventRecord[];
  readonly skills: readonly SkillStateRecord[];
  readonly concepts: readonly ConceptStateRecord[];
}

export interface SkillProgressRecord {
  readonly skill: SkillDomain;
  readonly theta: number;
  readonly se: number;
  readonly nObs: number;
  readonly mastery: number;
  readonly lastSeenAt: string | null;
}

export interface LevelEventSummaryRecord {
  readonly id: string;
  readonly reason: LevelEventRecord['reason'];
  readonly fromLevel: CefrLevel | null;
  readonly toLevel: CefrLevel | null;
  readonly skill: SkillDomain | null;
  readonly createdAt: string;
}

export interface LatestAssessmentRecord {
  readonly overallLevel: CefrLevel | null;
  readonly overallRange: string | null;
  readonly confidence: number;
  readonly completedAt: string;
  readonly priorities: PlacementResult['priorities'];
}

export interface AssessmentHistoryRecord {
  readonly overallLevel: CefrLevel | null;
  readonly confidence: number;
  readonly completedAt: string;
}

export interface ProgressSnapshot {
  readonly latest: LatestAssessmentRecord | null;
  readonly skills: readonly SkillProgressRecord[];
  readonly events: readonly LevelEventSummaryRecord[];
  readonly history: readonly AssessmentHistoryRecord[];
}

export interface GeneratedItemInput {
  readonly item: AssessmentItem;
  readonly ownerUserId: string;
  readonly profileId: string;
  readonly nativeLang: string;
  readonly expiresAt: string;
  readonly promptId: string;
  readonly promptVersion: number;
  readonly generationReason: string;
  readonly createdAt: string;
}

export interface AssessmentStore {
  /** The whole bank with its texts, about 2 MB: only for whole-bank work such as an exam. */
  listApprovedItems(userId: string, targetLang: string): Promise<readonly AssessmentItem[]>;
  /** The whole bank without texts, to choose what to serve. */
  listItemSummaries(userId: string, targetLang: string): Promise<readonly ItemSummary[]>;
  /** The items a learner may see among these ids, in no particular order. */
  getItems(userId: string, ids: readonly string[]): Promise<readonly AssessmentItem[]>;
  findItemsByConcept(
    userId: string,
    targetLang: string,
    conceptId: string,
    limit: number,
  ): Promise<readonly AssessmentItem[]>;
  insertGeneratedItem(input: GeneratedItemInput): Promise<void>;
  countGeneratedItems(userId: string, since: string): Promise<number>;
  findGeneratedItemByPrompt(
    userId: string,
    normalizedPrompt: string,
  ): Promise<AssessmentItem | null>;
  findActivePlacement(userId: string, profileId: string): Promise<PlacementRecord | null>;
  getAssessment(userId: string, id: string): Promise<PlacementRecord | null>;
  createAssessment(record: PlacementRecord): Promise<void>;
  updateAssessment(record: PlacementRecord): Promise<void>;
  completeAssessment(input: CompleteAssessmentInput): Promise<void>;
  addLevelEvent(event: LevelEventRecord): Promise<void>;
  getSkillState(userId: string, skillId: string): Promise<SkillStateRecord | null>;
  getConceptState(userId: string, conceptId: string): Promise<ConceptStateRecord | null>;
  listConceptStates(userId: string): Promise<readonly ConceptStateRecord[]>;
  getProgress(userId: string, profileId: string): Promise<ProgressSnapshot>;
}

function parseStatus(value: string): PlacementStatus | null {
  switch (value) {
    case 'in_progress':
      return 'in_progress';
    case 'completed':
      return 'completed';
    case 'abandoned':
      return 'abandoned';
    default:
      return null;
  }
}

interface ItemRow extends QueryResultRow {
  id: string;
  target_lang: string;
  type: string;
  skill_id: string;
  cefr_level: string;
  difficulty_b: number;
  prompt_json: unknown;
  answer_key_json: unknown;
  explanation_target: string | null;
  domain: string;
  concept_id: string;
}

interface ItemSummaryRow extends QueryResultRow {
  id: string;
  target_lang: string;
  type: string;
  skill_id: string;
  cefr_level: string;
  difficulty_b: number;
  answer_mode: string | null;
  domain: string;
  concept_id: string;
}

const ITEM_COLUMNS = `i.id, i.target_lang, i.type, i.skill_id, i.cefr_level, i.difficulty_b,
                i.prompt_json, i.answer_key_json, i.explanation_target,
                s.domain, ic.concept_id`;

const VISIBLE_ITEMS_FROM = `FROM public.items i
         JOIN public.skills s ON s.id = i.skill_id
         JOIN LATERAL (
           SELECT concept_id FROM public.item_concepts
           WHERE item_id = i.id
           ORDER BY weight DESC, concept_id
           LIMIT 1
         ) ic ON true`;

/** Approved items, plus the learner's own generated ones; $1 is the user id. */
const VISIBLE_ITEMS_WHERE = `(
             (i.review_status = 'approved' AND i.retired_at IS NULL)
             OR (
               i.owner_user_id = $1
               AND i.review_status = 'pending'
               AND i.auto_validated = true
               AND i.expires_at > now()
               AND i.retired_at IS NULL
             )
           )`;

interface ProgressSkillRow extends QueryResultRow {
  domain: string;
  theta: number;
  se: number;
  n_obs: number;
  mastery: number;
  last_seen_at: Date | string | null;
}

interface ProgressEventRow extends QueryResultRow {
  id: string;
  reason: string;
  from_level: string | null;
  to_level: string | null;
  domain: string | null;
  created_at: Date | string;
}

interface ConceptStateRow extends QueryResultRow {
  user_id: string;
  concept_id: string;
  mastery: number;
  evidence_count: number;
  last_error_at: Date | string | null;
  last_seen_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

interface SkillStateRow extends QueryResultRow {
  user_id: string;
  skill_id: string;
  theta: number;
  se: number;
  n_obs: number;
  mastery: number;
  last_seen_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

interface LatestAssessmentRow extends QueryResultRow {
  overall_level: string | null;
  confidence: number | null;
  completed_at: Date | string | null;
  raw_json: unknown;
}

interface AssessmentRow extends QueryResultRow {
  id: string;
  user_id: string;
  profile_id: string;
  target_lang: string;
  status: string;
  overall_level: string | null;
  confidence: number | null;
  raw_json: unknown;
  created_at: Date | string;
  completed_at: Date | string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function iso(value: Date | string | null): string | null {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  return null;
}

function requiredIso(value: Date | string): string {
  return iso(value) ?? new Date(0).toISOString();
}

function parsePrompt(
  value: unknown,
): {
  prompt: string;
  options: { id: string; text: string }[];
  audioText?: string;
  answerMode?: AnswerMode;
  wordBank?: string[];
  clue?: string;
  choices?: string[];
} | null {
  if (!isRecord(value)) return null;
  const prompt = value.prompt;
  const options = value.options;
  if (typeof prompt !== 'string' || !Array.isArray(options)) return null;
  const parsedOptions: { id: string; text: string }[] = [];
  for (const option of options) {
    if (!isRecord(option)) return null;
    const id = option.id;
    const text = option.text;
    if (typeof id !== 'string' || typeof text !== 'string') return null;
    parsedOptions.push({ id, text });
  }
  const audioText = value.audioText;
  if (audioText !== undefined && typeof audioText !== 'string') return null;
  const answerMode = value.answerMode;
  if (answerMode !== undefined && !isAnswerMode(answerMode)) return null;
  const rawWordBank = value.wordBank;
  let wordBank: string[] | undefined;
  if (rawWordBank !== undefined) {
    if (!Array.isArray(rawWordBank) || rawWordBank.some((entry) => typeof entry !== 'string')) return null;
    wordBank = rawWordBank;
  }
  return {
    prompt,
    options: parsedOptions,
    ...(audioText ? { audioText } : {}),
    ...(answerMode ? { answerMode } : {}),
    ...(wordBank ? { wordBank } : {}),
    ...(typeof value.clue === 'string' && value.clue ? { clue: value.clue } : {}),
    ...(Array.isArray(value.choices)
      ? { choices: value.choices.filter((entry): entry is string => typeof entry === 'string') }
      : {}),
  };
}

function parseAnswerKey(value: unknown): string | null {
  if (!isRecord(value)) return null;
  const correctOptionId = value.correctOptionId;
  return typeof correctOptionId === 'string' ? correctOptionId : null;
}

function mapItem(row: ItemRow): AssessmentItem | null {
  const prompt = parsePrompt(row.prompt_json);
  const correctOptionId = parseAnswerKey(row.answer_key_json);
  if (!prompt || !correctOptionId || !row.explanation_target) return null;
  const parsed = assessmentItemSchema.safeParse({
    id: row.id,
    targetLang: row.target_lang,
    type: row.type,
    skill: row.domain,
    skillId: row.skill_id,
    cefrLevel: row.cefr_level,
    conceptId: row.concept_id,
    difficultyB: row.difficulty_b,
    prompt: prompt.prompt,
    ...(prompt.audioText ? { audioText: prompt.audioText } : {}),
    ...(prompt.answerMode ? { answerMode: prompt.answerMode } : {}),
    ...(prompt.wordBank ? { wordBank: prompt.wordBank } : {}),
    ...(prompt.clue ? { clue: prompt.clue } : {}),
    ...(prompt.choices ? { choices: prompt.choices } : {}),
    options: prompt.options,
    correctOptionId,
    explanation: row.explanation_target,
  });
  return parsed.success ? parsed.data : null;
}

function mapRaw(value: unknown): PlacementRaw | null {
  if (!isRecord(value)) return null;
  const state = placementStateSchema.safeParse(value.state);
  if (!state.success) return null;
  const rawItems = value.items;
  if (!isRecord(rawItems)) return null;

  const items: Record<string, AssessmentItem> = {};
  for (const [id, entry] of Object.entries(rawItems)) {
    const parsed = assessmentItemSchema.safeParse(entry);
    if (!parsed.success) return null;
    items[id] = parsed.data;
  }

  const currentItemId = value.currentItemId;
  if (currentItemId !== null && typeof currentItemId !== 'string') return null;

  const stage = placementStageSchema.safeParse(value.stage ?? 'objective');
  if (!stage.success) return null;

  let writingTask: WritingTask | undefined;
  if (value.writingTask !== undefined) {
    const parsed = writingTaskSchema.safeParse(value.writingTask);
    if (!parsed.success) return null;
    writingTask = parsed.data;
  }

  let writingEvaluation: WritingEvaluation | undefined;
  if (value.writingEvaluation !== undefined) {
    const parsed = writingEvaluationSchema.safeParse(value.writingEvaluation);
    if (!parsed.success) return null;
    writingEvaluation = parsed.data;
  }

  let speakingTask: SpeakingTask | undefined;
  if (value.speakingTask !== undefined) {
    const parsed = speakingTaskSchema.safeParse(value.speakingTask);
    if (!parsed.success) return null;
    speakingTask = parsed.data;
  }
  const speakingIndex = value.speakingIndex;
  if (speakingIndex !== undefined && (typeof speakingIndex !== 'number' || !Number.isInteger(speakingIndex) || speakingIndex < 0)) return null;
  let speakingEvaluations: WritingEvaluation[] | undefined;
  if (value.speakingEvaluations !== undefined) {
    if (!Array.isArray(value.speakingEvaluations)) return null;
    speakingEvaluations = [];
    for (const entry of value.speakingEvaluations) {
      const parsed = writingEvaluationSchema.safeParse(entry);
      if (!parsed.success) return null;
      speakingEvaluations.push(parsed.data);
    }
  }
  let speakingTranscripts: string[] | undefined;
  if (value.speakingTranscripts !== undefined) {
    if (!Array.isArray(value.speakingTranscripts)) return null;
    speakingTranscripts = value.speakingTranscripts.filter((entry): entry is string => typeof entry === 'string');
    if (speakingTranscripts.length !== value.speakingTranscripts.length) return null;
  }

  const writingText = value.writingText;
  if (writingText !== undefined && typeof writingText !== 'string') return null;

  const resultValue = value.result;
  let result: PlacementResult | undefined;
  if (resultValue !== undefined) {
    const parsed = placementResultSchema.safeParse(resultValue);
    if (!parsed.success) return null;
    result = parsed.data;
  }

  return {
    state: state.data,
    items,
    currentItemId,
    stage: stage.data,
    ...(writingTask ? { writingTask } : {}),
    ...(speakingTask ? { speakingTask } : {}),
    ...(speakingIndex !== undefined ? { speakingIndex } : {}),
    ...(speakingEvaluations ? { speakingEvaluations } : {}),
    ...(speakingTranscripts ? { speakingTranscripts } : {}),
    ...(writingText !== undefined ? { writingText } : {}),
    ...(writingEvaluation ? { writingEvaluation } : {}),
    ...(result ? { result } : {}),
  };
}

function mapAssessment(row: AssessmentRow): PlacementRecord | null {
  const status = parseStatus(row.status);
  const raw = mapRaw(row.raw_json);
  if (!status || !raw) return null;

  let overallLevel: CefrLevel | null = null;
  if (row.overall_level !== null) {
    const parsed = cefrLevelSchema.safeParse(row.overall_level);
    if (!parsed.success) return null;
    overallLevel = parsed.data;
  }

  return {
    id: row.id,
    userId: row.user_id,
    profileId: row.profile_id,
    targetLang: row.target_lang,
    status,
    overallLevel,
    confidence: row.confidence,
    raw,
    createdAt: requiredIso(row.created_at),
    completedAt: iso(row.completed_at),
  };
}

function rawJson(record: PlacementRecord): string {
  return JSON.stringify(record.raw);
}

function mapSkillStateRow(row: SkillStateRow): SkillStateRecord {
  return {
    userId: row.user_id,
    skillId: row.skill_id,
    theta: row.theta,
    se: row.se,
    nObs: row.n_obs,
    mastery: row.mastery,
    lastSeenAt: requiredIso(row.last_seen_at ?? row.updated_at),
    createdAt: requiredIso(row.created_at),
    updatedAt: requiredIso(row.updated_at),
  };
}

function mapConceptStateRow(row: ConceptStateRow): ConceptStateRecord {
  return {
    userId: row.user_id,
    conceptId: row.concept_id,
    mastery: row.mastery,
    evidenceCount: row.evidence_count,
    lastSeenAt: requiredIso(row.last_seen_at ?? row.updated_at),
    createdAt: requiredIso(row.created_at),
    updatedAt: requiredIso(row.updated_at),
  };
}

function parseLevel(value: string | null): CefrLevel | null {
  if (value === null) return null;
  const parsed = cefrLevelSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function parseSkill(value: string | null): SkillDomain | null {
  if (value === null) return null;
  const parsed = skillDomainSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

async function insertLevelEvent(client: PoolClient, event: LevelEventRecord): Promise<void> {
  await client.query(
    `INSERT INTO public.level_events
       (id, user_id, profile_id, skill_id, from_level, to_level, reason, detail_json, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      event.id,
      event.userId,
      event.profileId,
      event.skillId,
      event.fromLevel,
      event.toLevel,
      event.reason,
      JSON.stringify(event.detail),
      event.createdAt,
    ],
  );
}

function parseEventReason(value: string): LevelEventRecord['reason'] | null {
  switch (value) {
    case 'placement':
    case 'test_out':
    case 'promotion':
    case 'remediation':
    case 'challenge_pass':
    case 'challenge_fail':
      return value;
    default:
      return null;
  }
}

function mapLatestAssessment(row: LatestAssessmentRow | undefined): LatestAssessmentRecord | null {
  if (!row) return null;
  const raw = isRecord(row.raw_json) ? row.raw_json : null;
  const result = raw ? placementResultSchema.safeParse(raw.result) : null;
  if (!result?.success) return null;
  const completedAt = iso(row.completed_at);
  if (!completedAt) return null;
  return {
    overallLevel: parseLevel(row.overall_level),
    overallRange: result.data.overallRange,
    confidence: row.confidence ?? 0,
    completedAt,
    priorities: result.data.priorities,
  };
}

export class PostgresAssessmentStore implements AssessmentStore {
  constructor(private readonly pool: Pool) {}

  private async withUser<T>(userId: string, work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE authenticated');
      await client.query("SELECT set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: userId, role: 'authenticated' }),
      ]);
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  async listItemSummaries(userId: string, targetLang: string): Promise<readonly ItemSummary[]> {
    return this.withUser(userId, async (client) => {
      const result = await client.query<ItemSummaryRow>(
        `SELECT i.id, i.target_lang, i.type, i.skill_id, i.cefr_level, i.difficulty_b,
                i.prompt_json->>'answerMode' AS answer_mode, s.domain, ic.concept_id
         ${VISIBLE_ITEMS_FROM}
         WHERE i.target_lang = $2 AND ${VISIBLE_ITEMS_WHERE}
         ORDER BY i.id`,
        [userId, targetLang],
      );
      return result.rows.flatMap((row) => {
        const parsed = itemSummarySchema.safeParse({
          id: row.id,
          targetLang: row.target_lang,
          type: row.type,
          skill: row.domain,
          skillId: row.skill_id,
          cefrLevel: row.cefr_level,
          conceptId: row.concept_id,
          difficultyB: row.difficulty_b,
          ...(row.answer_mode ? { answerMode: row.answer_mode } : {}),
        });
        return parsed.success ? [parsed.data] : [];
      });
    });
  }

  async getItems(userId: string, ids: readonly string[]): Promise<readonly AssessmentItem[]> {
    if (ids.length === 0) return [];
    return this.withUser(userId, async (client) => {
      const result = await client.query<ItemRow>(
        `SELECT ${ITEM_COLUMNS}
         ${VISIBLE_ITEMS_FROM}
         WHERE i.id = ANY($2::text[]) AND ${VISIBLE_ITEMS_WHERE}`,
        [userId, ids],
      );
      return result.rows.flatMap((row) => {
        const item = mapItem(row);
        return item ? [item] : [];
      });
    });
  }

  async listApprovedItems(userId: string, targetLang: string): Promise<readonly AssessmentItem[]> {
    return this.withUser(userId, async (client) => {
      const result = await client.query<ItemRow>(
        `SELECT ${ITEM_COLUMNS}
         ${VISIBLE_ITEMS_FROM}
         WHERE i.target_lang = $2 AND ${VISIBLE_ITEMS_WHERE}
         ORDER BY i.id`,
        [userId, targetLang],
      );
      return result.rows.flatMap((row) => {
        const item = mapItem(row);
        return item ? [item] : [];
      });
    });
  }

  async findItemsByConcept(
    userId: string,
    targetLang: string,
    conceptId: string,
    limit: number,
  ): Promise<readonly AssessmentItem[]> {
    return this.withUser(userId, async (client) => {
      const result = await client.query<ItemRow>(
        `SELECT i.id, i.target_lang, i.type, i.skill_id, i.cefr_level, i.difficulty_b,
                i.prompt_json, i.answer_key_json, i.explanation_target, s.domain, ic.concept_id
         FROM public.items i
         JOIN public.skills s ON s.id = i.skill_id
         JOIN public.item_concepts ic ON ic.item_id = i.id
         WHERE i.target_lang = $1 AND ic.concept_id = $2
           AND i.review_status = 'approved' AND i.retired_at IS NULL
         ORDER BY i.difficulty_b, i.id
         LIMIT $3`,
        [targetLang, conceptId, limit],
      );
      return result.rows.flatMap((row) => {
        const item = mapItem(row);
        return item ? [item] : [];
      });
    });
  }

  async insertGeneratedItem(input: GeneratedItemInput): Promise<void> {
    await this.withUser(input.ownerUserId, async (client) => {
      const item = input.item;
      await client.query(
        `INSERT INTO public.items
           (id, target_lang, native_lang, type, skill_id, cefr_level, prompt_json, answer_key_json,
            explanation_target, difficulty_b, discrimination, tags_json, topic, register, license,
            review_status, source, prompt_id, prompt_version, owner_user_id, generated_for_profile_id,
            generation_reason, auto_validated, expires_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10, 1.2, '[]'::jsonb, NULL,
                 'neutral', 'generated', 'pending', 'generated', $11, $12, $13, $14, $15, true, $16,
                 $17, $17)`,
        [
          item.id,
          item.targetLang,
          input.nativeLang,
          item.type,
          item.skillId,
          item.cefrLevel,
          JSON.stringify({
            prompt: item.prompt,
            options: item.options,
            ...(item.audioText ? { audioText: item.audioText } : {}),
            ...(item.answerMode ? { answerMode: item.answerMode } : {}),
            ...(item.wordBank ? { wordBank: item.wordBank } : {}),
          }),
          JSON.stringify({ correctOptionId: item.correctOptionId }),
          item.explanation,
          item.difficultyB,
          input.promptId,
          input.promptVersion,
          input.ownerUserId,
          input.profileId,
          input.generationReason,
          input.expiresAt,
          input.createdAt,
        ],
      );
      await client.query(
        `INSERT INTO public.item_concepts (item_id, concept_id, weight)
         VALUES ($1, $2, 1)
         ON CONFLICT (item_id, concept_id) DO UPDATE SET weight = EXCLUDED.weight`,
        [item.id, item.conceptId],
      );
    });
  }

  async countGeneratedItems(userId: string, since: string): Promise<number> {
    return this.withUser(userId, async (client) => {
      const result = await client.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM public.items
         WHERE owner_user_id = $1 AND source = 'generated' AND created_at >= $2`,
        [userId, since],
      );
      return result.rows[0]?.n ?? 0;
    });
  }

  async findGeneratedItemByPrompt(
    userId: string,
    normalizedPrompt: string,
  ): Promise<AssessmentItem | null> {
    return this.withUser(userId, async (client) => {
      const result = await client.query<ItemRow>(
        `SELECT i.id, i.target_lang, i.type, i.skill_id, i.cefr_level, i.difficulty_b,
                i.prompt_json, i.answer_key_json, i.explanation_target, s.domain, ic.concept_id
         FROM public.items i
         JOIN public.skills s ON s.id = i.skill_id
         JOIN LATERAL (
           SELECT concept_id FROM public.item_concepts
           WHERE item_id = i.id ORDER BY weight DESC, concept_id LIMIT 1
         ) ic ON true
         WHERE i.owner_user_id = $1 AND i.source = 'generated'
           AND lower(btrim(i.prompt_json->>'prompt')) = $2
         ORDER BY i.created_at DESC LIMIT 1`,
        [userId, normalizedPrompt],
      );
      const row = result.rows[0];
      return row ? mapItem(row) : null;
    });
  }

  async findActivePlacement(userId: string, profileId: string): Promise<PlacementRecord | null> {
    return this.withUser(userId, async (client) => {
      const result = await client.query<AssessmentRow>(
        `SELECT * FROM public.assessments
         WHERE user_id = $1 AND profile_id = $2 AND kind = 'placement' AND status = 'in_progress'
         ORDER BY created_at DESC
         LIMIT 1`,
        [userId, profileId],
      );
      const row = result.rows[0];
      return row ? mapAssessment(row) : null;
    });
  }

  async getAssessment(userId: string, id: string): Promise<PlacementRecord | null> {
    return this.withUser(userId, async (client) => {
      const result = await client.query<AssessmentRow>(
        'SELECT * FROM public.assessments WHERE id = $1 AND user_id = $2',
        [id, userId],
      );
      const row = result.rows[0];
      return row ? mapAssessment(row) : null;
    });
  }

  async createAssessment(record: PlacementRecord): Promise<void> {
    await this.withUser(record.userId, async (client) => {
      await client.query(
        `INSERT INTO public.assessments
           (id, user_id, profile_id, session_id, kind, target_lang, overall_level, confidence,
            prompt_id, prompt_version, raw_json, status, created_at, completed_at)
         VALUES ($1, $2, $3, NULL, 'placement', $4, $5, $6, NULL, NULL, $7, $8, $9, $10)`,
        [
          record.id,
          record.userId,
          record.profileId,
          record.targetLang,
          record.overallLevel,
          record.confidence,
          rawJson(record),
          record.status,
          record.createdAt,
          record.completedAt,
        ],
      );
    });
  }

  async updateAssessment(record: PlacementRecord): Promise<void> {
    await this.withUser(record.userId, async (client) => {
      await client.query(
        `UPDATE public.assessments
         SET overall_level = $1, confidence = $2, raw_json = $3, status = $4, completed_at = $5
         WHERE id = $6 AND user_id = $7`,
        [
          record.overallLevel,
          record.confidence,
          rawJson(record),
          record.status,
          record.completedAt,
          record.id,
          record.userId,
        ],
      );
    });
  }

  async completeAssessment(input: CompleteAssessmentInput): Promise<void> {
    const { assessment, scores, levelEvents, skills, concepts } = input;
    await this.withUser(assessment.userId, async (client) => {
      await client.query(
        `UPDATE public.assessments
         SET overall_level = $1, confidence = $2, raw_json = $3, status = $4, completed_at = $5
         WHERE id = $6 AND user_id = $7`,
        [
          assessment.overallLevel,
          assessment.confidence,
          rawJson(assessment),
          assessment.status,
          assessment.completedAt,
          assessment.id,
          assessment.userId,
        ],
      );

      for (const score of scores) {
        await client.query(
          `INSERT INTO public.assessment_scores
             (id, assessment_id, dimension, score, confidence, notes, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (assessment_id, dimension) DO UPDATE
           SET score = EXCLUDED.score,
               confidence = EXCLUDED.confidence,
               notes = EXCLUDED.notes`,
          [
            score.id,
            score.assessmentId,
            score.dimension,
            score.score,
            score.confidence,
            score.notes,
            score.createdAt,
          ],
        );
      }

      for (const levelEvent of levelEvents) await insertLevelEvent(client, levelEvent);

      for (const concept of concepts) {
        await client.query(
          `INSERT INTO public.user_concept_state
             (user_id, concept_id, mastery, evidence_count, last_seen_at, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (user_id, concept_id) DO UPDATE
           SET mastery = EXCLUDED.mastery,
               evidence_count = EXCLUDED.evidence_count,
               last_seen_at = EXCLUDED.last_seen_at,
               updated_at = EXCLUDED.updated_at`,
          [
            concept.userId,
            concept.conceptId,
            concept.mastery,
            concept.evidenceCount,
            concept.lastSeenAt,
            concept.createdAt,
            concept.updatedAt,
          ],
        );
      }

      for (const skill of skills) {
        await client.query(
          `INSERT INTO public.user_skill_state
             (user_id, skill_id, theta, se, n_obs, mastery, last_seen_at, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (user_id, skill_id) DO UPDATE
           SET theta = EXCLUDED.theta,
               se = EXCLUDED.se,
               n_obs = EXCLUDED.n_obs,
               mastery = EXCLUDED.mastery,
               last_seen_at = EXCLUDED.last_seen_at,
               updated_at = EXCLUDED.updated_at`,
          [
            skill.userId,
            skill.skillId,
            skill.theta,
            skill.se,
            skill.nObs,
            skill.mastery,
            skill.lastSeenAt,
            skill.createdAt,
            skill.updatedAt,
          ],
        );
      }
    });
  }

  async addLevelEvent(event: LevelEventRecord): Promise<void> {
    await this.withUser(event.userId, (client) => insertLevelEvent(client, event));
  }

  async getSkillState(userId: string, skillId: string): Promise<SkillStateRecord | null> {
    return this.withUser(userId, async (client) => {
      const result = await client.query<SkillStateRow>(
        'SELECT * FROM public.user_skill_state WHERE user_id = $1 AND skill_id = $2',
        [userId, skillId],
      );
      const row = result.rows[0];
      return row ? mapSkillStateRow(row) : null;
    });
  }

  async getConceptState(userId: string, conceptId: string): Promise<ConceptStateRecord | null> {
    return this.withUser(userId, async (client) => {
      const result = await client.query<ConceptStateRow>(
        'SELECT * FROM public.user_concept_state WHERE user_id = $1 AND concept_id = $2',
        [userId, conceptId],
      );
      const row = result.rows[0];
      return row ? mapConceptStateRow(row) : null;
    });
  }

  async listConceptStates(userId: string): Promise<readonly ConceptStateRecord[]> {
    return this.withUser(userId, async (client) => {
      const result = await client.query<ConceptStateRow>(
        'SELECT * FROM public.user_concept_state WHERE user_id = $1 ORDER BY concept_id',
        [userId],
      );
      return result.rows.map(mapConceptStateRow);
    });
  }

  async getProgress(userId: string, profileId: string): Promise<ProgressSnapshot> {
    return this.withUser(userId, async (client) => {
      const latestRows = await client.query<LatestAssessmentRow>(
        `SELECT overall_level, confidence, completed_at, raw_json
         FROM public.assessments
         WHERE user_id = $1 AND profile_id = $2 AND kind = 'placement' AND status = 'completed'
         ORDER BY completed_at DESC NULLS LAST, created_at DESC
         LIMIT 1`,
        [userId, profileId],
      );
      const historyRows = await client.query<LatestAssessmentRow>(
        `SELECT overall_level, confidence, completed_at, raw_json
         FROM public.assessments
         WHERE user_id = $1 AND profile_id = $2 AND kind = 'placement' AND status = 'completed'
         ORDER BY completed_at DESC NULLS LAST, created_at DESC
         LIMIT 24`,
        [userId, profileId],
      );
      const skillRows = await client.query<ProgressSkillRow>(
        `SELECT s.domain, u.theta, u.se, u.n_obs, u.mastery, u.last_seen_at
         FROM public.user_skill_state u
         JOIN public.skills s ON s.id = u.skill_id
         WHERE u.user_id = $1
         ORDER BY s.domain`,
        [userId],
      );
      const eventRows = await client.query<ProgressEventRow>(
        `SELECT e.id, e.reason, e.from_level, e.to_level, s.domain, e.created_at
         FROM public.level_events e
         LEFT JOIN public.skills s ON s.id = e.skill_id
         WHERE e.user_id = $1 AND e.profile_id = $2
         ORDER BY e.created_at DESC
         LIMIT 10`,
        [userId, profileId],
      );

      return {
        latest: mapLatestAssessment(latestRows.rows[0]),
        history: historyRows.rows.flatMap((row) => {
          const level = parseLevel(row.overall_level);
          if (!row.completed_at) return [];
          return [
            {
              overallLevel: level,
              confidence: row.confidence ?? 0,
              completedAt: requiredIso(row.completed_at),
            },
          ];
        }),
        skills: skillRows.rows.flatMap((row) => {
          const skill = parseSkill(row.domain);
          if (!skill) return [];
          return [
            {
              skill,
              theta: row.theta,
              se: row.se,
              nObs: row.n_obs,
              mastery: row.mastery,
              lastSeenAt: iso(row.last_seen_at),
            },
          ];
        }),
        events: eventRows.rows.flatMap((row) => {
          const reason = parseEventReason(row.reason);
          if (!reason) return [];
          return [
            {
              id: row.id,
              reason,
              fromLevel: parseLevel(row.from_level),
              toLevel: parseLevel(row.to_level),
              skill: parseSkill(row.domain),
              createdAt: requiredIso(row.created_at),
            },
          ];
        }),
      };
    });
  }
}
