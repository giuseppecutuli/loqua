#!/usr/bin/env node
/**
 * Forward the Android emulator's localhost ports to the host machine.
 *
 * The app uses http://localhost:8787 for the Hono API and
 * http://127.0.0.1:54321 for local Supabase Auth. Inside the emulator those
 * addresses point to the emulator itself; adb reverse maps them to the host.
 */
import { existsSync } from 'node:fs';

import { androidPaths, run } from './sdk.mjs';

const ports = [54321, 8787, 8081];
const { adb } = androidPaths();

if (!adb || !existsSync(adb)) {
  console.error('adb not found. Install Android SDK platform-tools or run pnpm android:doctor.');
  process.exit(1);
}

const devices = run(adb, ['devices']);
const attached = (devices.stdout ?? '')
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.trim())
  .filter((line) => line.length > 0);
const ready = attached.some((line) => line.startsWith('emulator-') && line.endsWith('device'));
if (!ready) {
  console.error('No running Android emulator detected.');
  console.error(
    'Start the AVD in Android Studio (or with the SDK emulator) and rerun pnpm android:reverse.',
  );
  process.exit(1);
}

for (const port of ports) {
  const result = run(adb, ['reverse', `tcp:${port}`, `tcp:${port}`]);
  if (result.status !== 0) {
    console.error(`adb reverse failed for port ${port}: ${(result.stderr ?? '').trim()}`);
    process.exit(1);
  }
}

const list = run(adb, ['reverse', '--list']);
console.log('android reverse ready:');
console.log((list.stdout ?? '').trim() || `mapped ${ports.join(', ')}`);
