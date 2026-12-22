import { z } from 'zod';

/**
 * Keeps the first `max` entries instead of rejecting the answer: one point too many is still a good
 * answer, and rejecting it means paying for a second call.
 */
export function atMost<TSchema extends z.ZodType>(item: TSchema, max: number) {
  return z.array(item).transform((entries) => entries.slice(0, max));
}

/** An optional extra: when it is empty or too long it is dropped, and the rest of the answer stays. */
export function optionalText(max: number) {
  return z
    .string()
    .nullable()
    .transform((text) => (text !== null && text.length > 0 && text.length <= max ? text : null));
}
