#!/usr/bin/env node
// pnpm android:apk: standalone APK against the cloud project, tuned for a small PC.
//   (default)    arm64 phones only, no R8, no store lint
//   --emulator   also x86_64, to run it on the emulator
//   --store      every ABI, R8 and lint: slow, for a store candidate
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { androidPaths } from './sdk.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const app = path.join(root, 'apps', 'app');
const android = path.join(app, 'android');
const store = process.argv.includes('--store');
const emulator = process.argv.includes('--emulator');

function fail(message) {
  console.error(`android:apk: ${message}`);
  process.exit(1);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.error) fail(result.error.message);
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// Only the public values may reach the app; the other keys in .env never leave this function.
function publicEnv() {
  const file = path.join(root, '.env');
  if (!existsSync(file)) fail('missing .env with EXPO_PUBLIC_SUPABASE_URL');
  const values = Object.fromEntries(
    readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .map((line) => /^(EXPO_PUBLIC_[A-Z_]+)=(.*)$/.exec(line))
      .filter((match) => match !== null)
      .map((match) => [match[1], match[2].trim().replace(/^(["'])(.*)\1$/, '$2')]),
  );
  const url = values.EXPO_PUBLIC_SUPABASE_URL;
  if (!url || !values.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    fail('.env needs EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  }
  return { ...values, EXPO_PUBLIC_API_URL: `${url}/functions/v1/api` };
}

// Prebuild wipes android/ and with it minutes of compiled C++, so it runs only when the native
// configuration or an image of the logo really changes. A new version number is written in place.
const { version, android: androidConfig, ...config } = readJson('app.json').expo;
const { versionCode, ...androidRest } = androidConfig;
const { dependencies } = readJson('package.json');
const assets = path.join(app, 'assets');
const images = readdirSync(assets)
  .sort()
  .map((file) => [
    file,
    createHash('sha256')
      .update(readFileSync(path.join(assets, file)))
      .digest('hex'),
  ]);
const fingerprint = createHash('sha256')
  .update(JSON.stringify({ config, androidRest, dependencies, images }))
  .digest('hex');
const stamp = path.join(android, '.loqua-prebuild');
const gradleFile = path.join(android, 'app', 'build.gradle');

function readJson(file) {
  return JSON.parse(readFileSync(path.join(app, file), 'utf8'));
}

function needsPrebuild() {
  if (!existsSync(gradleFile) || !existsSync(stamp)) return true;
  return readFileSync(stamp, 'utf8') !== fingerprint;
}

function writeVersion() {
  const current = readFileSync(gradleFile, 'utf8');
  const next = current
    .replace(/versionCode \d+/, `versionCode ${versionCode}`)
    .replace(/versionName "[^"]*"/, `versionName "${version}"`);
  if (next !== current) writeFileSync(gradleFile, next);
}

const { sdk, javaHome } = androidPaths();
if (!sdk || !javaHome) fail('Android SDK or JDK not found; run pnpm android:doctor');
const env = {
  ...process.env,
  ...publicEnv(),
  NODE_ENV: 'production',
  ANDROID_HOME: sdk,
  ANDROID_SDK_ROOT: sdk,
  JAVA_HOME: javaHome,
};

if (needsPrebuild()) {
  const expo = path.join(app, 'node_modules', 'expo', 'bin', 'cli');
  run(process.execPath, [expo, 'prebuild', '--platform', 'android', '--no-install'], {
    cwd: app,
    env,
  });
  writeFileSync(stamp, fingerprint);
}
writeVersion();
run(process.execPath, [path.join(here, 'local-properties.mjs')], { cwd: root, env });

const abis = store
  ? 'armeabi-v7a,arm64-v8a,x86,x86_64'
  : ['arm64-v8a', ...(emulator ? ['x86_64'] : [])].join(',');
const gradleArgs = [
  '-classpath',
  path.join(android, 'gradle', 'wrapper', 'gradle-wrapper.jar'),
  'org.gradle.wrapper.GradleWrapperMain',
  ':app:assembleRelease',
  '--console=plain',
  '--build-cache',
  '--max-workers=2',
  `-PreactNativeArchitectures=${abis}`,
  // One Java process instead of two: a second one pushes an 8 GB PC into swapping.
  '-Pkotlin.compiler.execution.strategy=in-process',
  '-Dorg.gradle.jvmargs=-Xmx2560m -XX:MaxMetaspaceSize=768m',
  ...(store
    ? []
    : [
        '-Pandroid.enableMinifyInReleaseBuilds=false',
        '-Pandroid.enablePngCrunchInReleaseBuilds=false',
        '-x',
        ':app:lintVitalRelease',
      ]),
];
const startedAt = Date.now();
run(path.join(javaHome, 'bin', process.platform === 'win32' ? 'java.exe' : 'java'), gradleArgs, {
  cwd: android,
  env,
});

const target = path.join(root, 'dist', `loqua-${version}${emulator ? '-emulator' : ''}.apk`);
mkdirSync(path.dirname(target), { recursive: true });
copyFileSync(path.join(android, 'app/build/outputs/apk/release/app-release.apk'), target);
const size = (statSync(target).size / 1e6).toFixed(0);
console.log(
  `${path.relative(root, target)} (${size} MB, ${abis}) in ${Math.round((Date.now() - startedAt) / 1000)} s`,
);
