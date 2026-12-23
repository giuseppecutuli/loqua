interface Spanned {
  readonly span: string;
}

function contains(outer: string, inner: string): boolean {
  return ` ${outer.trim()} `.includes(` ${inner.trim()} `);
}

/**
 * Keeps the first of two corrections about the same words. Models sometimes report "I have went"
 * and then "went" on its own, with explanations that contradict each other.
 */
export function dropOverlaps<T extends Spanned>(corrections: readonly T[]): T[] {
  return corrections.reduce<T[]>(
    (kept, next) =>
      kept.some((entry) => contains(entry.span, next.span) || contains(next.span, entry.span))
        ? kept
        : [...kept, next],
    [],
  );
}
