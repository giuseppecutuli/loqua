import type { GamificationQuest } from './gamification.js';

export type SessionEncouragement = 'perfect' | 'great' | 'keep_going';

// Thresholds mirror the "desirable difficulty" band: >= 70% correct means the session was well
// pitched; below that the message reframes mistakes as the material for the next review.
const GREAT_ACCURACY = 0.7;

export function sessionEncouragement(correct: number, total: number): SessionEncouragement {
  if (total <= 0) return 'keep_going';
  if (correct >= total) return 'perfect';
  return correct / total >= GREAT_ACCURACY ? 'great' : 'keep_going';
}

/** The incomplete quest with the fewest remaining steps: the most reachable next goal. */
export function nextQuest(quests: readonly GamificationQuest[]): GamificationQuest | null {
  let best: GamificationQuest | null = null;
  for (const quest of quests) {
    if (quest.completed || quest.progress >= quest.target) continue;
    if (!best || quest.target - quest.progress < best.target - best.progress) best = quest;
  }
  return best;
}
