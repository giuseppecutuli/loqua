// Messages of a turn-based streaming STT socket (AssemblyAI Universal Streaming v3 shape):
// Begin -> Turn (partial ... end_of_turn) -> Termination. Kept pure so the client logic that
// decides when a spoken learner turn is final is testable without a socket.

export type StreamingTranscriptEvent =
  | { readonly kind: 'begin' }
  | { readonly kind: 'partial'; readonly transcript: string }
  | { readonly kind: 'final'; readonly transcript: string }
  | { readonly kind: 'end' }
  | { readonly kind: 'error'; readonly message: string }
  | { readonly kind: 'ignore' };

function read(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;
}

export function parseStreamingTranscriptMessage(data: unknown): StreamingTranscriptEvent {
  if (typeof data !== 'string') return { kind: 'ignore' };
  let message: unknown;
  try {
    message = JSON.parse(data);
  } catch {
    return { kind: 'ignore' };
  }
  const type = read(message, 'type');
  if (type === 'Begin') return { kind: 'begin' };
  if (type === 'Termination') return { kind: 'end' };
  if (type === 'Error' || typeof read(message, 'error') === 'string') {
    const text = read(message, 'error');
    return { kind: 'error', message: typeof text === 'string' ? text : 'stream_error' };
  }
  if (type !== 'Turn') return { kind: 'ignore' };
  const transcript = read(message, 'transcript');
  if (typeof transcript !== 'string') return { kind: 'ignore' };
  // With format_turns the provider sends end_of_turn twice: raw, then formatted. Only the
  // formatted one is final, so punctuation and casing reach the tutor.
  if (read(message, 'end_of_turn') === true && read(message, 'turn_is_formatted') === true) {
    return { kind: 'final', transcript: transcript.trim() };
  }
  return { kind: 'partial', transcript };
}

/** Client -> provider control messages. */
export const STREAMING_FORCE_ENDPOINT = JSON.stringify({ type: 'ForceEndpoint' });
export const STREAMING_TERMINATE = JSON.stringify({ type: 'Terminate' });
