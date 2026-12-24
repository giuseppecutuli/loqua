import type { CorrectionOutput } from '@loqua/ai';
import { RULES, type Rule } from '@loqua/content';
import { isPromptInjection, isUnsafeConversationText } from '@loqua/core';

import { dropOverlaps } from './overlaps.js';

export type Correction = CorrectionOutput['corrections'][number];
export type AcceptedCorrection = Omit<Correction, 'corrected'> & {
  readonly corrected: string | null;
};

const CAPITALS_RULE = '.disc.capital_letters';

/** The rules a written text can break: how a sound is pronounced does not show in it. */
export function textRules(targetLang: string): readonly Rule[] {
  return RULES.filter(
    (rule) => rule.id.startsWith(`${targetLang}.`) && rule.category !== 'phonology',
  );
}

/**
 * Only corrections the server can stand behind: exact words, a known rule, and a rewrite that
 * really changes them. A correction equal to the original contradicts itself and is dropped.
 */
export function acceptCorrections(
  text: string,
  corrections: readonly Correction[],
  allowedRuleIds: ReadonlySet<string>,
  options: { readonly spoken?: boolean } = {},
): readonly AcceptedCorrection[] {
  return dropOverlaps(
    corrections.flatMap((correction) => {
      const { span, ruleId } = correction;
      if (!text.includes(span) || !allowedRuleIds.has(ruleId)) return [];
      // The transcriber writes the capital letters, not the learner.
      if (options.spoken && ruleId.endsWith(CAPITALS_RULE)) return [];
      const corrected = correction.corrected?.trim() ?? null;
      if (corrected === span.trim()) return [];
      const safe =
        corrected !== null && !isUnsafeConversationText(corrected) && !isPromptInjection(corrected);
      return [{ ...correction, corrected: safe ? corrected : null }];
    }),
  );
}
