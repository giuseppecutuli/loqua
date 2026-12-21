import {
  answerHints,
  presentOptions,
  presentWordBank,
  type AssessmentItem,
  type PlacementItem,
} from '@loqua/core';

export function toPublicItem(item: AssessmentItem): PlacementItem {
  return {
    id: item.id,
    targetLang: item.targetLang,
    type: item.type,
    skill: item.skill,
    skillId: item.skillId,
    cefrLevel: item.cefrLevel,
    conceptId: item.conceptId,
    difficultyB: item.difficultyB,
    prompt: item.prompt,
    ...(item.audioText ? { audioText: item.audioText } : {}),
    options:
      // Same rule as grading: only an explicit answer mode hides the options.
      (item.answerMode ?? 'mcq') === 'mcq' ? presentOptions(item.options, item.id) : [],
    ...(item.answerMode ? { answerMode: item.answerMode } : {}),
    ...(item.wordBank
      ? {
          wordBank: presentWordBank(
            item.wordBank,
            item.options.find((option) => option.id === item.correctOptionId)?.text ?? '',
            item.id,
          ),
        }
      : {}),
  };
}

/** Practice view: the level check never offers help, a session does. */
export function toPracticeItem(item: AssessmentItem): PlacementItem {
  const hints = answerHints(item);
  return { ...toPublicItem(item), ...(hints ? { hints } : {}) };
}
