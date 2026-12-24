import { AiGatewayError, productionEvaluateOutputSchema, type AiGateway } from '@loqua/ai';
import { RULES } from '@loqua/content';
import {
  canProcessAi,
  canUseVoice,
  checkProductionLength,
  isPromptInjection,
  isUnsafeConversationText,
  scoreProduction,
  type AssessmentItem,
  type ConsentRecord,
  type ProductionAnswerMode,
  type ProductionFeedback,
} from '@loqua/core';

import { aiErrorStatus } from '../../http/ai-error.js';
import { dropOverlaps } from '../feedback/overlaps.js';
import { acceptRephrasing } from '../feedback/rephrasing.js';
import { SttBudgetError, type Transcriber } from '../stt.js';

export interface ProductionDeps {
  readonly ai?: AiGateway;
  readonly transcribe?: Transcriber;
}

export interface ProductionAnswer {
  readonly text?: string;
  readonly audioBase64?: string;
}

export interface ProductionProfile {
  readonly nativeLang: string;
  readonly explanationMode: 'target_simple' | 'native';
  readonly proficiencyFramework: string;
}

export interface ProductionGrade {
  readonly correct: boolean;
  readonly responseText: string;
  readonly feedback: ProductionFeedback;
  readonly topCorrection: {
    readonly span: string;
    readonly ruleId: string;
    readonly errorType: string;
    readonly severity: 'low' | 'medium' | 'high';
    readonly confidence: number;
  } | null;
}

export interface ProductionFailure {
  readonly ok: false;
  readonly status: 400 | 402 | 403 | 422 | 502 | 503;
  readonly code: string;
  readonly message: string;
}

const MIN_AUDIO_BYTES = 200;
const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

function fail(
  status: ProductionFailure['status'],
  code: string,
  message: string,
): ProductionFailure {
  return { ok: false, status, code, message };
}

async function responseText(
  deps: ProductionDeps,
  userId: string,
  mode: ProductionAnswerMode,
  answer: ProductionAnswer,
  targetLang: string,
  consents: readonly ConsentRecord[],
): Promise<{ ok: true; text: string; transcript: string | null } | ProductionFailure> {
  if (answer.audioBase64 !== undefined) {
    if (mode !== 'speak')
      return fail(400, 'invalid_request', 'Audio is only accepted for speaking');
    if (!canUseVoice(consents)) {
      return fail(403, 'voice_consent_required', 'Voice consent is required');
    }
    if (!deps.transcribe) return fail(503, 'stt_unavailable', 'Speech-to-text is not configured');
    const audio = Buffer.from(answer.audioBase64, 'base64');
    if (audio.byteLength < MIN_AUDIO_BYTES) {
      return fail(400, 'invalid_audio', 'Audio is empty or too short');
    }
    let text: string;
    try {
      text = (await deps.transcribe(audio, targetLang, userId)).text.trim();
    } catch (error) {
      if (error instanceof SttBudgetError) {
        return fail(402, 'budget_exceeded', 'Daily AI budget reached');
      }
      return fail(502, 'transcription_failed', 'Could not transcribe audio');
    }
    if (text.length === 0) return fail(422, 'empty_transcript', 'No speech detected');
    return { ok: true, text, transcript: text };
  }
  const text = answer.text?.trim() ?? '';
  if (text.length === 0) return fail(400, 'invalid_request', 'An answer is required');
  return { ok: true, text, transcript: mode === 'speak' ? text : null };
}

export async function gradeProduction(
  deps: ProductionDeps,
  userId: string,
  item: AssessmentItem,
  mode: ProductionAnswerMode,
  answer: ProductionAnswer,
  profile: ProductionProfile,
  consents: readonly ConsentRecord[],
): Promise<{ ok: true; grade: ProductionGrade } | ProductionFailure> {
  if (!canProcessAi(consents)) {
    return fail(403, 'consent_required', 'AI processing consent is required');
  }
  if (!deps.ai) return fail(503, 'ai_unavailable', 'AI scoring is not configured');

  const response = await responseText(deps, userId, mode, answer, item.targetLang, consents);
  if (!response.ok) return response;
  const { text, transcript } = response;
  if (isPromptInjection(text) || isUnsafeConversationText(text)) {
    return fail(422, 'unsafe_input', 'This answer cannot be evaluated');
  }
  const length = checkProductionLength(text, item.cefrLevel);
  if (!length.ok) {
    return fail(
      422,
      length.reason,
      length.reason === 'too_short'
        ? `Write at least ${length.min} words`
        : `Keep it under ${length.max} words`,
    );
  }

  const ruleBank = RULES.filter((rule) => rule.id.startsWith(`${item.targetLang}.`));
  const titles = new Map(ruleBank.map((rule) => [rule.id, rule.title]));
  let output;
  try {
    output = (
      await deps.ai.call({
        promptId: 'production.evaluate',
        promptVersion: 2,
        tier: 'fast',
        input: {
          targetLang: item.targetLang,
          nativeLang: profile.nativeLang,
          explanationMode: profile.explanationMode,
          proficiencyFramework: profile.proficiencyFramework,
          cefrLevel: item.cefrLevel,
          mode: mode === 'speak' ? 'speaking' : 'writing',
          taskPrompt: item.prompt,
          learnerText: text,
          rules: ruleBank.map((rule) => ({ id: rule.id, title: rule.title })),
        },
        schema: productionEvaluateOutputSchema,
        userId,
      })
    ).data;
  } catch (error) {
    if (error instanceof AiGatewayError) {
      return fail(aiErrorStatus(error.code), error.code, error.message);
    }
    return fail(502, 'provider_error', 'Answer evaluation failed');
  }

  // Server-side rule validation: only exact spans with a known rule are shown or counted.
  const corrections = dropOverlaps(
    output.corrections
      .filter((correction) => text.includes(correction.span) && titles.has(correction.ruleId))
      .sort((left, right) => SEVERITY_ORDER[left.severity] - SEVERITY_ORDER[right.severity]),
  ).slice(0, 5);
  const { score, correct } = scoreProduction({ taskAchieved: output.taskAchieved, corrections });
  const comment =
    isUnsafeConversationText(output.comment) || isPromptInjection(output.comment)
      ? null
      : output.comment;
  const top = corrections[0];

  return {
    ok: true,
    grade: {
      correct,
      responseText: text,
      topCorrection: top
        ? {
            span: top.span,
            ruleId: top.ruleId,
            errorType: top.errorType,
            severity: top.severity,
            confidence: top.confidence,
          }
        : null,
      feedback: {
        score,
        transcript,
        corrections: corrections.map((correction) => ({
          span: correction.span,
          ruleId: correction.ruleId,
          ruleTitle: titles.get(correction.ruleId) ?? correction.ruleId,
          explanation: correction.explanation,
          severity: correction.severity,
        })),
        natural: acceptRephrasing(text, output.natural),
        comment,
      },
    },
  };
}
