import {
  parseStreamingTranscriptMessage,
  STREAMING_FORCE_ENDPOINT,
  STREAMING_TERMINATE,
  type ConversationReport,
  type ConversationView,
} from '@loqua/core';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  completeConversation,
  fetchConversation,
  fetchConversationReport,
  fetchStreamSession,
  saveConversationConfidence,
  sendConversationTurn,
  sendConversationVoice,
} from './api';
import {
  bytesToBase64,
  encodePcm16Wav,
  isStreamingAudioSupported,
  startStreamingCapture,
  STREAMING_SAMPLE_RATE,
  type StreamingCapture,
} from '../../lib/streaming-audio';

export interface ConversationController {
  readonly loading: boolean;
  readonly error: boolean;
  readonly conversation: ConversationView | null;
  readonly hint: string | null;
  readonly report: ConversationReport | null;
  readonly busy: boolean;
  readonly done: boolean;
  readonly partialTranscript: string | null;
  readonly streaming: boolean;
  /** Resolves to false when the turn was not delivered. */
  send(text: string, spoken?: boolean): Promise<boolean>;
  sendVoice(audioBase64: string, durationSec: number): Promise<void>;
  sendVoiceStreaming(): Promise<boolean>;
  stopVoiceStreaming(): void;
  readonly confidence: number | null;
  rate(confidence: number): Promise<void>;
  loadReport(): Promise<void>;
  end(): Promise<void>;
  reload(): void;
}

export function useConversation(id: string | null): ConversationController {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [conversation, setConversation] = useState<ConversationView | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [report, setReport] = useState<ConversationReport | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [partialTranscript, setPartialTranscript] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  const captureRef = useRef<StreamingCapture | null>(null);
  const socketRef = useRef<WebSocket | null>(null);

  const load = useCallback(async () => {
    if (!id) {
      setLoading(false);
      setError(true);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const next = await fetchConversation(id);
      setConversation(next);
      setConfidence(next.confidence ?? null);
      setDone(next.status === 'completed' || next.status === 'abandoned');
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const send = useCallback(
    async (text: string, spoken = false): Promise<boolean> => {
      if (!conversation || busy || done || text.trim().length === 0) return false;
      setBusy(true);
      setError(false);
      try {
        const reply = await sendConversationTurn(conversation.id, text, spoken);
        setConversation(reply.session);
        setHint(reply.hint);
        setDone(reply.done);
        return true;
      } catch {
        setError(true);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, conversation, done],
  );

  const sendVoice = useCallback(
    async (audioBase64: string, durationSec: number) => {
      if (!conversation || busy || done) return;
      setBusy(true);
      setError(false);
      try {
        const reply = await sendConversationVoice(conversation.id, audioBase64, durationSec);
        setConversation(reply.session);
        setHint(reply.hint);
        setDone(reply.done);
      } catch {
        setError(true);
      } finally {
        setBusy(false);
      }
    },
    [busy, conversation, done],
  );

  const stopVoiceStreaming = useCallback(() => {
    captureRef.current?.stop();
    captureRef.current = null;
    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(STREAMING_FORCE_ENDPOINT);
    }
  }, []);

  const sendVoiceStreaming = useCallback(async (): Promise<boolean> => {
    if (!conversation || busy || done) return false;
    if (!isStreamingAudioSupported()) return false;

    setBusy(true);
    setError(false);
    setStreaming(true);
    setPartialTranscript(null);

    const chunks: Uint8Array[] = [];
    let sampleCount = 0;
    let capture: StreamingCapture | null = null;
    let socket: WebSocket | null = null;
    // Once the provider has transcribed the turn, never resend the audio as a second turn.
    let transcribed = false;

    try {
      // Audio goes straight to the speech-to-text provider; the API only issues the token
      // and then receives the final transcript as an ordinary text turn.
      const stream = await fetchStreamSession(conversation.id);
      const activeSocket = new WebSocket(stream.url);
      socket = activeSocket;
      socketRef.current = activeSocket;
      activeSocket.binaryType = 'arraybuffer';

      const transcript = await new Promise<string>((resolve, reject) => {
        let settled = false;
        const resolveOnce = (value: string): void => {
          if (settled) return;
          settled = true;
          resolve(value);
        };
        const rejectOnce = (reason: Error): void => {
          if (settled) return;
          settled = true;
          reject(reason);
        };

        const startCapture = (): void => {
          capture = startStreamingCapture({
            onChunk: (chunk) => {
              chunks.push(chunk);
              sampleCount += chunk.byteLength / 2;
              if (activeSocket.readyState === WebSocket.OPEN) {
                activeSocket.send(chunk);
              }
            },
            onSpeechStart: () => setPartialTranscript(''),
            onSilence: () => {
              if (activeSocket.readyState === WebSocket.OPEN) {
                activeSocket.send(STREAMING_FORCE_ENDPOINT);
              }
            },
            onError: () => rejectOnce(new Error('microphone_unavailable')),
          });
          captureRef.current = capture;
          if (!capture) rejectOnce(new Error('streaming_unsupported'));
        };

        activeSocket.onmessage = (event) => {
          const message = parseStreamingTranscriptMessage(event.data);
          if (message.kind === 'begin') {
            startCapture();
          } else if (message.kind === 'partial') {
            setPartialTranscript(message.transcript);
          } else if (message.kind === 'final' && message.transcript.length > 0) {
            resolveOnce(message.transcript);
          } else if (message.kind === 'error') {
            rejectOnce(new Error('stream_error'));
          } else if (message.kind === 'end') {
            rejectOnce(new Error('stream_closed'));
          }
        };
        activeSocket.onerror = () => rejectOnce(new Error('stream_error'));
        activeSocket.onclose = () => rejectOnce(new Error('stream_closed'));
      });

      captureRef.current?.stop();
      captureRef.current = null;
      if (activeSocket.readyState === WebSocket.OPEN) activeSocket.send(STREAMING_TERMINATE);
      setPartialTranscript(transcript);
      transcribed = true;
      const reply = await sendConversationTurn(conversation.id, transcript, true);
      setConversation(reply.session);
      setHint(reply.hint);
      setDone(reply.done);
      return true;
    } catch {
      if (!transcribed && sampleCount >= STREAMING_SAMPLE_RATE / 2) {
        try {
          const wav = encodePcm16Wav(chunks, STREAMING_SAMPLE_RATE);
          const fallback = await sendConversationVoice(
            conversation.id,
            bytesToBase64(wav),
            Math.max(1, Math.round(sampleCount / STREAMING_SAMPLE_RATE)),
          );
          setConversation(fallback.session);
          setHint(fallback.hint);
          setDone(fallback.done);
          return true;
        } catch {
          setError(true);
          return false;
        }
      }
      setError(true);
      return false;
    } finally {
      captureRef.current?.stop();
      captureRef.current = null;
      if (socket) {
        if (socket.readyState === WebSocket.OPEN) socket.close();
        socketRef.current = null;
      }
      setStreaming(false);
      setPartialTranscript(null);
      setBusy(false);
    }
  }, [busy, conversation, done]);

  const rate = useCallback(
    async (value: number) => {
      if (!conversation) return;
      setConfidence(value);
      try {
        await saveConversationConfidence(conversation.id, value);
      } catch {
        setConfidence(null);
        setError(true);
      }
    },
    [conversation],
  );

  const loadReport = useCallback(async () => {
    if (!conversation) return;
    try {
      setReport(await fetchConversationReport(conversation.id));
    } catch {
      setError(true);
    }
  }, [conversation]);

  const end = useCallback(async () => {
    if (!conversation || busy) return;
    setBusy(true);
    try {
      const next = await completeConversation(conversation.id);
      setConversation(next);
      setDone(true);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }, [busy, conversation]);

  return {
    loading,
    error,
    conversation,
    hint,
    report,
    busy,
    done,
    partialTranscript,
    streaming,
    confidence,
    rate,
    loadReport,
    send,
    sendVoice,
    sendVoiceStreaming,
    stopVoiceStreaming,
    end,
    reload: () => void load(),
  };
}
