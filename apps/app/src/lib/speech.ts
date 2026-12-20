import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

import { request, stringField } from './http';

/** Past this wait the learner hears the device voice instead of waiting on the network. */
const NEURAL_TIMEOUT_MS = 6000;

const sourceCache = new Map<string, string>();
let activePlayer: AudioPlayer | null = null;
let activeDone: (() => void) | null = null;
let playToken = 0;

/** Wraps a completion callback so finish, stop, and error paths fire it exactly once. */
function once(callback?: () => void): () => void {
  let called = false;
  const done = () => {
    if (called) return;
    called = true;
    if (activeDone === done) activeDone = null;
    callback?.();
  };
  return done;
}

function deviceLocale(language: string): string {
  return language === 'en' ? 'en-US' : language;
}

function speakWithDevice(text: string, language: string, onDone: () => void): void {
  Speech.speak(text, {
    language: deviceLocale(language),
    rate: 0.9,
    onDone,
    onStopped: onDone,
    onError: onDone,
  });
}

function releasePlayer(): void {
  activePlayer?.remove();
  activePlayer = null;
}

async function toPlayableUri(
  text: string,
  language: string,
  audioBase64: string,
  contentType: string,
): Promise<string> {
  if (Platform.OS === 'web') return `data:${contentType};base64,${audioBase64}`;
  const name = await digestStringAsync(CryptoDigestAlgorithm.SHA256, `${language}\u0000${text}`);
  const uri = `${FileSystem.cacheDirectory ?? ''}tts-${name}.mp3`;
  await FileSystem.writeAsStringAsync(uri, audioBase64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return uri;
}

/** Native-speaker audio from the API (cached server-side); throws when unavailable. */
async function fetchNeuralSource(text: string, language: string): Promise<string | null> {
  const cacheKey = `${language}\u0000${text}`;
  const cached = sourceCache.get(cacheKey);
  if (cached) return cached;
  const response = await request('/v1/tts', {
    method: 'POST',
    body: JSON.stringify({ text, targetLang: language }),
    signal: AbortSignal.timeout(NEURAL_TIMEOUT_MS),
  });
  const body: unknown = await response.json();
  const audioBase64 = stringField(body, 'audioBase64');
  if (!audioBase64) return null;
  const contentType = stringField(body, 'contentType') ?? 'audio/mpeg';
  const uri = await toPlayableUri(text, language, audioBase64, contentType);
  sourceCache.set(cacheKey, uri);
  return uri;
}

function playSource(uri: string, done: () => void): void {
  const player = createAudioPlayer(uri);
  activePlayer = player;
  player.addListener('playbackStatusUpdate', (status) => {
    if (!status.didJustFinish) return;
    if (activePlayer === player) releasePlayer();
    done();
  });
  player.play();
}

/**
 * Speaks target-language text with a native neural voice when the API can provide one, and
 * falls back to the device voice when offline, signed out, over budget, or on any error.
 */
export function speakText(text: string, language: string, onDone?: () => void): void {
  stopSpeaking();
  const token = playToken;
  const done = once(onDone);
  activeDone = done;
  const trimmed = text.trim();
  if (!trimmed) {
    done();
    return;
  }
  void fetchNeuralSource(trimmed, language)
    .catch(() => null)
    .then((uri) => {
      if (token !== playToken) return;
      if (!uri) {
        speakWithDevice(trimmed, language, done);
        return;
      }
      try {
        playSource(uri, done);
      } catch {
        releasePlayer();
        speakWithDevice(trimmed, language, done);
      }
    });
}

export function stopSpeaking(): void {
  playToken += 1;
  releasePlayer();
  void Speech.stop();
  activeDone?.();
}
