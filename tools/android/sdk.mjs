import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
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
