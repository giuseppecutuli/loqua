import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const exe = process.platform === 'win32' ? '.exe' : '';

function firstExisting(candidates) {
  return candidates.find((candidate) => candidate && existsSync(candidate)) ?? null;
}

export function findSdk() {
  const home = os.homedir();
  return firstExisting([
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.platform === 'win32'
      ? path.join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk')
      : null,
    process.platform === 'darwin' ? path.join(home, 'Library', 'Android', 'sdk') : null,
    process.platform === 'linux' ? path.join(home, 'Android', 'Sdk') : null,
  ]);
}

export function findJavaHome() {
  const home = os.homedir();
  return firstExisting([
    process.env.JAVA_HOME,
    process.platform === 'win32' ? 'C:\\Program Files\\Android\\Android Studio\\jbr' : null,
    process.platform === 'darwin'
      ? '/Applications/Android Studio.app/Contents/jbr/Contents/Home'
      : null,
    process.platform === 'linux' ? path.join(home, 'android-studio', 'jbr') : null,
  ]);
}

export function androidPaths() {
  const sdk = findSdk();
  const javaHome = findJavaHome();
  return {
    sdk,
    adb: sdk ? path.join(sdk, 'platform-tools', `adb${exe}`) : null,
    emulator: sdk ? path.join(sdk, 'emulator', `emulator${exe}`) : null,
    javaHome,
    java: javaHome
      ? path.join(javaHome, 'bin', `java${exe}`)
      : process.platform === 'win32'
        ? 'java.exe'
        : 'java',
  };
}

export function run(command, args, options = {}) {
  return spawnSync(command, args, { encoding: 'utf8', shell: false, ...options });
}

function compareVersions(left, right) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const delta = (a[index] ?? 0) - (b[index] ?? 0);
    if (delta !== 0) return delta;
  }
  return 0;
}

// SDK CMake >= 3.31 bundles ninja >= 1.12, the first ninja that supports Windows long paths.
// Older bundles (ninja 1.10.2) fail React Native CMake builds under node_modules/.pnpm with
// "manifest 'build.ninja' still dirty after 100 tries".
export const MIN_LONG_PATH_CMAKE = '3.31.0';

export function findLongPathCmake(sdk) {
  if (!sdk) return null;
  const root = path.join(sdk, 'cmake');
  if (!existsSync(root)) return null;
  const versions = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^\d+(\.\d+)+$/.test(entry.name))
    .map((entry) => entry.name)
    .filter((version) => compareVersions(version, MIN_LONG_PATH_CMAKE) >= 0)
    .sort(compareVersions);
  const version = versions.at(-1);
  return version ? { version, dir: path.join(root, version) } : null;
}
