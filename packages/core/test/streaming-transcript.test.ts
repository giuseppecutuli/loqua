import { describe, expect, it } from 'vitest';

import { parseStreamingTranscriptMessage } from '../src/streaming-transcript.js';

const turn = (fields: Record<string, unknown>) => JSON.stringify({ type: 'Turn', ...fields });

describe('parseStreamingTranscriptMessage', () => {
  it('maps the session lifecycle', () => {
    expect(parseStreamingTranscriptMessage(JSON.stringify({ type: 'Begin', id: 'x' }))).toEqual({
      kind: 'begin',
    });
    expect(parseStreamingTranscriptMessage(JSON.stringify({ type: 'Termination' }))).toEqual({
      kind: 'end',
    });
  });

  it('shows partial transcripts while the learner speaks', () => {
    expect(
      parseStreamingTranscriptMessage(turn({ transcript: 'i would like a', end_of_turn: false })),
    ).toEqual({ kind: 'partial', transcript: 'i would like a' });
  });

  it('waits for the formatted end of turn before treating it as final', () => {
    expect(
      parseStreamingTranscriptMessage(
        turn({ transcript: 'i would like a coffee', end_of_turn: true, turn_is_formatted: false }),
      ).kind,
    ).toBe('partial');
    expect(
      parseStreamingTranscriptMessage(
        turn({
          transcript: ' I would like a coffee. ',
          end_of_turn: true,
          turn_is_formatted: true,
        }),
      ),
    ).toEqual({ kind: 'final', transcript: 'I would like a coffee.' });
  });

  it('surfaces provider errors and ignores binary or unknown frames', () => {
    expect(parseStreamingTranscriptMessage(JSON.stringify({ error: 'Unauthorized' }))).toEqual({
      kind: 'error',
      message: 'Unauthorized',
    });
    expect(parseStreamingTranscriptMessage(new ArrayBuffer(4))).toEqual({ kind: 'ignore' });
    expect(parseStreamingTranscriptMessage('not json')).toEqual({ kind: 'ignore' });
    expect(parseStreamingTranscriptMessage(JSON.stringify({ type: 'SpeechStarted' }))).toEqual({
      kind: 'ignore',
    });
  });
});
