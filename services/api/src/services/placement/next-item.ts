import {
  selectNextPlacementItem,
  type AssessmentItem,
  type PlacementState,
} from '@loqua/core';

import type { PlacementRoutesDeps } from './deps.js';

/** Chooses on the summaries of the bank and loads the text of the chosen item only. */
export async function nextPlacementItem(
  deps: Pick<PlacementRoutesDeps, 'assessments'>,
  userId: string,
  targetLang: string,
  state: PlacementState,
): Promise<AssessmentItem | null> {
  const bank = await deps.assessments.listItemSummaries(userId, targetLang);
  const chosen = selectNextPlacementItem(state, bank);
  if (!chosen) return null;
  const [item] = await deps.assessments.getItems(userId, [chosen.id]);
  return item ?? null;
}
