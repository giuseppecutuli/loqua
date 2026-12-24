import {
  accentsFor,
  baseLanguage,
  pickDeviceVoice,
  type DeviceVoice,
  type Playback,
} from '@loqua/core';
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

import { request, stringField } from './http';

/** Past this wait the learner hears the device voice instead of waiting on the network. */
const NEURAL_TIMEOUT_MS = 6000;
/** Device voices tend to rush: everyday reading is a little slower than their normal speed. */
const DEVICE_RATE = 0.9;
/** Some browsers never answer when no voice is installed. */
const VOICE_LIST_TIMEOUT_MS = 1500;

const sourceCache = new Map<string, string>();
let knownVoices: readonly Speech.Voice[] = [];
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

/** Installed voices; an empty answer is not kept, since browsers load the list late. */
async function deviceVoices(): Promise<readonly Speech.Voice[]> {
  if (knownVoices.length > 0) return knownVoices;
  const timeout = new Promise<readonly Speech.Voice[]>((resolve) => {
    setTimeout(() => resolve([]), VOICE_LIST_TIMEOUT_MS);
  });
  knownVoices = await Promise.race([Speech.getAvailableVoicesAsync(), timeout]).catch(() => []);
  return knownVoices;
}

function speakWithDevice(
  text: string,
  language: string,
  voice: DeviceVoice | null,
  rate: number,
  onDone: () => void,
): void {
  Speech.speak(text, {
    language: Platform.OS === 'android' ? baseLanguage(language) : (voice?.language ?? language),
    ...(voice ? { voice: voice.identifier } : {}),
    rate,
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
  accent: string | null,
  audioBase64: string,
  contentType: string,
): Promise<string> {
  if (Platform.OS === 'web') return `data:${contentType};base64,${audioBase64}`;
  const name = await digestStringAsync(
    CryptoDigestAlgorithm.SHA256,
    `${language}\u0000${accent ?? ''}\u0000${text}`,
  );
  const uri = `${FileSystem.cacheDirectory ?? ''}tts-${name}.mp3`;
  await FileSystem.writeAsStringAsync(uri, audioBase64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return uri;
}

/** Native-speaker audio from the API (cached server-side); throws when unavailable. */
async function fetchNeuralSource(
  text: string,
  language: string,
  accent: string | null,
): Promise<string | null> {
  const cacheKey = `${language}\u0000${accent ?? ''}\u0000${text}`;
  const cached = sourceCache.get(cacheKey);
  if (cached) return cached;
  const response = await request('/v1/tts', {
    method: 'POST',
    body: JSON.stringify({ text, targetLang: language, ...(accent ? { voice: accent } : {}) }),
    signal: AbortSignal.timeout(NEURAL_TIMEOUT_MS),
  });
  const body: unknown = await response.json();
  const audioBase64 = stringField(body, 'audioBase64');
  if (!audioBase64) return null;
  const contentType = stringField(body, 'contentType') ?? 'audio/mpeg';
  const uri = await toPlayableUri(text, language, accent, audioBase64, contentType);
  sourceCache.set(cacheKey, uri);
  return uri;
}

function playSource(uri: string, rate: number, done: () => void): void {
  const player = createAudioPlayer(uri);
  player.shouldCorrectPitch = true;
  player.setPlaybackRate(rate, 'high');
  activePlayer = player;
  player.addListener('playbackStatusUpdate', (status) => {
    if (!status.didJustFinish) return;
    if (activePlayer === player) releasePlayer();
    done();
  });
  player.play();
}

export interface SpeakOptions {
  /** Bank audio with a stored native recording; any other text is read by the device, for free. */
  readonly recorded?: boolean;
  readonly playback?: Playback;
  onDone?(): void;
}

/**
 * Speaks target-language text. Listening exercises play their stored recording; everything else
 * uses the device voice of that language. Each falls back to the other, and text is never read
 * with the voice of a different language.
 */
export function speakText(
  text: string,
  language: string,
  { recorded = false, playback, onDone }: SpeakOptions = {},
): void {
  stopSpeaking();
  const token = playToken;
  const done = once(onDone);
  activeDone = done;
  const trimmed = text.trim();
  if (!trimmed) {
    done();
    return;
  }

  const accent = playback?.accent ?? null;
  // The first accent is the one of the stored recordings.
  const recordedAccent = accent === accentsFor(language)[0] ? null : accent;

  async function playRecording(): Promise<boolean> {
    const uri = await fetchNeuralSource(trimmed, language, recordedAccent).catch(() => null);
    if (token !== playToken) return true;
    if (!uri) return false;
    try {
      playSource(uri, playback?.rate ?? 1, done);
      return true;
    } catch {
      releasePlayer();
      return false;
    }
  }

  async function playOnDevice(): Promise<boolean> {
    const voices = await deviceVoices();
    if (token !== playToken) return true;
    const voice = pickDeviceVoice(voices, language, accent);
    if (!voice && voices.length > 0) return false;
    speakWithDevice(trimmed, language, voice, playback?.rate ?? DEVICE_RATE, done);
    return true;
  }

  async function play(): Promise<void> {
    const [first, second] = recorded
      ? [playRecording, playOnDevice]
      : [playOnDevice, playRecording];
    if (!(await first()) && !(await second())) done();
  }

  void play().catch(done);
}

export function stopSpeaking(): void {
  playToken += 1;
  releasePlayer();
  void Speech.stop();
  activeDone?.();
}
