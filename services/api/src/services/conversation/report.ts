import { correctionOutputSchema, type AiGateway } from '@loqua/ai';
import { conceptsForRule, skillIdFor, type ConversationScenario } from '@loqua/content';
import {
  CEFR_THETA_CENTERS,
  applyConversationToConcept,
  applyConversationToSkill,
  buildErrorPractice,
  conversationReportSchema,
  createConceptState,
  decayedSe,
  generateUuidV7,
  isCleanTurn,
  isProductionMode,
  masteryFromTheta,
  selectTurnsToCorrect,
  type ConversationReport,
  type LearnerProfile,
} from '@loqua/core';
import { createSrsCard } from '@loqua/core/srs';

import type { AssessmentStore, SkillStateRecord } from '../../repos/assessment.js';
import type {
  ErrorEventRecord,
  RecordConversationReportInput,
  SessionRecord,
  SessionStore,
  SessionTurnRecord,
} from '../../repos/session.js';
import { acceptCorrections, textRules, type AcceptedCorrection } from '../feedback/corrections.js';
import { acceptRephrasing } from '../feedback/rephrasing.js';
import { resolveLevel } from '../learner-level.js';
import { toSrsCardRecord } from '../session/srs.js';
import { recurringRules } from './learner-context.js';

const MAX_CHECKED_TURNS = 5;
const MAX_CORRECTIONS = 6;
const MAX_REPHRASINGS = 3;
const MAX_STRENGTHS = 3;
const MAX_FOCUS_POINTS = 3;
const MAX_USEFUL_PHRASES = 8;
const MAX_RECURRING = 5;
const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

export interface ReportDeps {
  readonly ai: AiGateway;
  readonly assessments: AssessmentStore;
  readonly sessions: SessionStore;
  readonly now: () => Date;
}

interface CheckedTurn {
  readonly text: string;
  readonly corrections: readonly AcceptedCorrection[];
  readonly demonstrated: readonly { readonly span: string; readonly ruleId: string }[];
  readonly natural: string | null;
}

export function isSpokenTurn(turn: Pick<SessionTurnRecord, 'transcriptMeta'>): boolean {
  return turn.transcriptMeta?.spoken === true;
}

/** The report already made, if any: making it again would cost and count the same errors twice. */
export async function savedReport(
  deps: Pick<ReportDeps, 'sessions'>,
  userId: string,
  sessionId: string,
): Promise<ConversationReport | null> {
  const outcome = await deps.sessions.getConversationOutcome(userId, sessionId);
  const parsed = conversationReportSchema.safeParse(outcome?.report);
  return parsed.success ? parsed.data : null;
}

export async function createConversationReport(
  deps: ReportDeps,
  userId: string,
  session: SessionRecord,
  scenario: ConversationScenario,
  profile: LearnerProfile,
): Promise<ConversationReport> {
  const saved = await savedReport(deps, userId, session.id);
  if (saved) return saved;

  const turns = await deps.sessions.listSessionTurns(userId, session.id);
  const learnerTurns = turns.filter((turn) => turn.role === 'user');
  const checked = await checkTurns(deps, userId, scenario, profile, learnerTurns);
  const report = composeReport(checked, scenario);
  // An open conversation can still change: its report is a preview and leaves no trace.
  if (session.status !== 'completed' || learnerTurns.length === 0) return report;

  const spoken = learnerTurns.filter(isSpokenTurn).length * 2 > learnerTurns.length;
  const recorded = await deps.sessions.recordConversationReport({
    sessionId: session.id,
    userId,
    report,
    ...(await conversationEvidence(deps, userId, session, scenario, profile, checked, report, spoken)),
    at: deps.now().toISOString(),
  });
  // Another request got there first: its report is the one that counts.
  if (!recorded) return (await savedReport(deps, userId, session.id)) ?? report;
  await scheduleDrills(deps, userId, profile, report);
  return report;
}

async function checkTurns(
  deps: ReportDeps,
  userId: string,
  scenario: ConversationScenario,
  profile: LearnerProfile,
  learnerTurns: readonly SessionTurnRecord[],
): Promise<readonly CheckedTurn[]> {
  const selected = selectTurnsToCorrect(learnerTurns, MAX_CHECKED_TURNS, scenario.targetLang);
  if (selected.length === 0) return [];
  const rules = textRules(scenario.targetLang);
  const allowedRuleIds = new Set(rules.map((rule) => rule.id));
  const recurringRuleIds = [
    ...(await recurringRules(deps, userId, profile.timezone, MAX_RECURRING)),
  ].filter((ruleId) => allowedRuleIds.has(ruleId));
  return Promise.all(
    selected.map(async (turn) => {
      const { data } = await deps.ai.call({
        promptId: 'correction.evaluate',
        promptVersion: 6,
        tier: 'fast',
        input: {
          targetLang: scenario.targetLang,
          nativeLang: profile.nativeLang,
          explanationMode: profile.explanationMode,
          proficiencyFramework: profile.proficiencyFramework,
          cefrLevel: scenario.level,
          learnerText: turn.content,
          scenario: scenario.goal,
          rules: rules.map((rule) => ({ id: rule.id, title: rule.title })),
          recurringRuleIds,
        },
        schema: correctionOutputSchema,
        userId,
      });
      const corrections = acceptCorrections(turn.content, data.corrections, allowedRuleIds, {
        spoken: isSpokenTurn(turn),
      });
      return {
        text: turn.content,
        corrections,
        demonstrated: (data.demonstrated ?? []).filter(
          ({ span, ruleId }) => turn.content.includes(span) && allowedRuleIds.has(ruleId),
        ),
        natural: acceptRephrasing(turn.content, data.natural),
      };
    }),
  );
}

function composeReport(
  checked: readonly CheckedTurn[],
  scenario: ConversationScenario,
): ConversationReport {
  const titles = new Map(textRules(scenario.targetLang).map((rule) => [rule.id, rule.title]));
  const title = (ruleId: string) => titles.get(ruleId) ?? ruleId;
  const all = checked.flatMap((turn) => turn.corrections);
  const corrections = all
    .map((correction) => ({ ...correction, ruleTitle: title(correction.ruleId) }))
    .sort((left, right) => SEVERITY_ORDER[left.severity] - SEVERITY_ORDER[right.severity])
    .slice(0, MAX_CORRECTIONS);
  // A rule broken anywhere in the conversation is not a strength of it.
  const broken = new Set(all.map((correction) => correction.ruleId));
  const strengths = new Map(
    checked
      .flatMap((turn) => turn.demonstrated)
      .filter(({ ruleId }) => !broken.has(ruleId))
      .map(({ span, ruleId }) => [ruleId, { span, ruleId, ruleTitle: title(ruleId) }] as const),
  );
  return {
    corrections,
    strengths: [...strengths.values()].slice(0, MAX_STRENGTHS),
    focusPoints: [...new Set(corrections.map((correction) => correction.ruleTitle))].slice(
      0,
      MAX_FOCUS_POINTS,
    ),
    usefulPhrases: scenario.targetPhrases.slice(0, MAX_USEFUL_PHRASES),
    rephrasings: checked
      .flatMap(({ text, natural }) => (natural ? [{ original: text, natural }] : []))
      .slice(0, MAX_REPHRASINGS),
  };
}

type Evidence = Pick<
  RecordConversationReportInput,
  'skillState' | 'conceptStates' | 'errorEvents'
>;

async function conversationEvidence(
  deps: ReportDeps,
  userId: string,
  session: SessionRecord,
  scenario: ConversationScenario,
  profile: LearnerProfile,
  checked: readonly CheckedTurn[],
  report: ConversationReport,
  spoken: boolean,
): Promise<Evidence> {
  const now = deps.now();
  const timestamp = now.toISOString();
  const skillId = skillIdFor(scenario.targetLang, spoken ? 'speaking' : 'writing');
  const [skill, states, level] = await Promise.all([
    deps.sessions.getSkillState(userId, skillId),
    deps.sessions.listConceptStates(userId),
    resolveLevel(deps, userId, profile),
  ]);
  const estimate = applyConversationToSkill(
    skill
      ? { ...skill, se: decayedSe(skill.se, skill.lastSeenAt, now) }
      : { theta: CEFR_THETA_CENTERS[level], se: 1, nObs: 0 },
    checked.map((turn) => isCleanTurn(turn.corrections.map(({ severity }) => severity))),
    CEFR_THETA_CENTERS[scenario.level],
  );
  const skillState: SkillStateRecord | null = estimate && {
    userId,
    skillId,
    ...estimate,
    mastery: masteryFromTheta(estimate.theta),
    lastSeenAt: timestamp,
    createdAt: skill?.createdAt ?? timestamp,
    updatedAt: timestamp,
  };

  const byConcept = new Map(states.map((state) => [state.conceptId, state]));
  const outcomes = [
    ...[...new Set(report.corrections.map(({ ruleId }) => ruleId))].map(
      (ruleId) => ({ ruleId, outcome: 'corrected' as const }),
    ),
    ...report.strengths.map(({ ruleId }) => ({ ruleId, outcome: 'demonstrated' as const })),
  ];
  const conceptStates = outcomes.flatMap(({ ruleId, outcome }) => {
    const concepts = conceptsForRule(ruleId);
    // The concept the learner already studied, else the closest one.
    const conceptId = concepts.find((id) => byConcept.has(id)) ?? concepts[0];
    if (!conceptId) return [];
    const current = byConcept.get(conceptId);
    const next = applyConversationToConcept(
      current ? { ...current, lastErrorAt: null } : createConceptState(conceptId),
      outcome,
      now,
    );
    return [
      {
        ...next,
        userId,
        lastSeenAt: timestamp,
        createdAt: current?.createdAt ?? timestamp,
        updatedAt: timestamp,
      },
    ];
  });

  const errorEvents = report.corrections.map(
    (correction): ErrorEventRecord => ({
      id: generateUuidV7(),
      userId,
      sessionId: session.id,
      source: 'conversation',
      span: correction.span,
      errorType: correction.errorType,
      ruleId: correction.ruleId,
      severity: correction.severity,
      confidence: correction.confidence,
      shownToUser: true,
      status: 'open',
      resolvedAt: null,
      createdAt: timestamp,
    }),
  );
  return { skillState, conceptStates, errorEvents };
}

/** One question per corrected rule becomes a review due now: the next lesson opens with it. */
async function scheduleDrills(
  deps: ReportDeps,
  userId: string,
  profile: LearnerProfile,
  report: ConversationReport,
): Promise<void> {
  const ruleIds = [...new Set(report.corrections.map(({ ruleId }) => ruleId))];
  if (ruleIds.length === 0) return;
  const [bank, seenItemIds, level] = await Promise.all([
    deps.assessments.listItemSummaries(userId, profile.targetLang),
    deps.sessions.listAttemptedItemIds(userId),
    resolveLevel(deps, userId, profile),
  ]);
  const candidates = bank.filter((item) => !isProductionMode(item.answerMode));
  const theta = CEFR_THETA_CENTERS[level];
  const skillThetas = Object.fromEntries(candidates.map((item) => [item.skillId, theta]));
  const timestamp = deps.now().toISOString();
  for (const ruleId of ruleIds) {
    const [item] = buildErrorPractice({
      topics: [{ conceptIds: conceptsForRule(ruleId) }],
      candidates,
      seenItemIds: new Set(seenItemIds),
      skillThetas,
    });
    if (!item) continue;
    // Same type as the answer will have, or the review would never be found and stay due.
    const cardType = (item.answerMode ?? 'mcq') === 'mcq' ? 'recognition' : 'production';
    const existing = await deps.sessions.findSrsCard(userId, profile.id, 'item', item.id, cardType);
    if (existing) continue;
    const card = createSrsCard({ cardType, now: deps.now(), id: generateUuidV7() });
    await deps.sessions.upsertSrsCard(
      toSrsCardRecord(card, userId, profile.id, item.id, cardType, timestamp, timestamp),
    );
  }
}
