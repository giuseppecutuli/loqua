import { isPromptInjection, isUnsafeConversationText } from '@loqua/core';
import { normalizeAnswerText } from '@loqua/core/srs';

const REPHRASE_EXTRA_WORDS = 3;

function wordCount(text: string): number {
  return text.trim().split(/\s+/).length;
}

export function acceptRephrasing(
  original: string,
  natural: string | null | undefined,
): string | null {
  if (!natural) return null;
  const candidate = natural.trim();
  if (normalizeAnswerText(candidate) === normalizeAnswerText(original)) return null;
  if (wordCount(candidate) > wordCount(original) + REPHRASE_EXTRA_WORDS) return null;
  if (isUnsafeConversationText(candidate) || isPromptInjection(candidate)) return null;
  return candidate;
}
