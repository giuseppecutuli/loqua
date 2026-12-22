export interface RetryOptions {
  /** Pause before each extra try; its length is the number of extra tries. */
  readonly delaysMs: readonly number[];
  readonly shouldRetry: (error: unknown) => boolean;
  readonly wait: (ms: number) => Promise<void>;
}

/** Runs an operation again after a passing failure. Only for operations that are safe to repeat. */
export async function withRetry<T>(operation: () => Promise<T>, options: RetryOptions): Promise<T> {
  for (const delay of options.delaysMs) {
    try {
      return await operation();
    } catch (error) {
      if (!options.shouldRetry(error)) throw error;
      await options.wait(delay);
    }
  }
  return operation();
}
