#!/usr/bin/env node
// Pre-generates native-voice audio for every listening sentence in the foundation bank, so
// learners hear neural speech instead of the device voice. Resumable: cached sentences are
// skipped, and a run stops cleanly when ElevenLabs credits run out.
//
// To spend little, new audio uses the live model (half the credits) and goes shortest first, so
// each credit covers as many exercises as possible. Sentences with digits keep the main model,
// because the live one can misread numbers. Audio already stored with either model is kept.
//
//   pnpm tts:warm                       dry run: counts sentences and missing characters
//   pnpm tts:warm --apply [--max-credits=20000] [--lang=en]
//
// Storage: DATABASE_URL when set; otherwise SUPABASE_URL + SUPABASE_SECRET_KEY (hosted project).
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ELEVENLABS_DEFAULT_LIVE_MODEL,
  ElevenLabsError,
  ElevenLabsSynthesizer,
  InMemoryCostSink,
} from '@loqua/ai';
import { FOUNDATION_ITEMS } from '@loqua/content';
import { PostgresTtsAudioStore, type TtsAudioStore } from '@loqua/db-postgres';
import { Pool } from 'pg';

import { databaseNeedsTls } from '../src/bootstrap.js';
import { resolveSpeech, synthesizeSpeech, TtsError } from '../src/services/tts.js';

import { SupabaseRestTtsAudioStore } from './tts-rest-store.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(path.join(root, file));
  } catch {
    // Optional env files.
  }
}

function option(name: string): string | undefined {
  const prefix = `--${name}=`;
  return process.argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
}

const apply = process.argv.includes('--apply');
const lang = option('lang') ?? 'en';
const maxCredits = Number(option('max-credits') ?? '20000');
if (!Number.isFinite(maxCredits) || maxCredits <= 0) {
  throw new Error('--max-credits must be positive');
}

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.error('ELEVENLABS_API_KEY is not set (.env or .env.local)');
  process.exit(1);
}

/** Credits billed so far, as ElevenLabs reports them on each response. */
let billedCredits = 0;
const countingFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  billedCredits += Number(response.headers.get('character-cost') ?? 0);
  return response;
};

const voiceOptions = {
  apiKey,
  fetchImpl: countingFetch,
  ...(process.env[`ELEVENLABS_VOICE_${lang.toUpperCase()}`]
    ? { voices: { [lang]: process.env[`ELEVENLABS_VOICE_${lang.toUpperCase()}`] ?? '' } }
    : {}),
};
const mainSynthesizer = new ElevenLabsSynthesizer({
  ...voiceOptions,
  ...(process.env.ELEVENLABS_MODEL ? { model: process.env.ELEVENLABS_MODEL } : {}),
});
const liveSynthesizer = new ElevenLabsSynthesizer({
  ...voiceOptions,
  model: process.env.ELEVENLABS_LIVE_MODEL || ELEVENLABS_DEFAULT_LIVE_MODEL,
});

function synthesizerFor(text: string): ElevenLabsSynthesizer {
  return /\d/.test(text) ? mainSynthesizer : liveSynthesizer;
}

/** Flash and Turbo models bill half a credit per character, the others one. */
function expectedCredits(text: string): number {
  return Math.ceil(text.length * (/flash|turbo/.test(synthesizerFor(text).model) ? 0.5 : 1));
}

async function isStored(text: string): Promise<boolean> {
  for (const synthesizer of [mainSynthesizer, liveSynthesizer]) {
    const { key } = resolveSpeech(synthesizer, { text, targetLang: lang, voice: 'default' });
    if (await store.has(key)) return true;
  }
  return false;
}

const sentences = [
  ...new Set(
    // Concept ids are namespaced by target language (en.gram...).
    FOUNDATION_ITEMS.filter((item) => item.conceptId.startsWith(`${lang}.`) && item.audioText)
      .map((item) => item.audioText?.trim() ?? '')
      .filter(Boolean),
  ),
];

const databaseUrl = process.env.DATABASE_URL;
const supabaseUrl = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const pool = databaseUrl
  ? new Pool({
      connectionString: databaseUrl,
      ssl: databaseNeedsTls(databaseUrl) ? { rejectUnauthorized: false } : undefined,
      max: 2,
    })
  : null;
let store: TtsAudioStore;
if (pool) {
  store = new PostgresTtsAudioStore(pool);
} else if (supabaseUrl && secretKey) {
  store = new SupabaseRestTtsAudioStore(supabaseUrl, secretKey);
} else {
  console.error('Set DATABASE_URL, or SUPABASE_URL + SUPABASE_SECRET_KEY');
  process.exit(1);
}
console.log(`storage: ${pool ? 'postgres' : `supabase rest ${new URL(supabaseUrl ?? '').host}`}`);
const costSink = new InMemoryCostSink();

try {
  const missing: string[] = [];
  for (const text of sentences) {
    if (!(await isStored(text))) missing.push(text);
  }
  missing.sort((a, b) => a.length - b.length);
  const missingCredits = missing.reduce((total, text) => total + expectedCredits(text), 0);
  console.log(
    `tts:warm ${lang} model=${liveSynthesizer.model} sentences=${sentences.length} cached=${sentences.length - missing.length} missing=${missing.length} (~${missingCredits} credits)`,
  );
  if (!apply) {
    console.log('dry run: add --apply to synthesize the missing sentences');
  } else {
    let spent = 0;
    let done = 0;
    for (const text of missing) {
      if (Math.max(spent, billedCredits) + expectedCredits(text) > maxCredits) {
        console.log(`stopped at --max-credits=${maxCredits}; run again to continue`);
        break;
      }
      try {
        await synthesizeSpeech(
          { text, targetLang: lang, voice: 'default', userId: null },
          {
            synthesizer: synthesizerFor(text),
            store,
            usage: { budget: { canSpend: () => true, record: () => undefined }, costSink },
          },
        );
      } catch (error) {
        const cause = error instanceof TtsError ? error.cause : error;
        if (cause instanceof ElevenLabsError && cause.code === 'quota_exceeded') {
          console.log('ElevenLabs credits exhausted; run again when the quota resets');
          break;
        }
        if (cause instanceof ElevenLabsError || error instanceof TtsError) {
          const reason = cause instanceof Error ? cause.message : String(cause);
          console.error(`skipped (${reason}): ${text.slice(0, 60)}`);
          continue;
        }
        throw error;
      }
      spent += expectedCredits(text);
      done += 1;
      if (done % 25 === 0)
        console.log(`  ${done}/${missing.length} (~${spent} credits, billed ${billedCredits})`);
    }
    console.log(
      `synthesized=${done} credits=~${spent} billed=${billedCredits} estimated_usd=${costSink.totalUsd().toFixed(2)} remaining=${missing.length - done}`,
    );
  }
} finally {
  await pool?.end();
}
