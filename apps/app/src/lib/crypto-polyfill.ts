import { getRandomValues } from 'expo-crypto';

// Hermes on Android has no Web Crypto; packages/core generates UUID v7 ids with
// globalThis.crypto.getRandomValues, so install the native CSPRNG before any id is created.
type RandomSource = { getRandomValues: typeof getRandomValues };

const scope = globalThis as unknown as { crypto?: Partial<RandomSource> };
if (typeof scope.crypto?.getRandomValues !== 'function') {
  scope.crypto = Object.assign(scope.crypto ?? {}, { getRandomValues });
}
