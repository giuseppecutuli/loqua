import { z } from 'zod';

import { SESSION_KINDS } from './session-dto.js';

export const sessionHistoryEntrySchema = z.object({
  id: z.string().min(1),
  kind: z.enum(SESSION_KINDS),
  /** The situation of a conversation; null for the other kinds. */
  title: z.string().min(1).nullable(),
  completed: z.boolean(),
  startedAt: z.iso.datetime({ offset: false }),
  answered: z.number().int().nonnegative(),
  correct: z.number().int().nonnegative(),
  /** How confident the learner felt after a conversation, 1 to 5. */
  confidence: z.number().int().min(1).max(5).nullable(),
});

export const sessionHistoryPageSchema = z.object({
  sessions: z.array(sessionHistoryEntrySchema),
  /** Passed back to get older sessions; null at the end. */
  nextBefore: z.string().nullable(),
});

export const sessionReviewSchema = z.object({
  id: z.string().min(1),
  answers: z.array(
    z.object({
      id: z.string().min(1),
      prompt: z.string().min(1),
      correct: z.boolean(),
      /** Null for spoken and written answers, which are not kept. */
      given: z.string().nullable(),
      expected: z.string().nullable(),
      explanation: z.string().min(1),
    }),
  ),
});

export type SessionHistoryEntry = z.infer<typeof sessionHistoryEntrySchema>;
export type SessionHistoryPage = z.infer<typeof sessionHistoryPageSchema>;
export type SessionReview = z.infer<typeof sessionReviewSchema>;
