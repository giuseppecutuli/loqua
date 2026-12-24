import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateUuidV7 } from '@loqua/core';

import { supabase } from './supabase';

export interface Identity {
  readonly userId: string;
  readonly isAnonymous: boolean;
  readonly email: string | null;
}

const DEVICE_KEY = 'loqua.device_id';

const cachedDeviceIds = new Map<string, string>();

function toIdentity(user: {
  readonly id: string;
  readonly is_anonymous?: boolean;
  readonly email?: string | null;
}): Identity {
  return {
    userId: user.id,
    isAnonymous: user.is_anonymous ?? false,
    email: user.email ?? null,
  };
}

let settleFirstSignIn: () => void = () => undefined;

/** Settles once the app has tried to sign in, whatever the outcome. */
export const firstSignIn = new Promise<void>((resolve) => {
  settleFirstSignIn = resolve;
});

export async function loadOrCreateIdentity(): Promise<Identity> {
  try {
    return await signIn();
  } finally {
    settleFirstSignIn();
  }
}

async function signIn(): Promise<Identity> {
  if (!supabase) throw new Error('Supabase is not configured');

  const session = await supabase.auth.getSession();
  if (session.data.session?.user) return toIdentity(session.data.session.user);

  const anonymous = await supabase.auth.signInAnonymously();
  if (anonymous.error || !anonymous.data.user) {
    throw new Error(anonymous.error?.message ?? 'anonymous_sign_in_failed');
  }
  return toIdentity(anonymous.data.user);
}

// A device row belongs to one user (RLS), so the id is scoped per account: signing in with
// email on an install that was anonymous before must register a new device, not reuse the old row.
export async function getOrCreateDeviceId(): Promise<string> {
  const session = supabase ? await supabase.auth.getSession() : null;
  const userId = session?.data.session?.user.id ?? 'signed-out';
  const cached = cachedDeviceIds.get(userId);
  if (cached) return cached;
  const key = `${DEVICE_KEY}.${userId}`;
  const existing = await AsyncStorage.getItem(key);
  if (existing) {
    cachedDeviceIds.set(userId, existing);
    return existing;
  }
  const created = generateUuidV7();
  await AsyncStorage.setItem(key, created);
  cachedDeviceIds.set(userId, created);
  return created;
}
