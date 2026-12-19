#!/usr/bin/env node
/**
 * Android emulator preflight.
 *
 * Discovers the Android SDK and Android Studio JDK even when they are not on
 * PATH, then reports what is ready and what is missing for local emulator tests.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkApiFreshness } from '../infra/api-freshness.mjs';
import {
  androidPaths,
  exe,
  findJavaHome,
  findLongPathCmake,
  MIN_LONG_PATH_CMAKE,
  run,
} from './sdk.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');

function listDirs(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

const results = [];
function add(status, label, detail = '') {
  results.push({ status, label, detail });
}

const nodeMajor = Number(process.versions.node.split('.')[0]);
add(nodeMajor >= 26 ? 'PASS' : 'FAIL', 'Node >= 26', `found ${process.versions.node}`);

const { sdk, adb, emulator } = androidPaths();
if (sdk) add('PASS', 'Android SDK', sdk);
else add('FAIL', 'Android SDK', 'set ANDROID_HOME or install via Android Studio');

add(adb && existsSync(adb) ? 'PASS' : 'FAIL', 'adb', adb ?? 'SDK not found');
add(
  emulator && existsSync(emulator) ? 'PASS' : 'FAIL',
  'emulator binary',
  emulator ?? 'SDK not found',
);

const platforms = sdk ? listDirs(path.join(sdk, 'platforms')) : [];
const buildTools = sdk ? listDirs(path.join(sdk, 'build-tools')) : [];
const ndk = sdk ? listDirs(path.join(sdk, 'ndk')) : [];
const cmake = sdk ? listDirs(path.join(sdk, 'cmake')) : [];
add(
  platforms.some((name) => name.startsWith('android-')) ? 'PASS' : 'FAIL',
  'Android platform',
  platforms.join(', ') || 'none',
);
add(
  buildTools.includes('37.0.0') ? 'PASS' : 'WARN',
  'build-tools 37.0.0',
  buildTools.join(', ') || 'none (needed only for pnpm android:build)',
);
add(
  ndk.includes('27.1.12297006') ? 'PASS' : 'WARN',
  'NDK 27.1.12297006',
  ndk.join(', ') || 'none (needed only for pnpm android:build)',
);
const longPathCmake = findLongPathCmake(sdk);
const cmakeReady = process.platform === 'win32' ? longPathCmake !== null : cmake.includes('3.30.5');
add(
  cmakeReady ? 'PASS' : 'WARN',
  process.platform === 'win32'
    ? `CMake >= ${MIN_LONG_PATH_CMAKE} (ninja long paths)`
    : 'CMake 3.30.5',
  cmake.join(', ') || 'none (needed only for pnpm android:build)',
);

let avds = [];
if (emulator && existsSync(emulator)) {
  const listed = run(emulator, ['-list-avds']);
  avds = (listed.stdout ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}
add(
  avds.length > 0 ? 'PASS' : 'FAIL',
  'AVD',
  avds.join(', ') || 'create an emulator in Android Studio',
);

const javaHome = findJavaHome();
const java = javaHome
  ? path.join(javaHome, 'bin', `java${exe}`)
  : process.platform === 'win32'
    ? 'java.exe'
    : 'java';
const javaCheck = existsSync(java) || javaHome === null ? run(java, ['-version']) : null;
if (javaCheck && javaCheck.status === 0) {
  const version =
    (javaCheck.stderr || javaCheck.stdout || '')
      .split(/\r?\n/)
      .find((line) => line.trim().length > 0) ?? 'java available';
  add('PASS', 'JDK', version.trim());
} else {
  add('FAIL', 'JDK', 'set JAVA_HOME to Android Studio JBR or install JDK 17/21');
}

let devices = [];
if (adb && existsSync(adb)) {
  const listed = run(adb, ['devices']);
  devices = (listed.stdout ?? '')
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}
add(
  devices.some((line) => line.startsWith('emulator-') && line.endsWith('device')) ? 'PASS' : 'WARN',
  'running emulator',
  devices.length > 0 ? devices.join(' | ') : 'none (start the AVD in Android Studio)',
);

const envFile = path.join(root, '.env.local');
if (existsSync(envFile)) {
  const text = readFileSync(envFile, 'utf8');
  const hasApi = /^EXPO_PUBLIC_API_URL=/m.test(text);
  const hasSupabase = /^EXPO_PUBLIC_SUPABASE_URL=/m.test(text);
  add(
    hasApi && hasSupabase ? 'PASS' : 'WARN',
    '.env.local',
    hasApi && hasSupabase
      ? 'client URLs present'
      : 'missing EXPO_PUBLIC_API_URL or EXPO_PUBLIC_SUPABASE_URL',
  );
} else {
  add('WARN', '.env.local', 'copy .env.example to .env.local for local services');
}

const api = checkApiFreshness();
add(api.status, 'API image up to date', api.detail);

for (const result of results) {
  const detail = result.detail ? ` - ${result.detail}` : '';
  console.log(`${result.status.padEnd(4)} ${result.label}${detail}`);
}

const failed = results.filter((result) => result.status === 'FAIL');
console.log('');
const devBuildMissing =
  !buildTools.includes('37.0.0') || !ndk.includes('27.1.12297006') || !cmakeReady;
if (failed.length === 0) {
  console.log(`ready: ${avds.length} AVD(s), ${devices.length} connected device(s)`);
  console.log(
    'next: start emulator -> pnpm android:reverse -> pnpm android (Expo Go) or pnpm android:build (dev build)',
  );
  if (devBuildMissing) {
    console.log('dev build packages missing (Expo Go still works):');
    console.log(
      `  sdkmanager "build-tools;37.0.0" "ndk;27.1.12297006" "cmake;${process.platform === 'win32' ? '3.31.6' : '3.30.5'}"`,
    );
  }
} else {
  console.log(`blocked: ${failed.length} missing prerequisite(s)`);
  console.log(
    'Android Studio already bundles the SDK and JBR; tools/env/run.mjs auto-detects both.',
  );
  if (process.platform === 'win32') {
    console.log('PowerShell example:');
    console.log('  $env:ANDROID_HOME = "$env:LOCALAPPDATA\\Android\\Sdk"');
    console.log('  $env:JAVA_HOME = "C:\\Program Files\\Android\\Android Studio\\jbr"');
    console.log(
      '  $env:Path += ";$env:ANDROID_HOME\\platform-tools;$env:ANDROID_HOME\\emulator;$env:JAVA_HOME\\bin"',
    );
  }
}
process.exit(failed.length > 0 ? 1 : 0);
