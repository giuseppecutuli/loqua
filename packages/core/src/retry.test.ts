import { describe, expect, it } from 'vitest';

import { withRetry } from './retry.js';

function failing(times: number, error: Error) {
  const state = { calls: 0 };
  const operation = async (): Promise<string> => {
    state.calls += 1;
    if (state.calls <= times) throw error;
    return 'done';
  };
  return { state, operation };
}

describe('withRetry', () => {
  const waits: number[] = [];
  const options = {
    delaysMs: [10, 30],
    shouldRetry: (error: unknown) => error instanceof Error && error.message === 'network',
    wait: async (ms: number) => {
      waits.push(ms);
    },
  };

  it('recovers from passing failures with growing pauses', async () => {
    waits.length = 0;
    const { state, operation } = failing(2, new Error('network'));
    await expect(withRetry(operation, options)).resolves.toBe('done');
    expect(state.calls).toBe(3);
    expect(waits).toEqual([10, 30]);
  });

  it('gives up with the last error', async () => {
    const { state, operation } = failing(9, new Error('network'));
    await expect(withRetry(operation, options)).rejects.toThrow('network');
    expect(state.calls).toBe(3);
  });

  it('does not repeat an answer that would not change', async () => {
    const { state, operation } = failing(9, new Error('forbidden'));
    await expect(withRetry(operation, options)).rejects.toThrow('forbidden');
    expect(state.calls).toBe(1);
  });
});
