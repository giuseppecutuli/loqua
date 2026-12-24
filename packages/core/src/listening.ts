import { z } from 'zod';

import { baseLanguage } from './speech.js';
import { cefrRank, type CefrLevel } from './skills.js';

/** Accents a language is offered in, the most common in its courses first. */
const ACCENTS: Readonly<Record<string, readonly string[]>> = { en: ['US', 'GB', 'AU'] };

export const LISTENING_RATES = [0.75, 0.9, 1, 1.15] as const;

export const playbackSchema = z.object({
  /** Region of the accent, such as GB; null when the language has only one voice. */
  accent: z.string().min(2).max(3).nullable(),
  rate: z.number().min(0.5).max(1.5),
});

export type Playback = z.infer<typeof playbackSchema>;

const RATE_BY_LEVEL: Readonly<Record<CefrLevel, Playback['rate']>> = {
  A1: 0.75,
  A2: 0.9,
  B1: 1,
  B2: 1,
  C1: 1.15,
};

export function accentsFor(targetLang: string): readonly string[] {
  return ACCENTS[baseLanguage(targetLang)] ?? [];
}

/**
 * How a recording is played to this learner: slow and in one accent at first, then at natural
 * speed with more accents as listening improves. The same question always sounds the same.
 */
export function playbackFor(targetLang: string, level: CefrLevel, itemId: string): Playback {
  const accents = accentsFor(targetLang).slice(0, Math.max(1, cefrRank(level) - 1));
  const seed = [...itemId].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 0);
  return { accent: accents[seed % accents.length] ?? null, rate: RATE_BY_LEVEL[level] };
}
