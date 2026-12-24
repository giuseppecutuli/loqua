import { z } from 'zod';

import { placementFeedbackSchema, placementItemSchema } from './assessment.js';
import { playbackSchema } from './listening.js';
import { cefrLevelSchema } from './schemas.js';
import { SESSION_BLOCK_KINDS } from './session.js';

export const SESSION_KINDS = [
  'lesson',
  'review',
  'conversation',
  'assessment',
  'micro',
  'immersive',
] as const;

export const sessionStatusSchema = z.enum(['planned', 'in_progress', 'completed', 'abandoned']);

export const sessionItemViewSchema = z.object({
  id: z.string().min(1),
  itemId: z.string().min(1),
  block: z.enum(SESSION_BLOCK_KINDS),
  rationale: z.string().min(1),
  status: z.enum(['pending', 'answered', 'skipped']),
  item: placementItemSchema,
  /** Listening questions of a lesson: accent and speed that fit the learner. */
  playback: playbackSchema.optional(),
});

export const sessionViewSchema = z.object({
  id: z.string().min(1),
  /** Absent from older servers, which only had lessons. */
  mode: z.enum(['lesson', 'exam']).optional(),
  status: sessionStatusSchema,
  total: z.number().int().nonnegative(),
  answered: z.number().int().nonnegative(),
  current: sessionItemViewSchema.nullable(),
});

export const productionFeedbackSchema = z.object({
  score: z.number().min(0).max(1),
  transcript: z.string().max(4000).nullable(),
  corrections: z
    .array(
      z.object({
        span: z.string().min(1).max(400),
        ruleId: z.string().min(1).max(120),
        ruleTitle: z.string().min(1).max(120),
        explanation: z.string().min(1).max(400),
        severity: z.enum(['low', 'medium', 'high']),
        /** The same words said right; absent when there is no reliable rewrite. */
        corrected: z.string().min(1).max(400).nullable().optional(),
      }),
    )
    .max(5),
  natural: z.string().min(1).max(1500).nullable(),
  comment: z.string().min(1).max(400).nullable(),
});

export const sessionAttemptResponseSchema = z.object({
  session: sessionViewSchema,
  feedback: placementFeedbackSchema,
  production: productionFeedbackSchema.optional(),
  /** The new level, when this answer closed the lesson that proved it. */
  promotedTo: cefrLevelSchema.optional(),
});

export type SessionView = z.infer<typeof sessionViewSchema>;
export type SessionItemView = z.infer<typeof sessionItemViewSchema>;
export type ProductionFeedback = z.infer<typeof productionFeedbackSchema>;
export type SessionAttemptResponse = z.infer<typeof sessionAttemptResponseSchema>;
