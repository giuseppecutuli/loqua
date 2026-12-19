---
name: android-emulator
description: Use when running or testing the Expo app on a local Android emulator (Android Studio AVD), including Expo Go, development builds, adb reverse, microphone and notification permission paths, or Maestro setup. Triggers include android, emulator, avd, adb, expo go, dev build, microphone permission, notifications, maestro.
---

# Android emulator testing

Web stays the primary client; Android is the final supported client (ADR-025).
The local emulator is enough for development and M7 smoke tests. A real device
is only needed for the release checks (notifications on a real device, streaming
voice/latency, store build).

## Prerequisites

- Android Studio with the SDK (`%LOCALAPPDATA%\Android\Sdk` on Windows) and an
  AVD. The repo has `Medium_Phone_API_37.0`.
- Android Studio bundled JDK (`C:\Program Files\Android\Android Studio\jbr`).
  `tools/env/run.mjs` auto-detects both the SDK and JBR; setting `ANDROID_HOME`,
  `JAVA_HOME`, `platform-tools` and `emulator` on PATH is optional.
- Node 26 LTS + pnpm 12 (already required by the repo).
- For `pnpm android:build` only (React Native 0.88.1 requires them):
  `build-tools;37.0.0`, `ndk;27.1.12297006`, `cmake;3.30.5`. Expo Go does not need
  them. Install with `sdkmanager "build-tools;37.0.0" "ndk;27.1.12297006" "cmake;3.30.5"`.
- Running local services for a full test:
  - `pnpm supabase:start`
  - `pnpm supabase:local:reset` (full stack at 54321/54322, Mailpit at 54324)
  - `pnpm api:dev` (Hono at 8787)
  - `.env.local` copied from `.env.example`

Run `pnpm android:doctor` before anything else. It checks SDK, adb, emulator,
platform, build-tools, AVD, JDK, `.env.local`, and whether an emulator is
connected.

## Port mapping (mandatory)

The app uses `http://localhost:8787` (API) and `http://127.0.0.1:54321`
(Supabase Auth). Inside the emulator those addresses point to the emulator, not
the host. After starting the AVD:

```bash
pnpm android:reverse
```

This maps `54321`, `8787`, and `8081` with `adb reverse`. Prefer this over
changing URLs to `10.0.2.2`, because local Supabase tokens keep the
`127.0.0.1` issuer and the API verifies that issuer/JWKS.

## Run modes

### Quick: Expo Go

1. Start the AVD in Android Studio.
2. `pnpm android:reverse`
3. `pnpm android` (Expo CLI opens/installs Expo Go on the emulator).
4. Start Supabase and the API on the host.

Use this for onboarding, placement, session, progress, and sign-in UI. Expo Go
has limitations for `expo-notifications` (no remote push) and some native
behavior; use a development build for notification/permission checks.

### Full: development build (recommended for M7)

```bash
pnpm android:build   # prebuild + local.properties (sdk.dir, cmake.dir) + expo run:android
pnpm android:dev     # subsequent Metro starts with --dev-client
```

Windows path length: native CMake builds of `react-native-screens`/`react-native-worklets`
inside `node_modules/.pnpm` exceed 260 chars. SDK CMake 3.22.1/3.30.5 ship ninja 1.10.2,
which fails with `manifest 'build.ninja' still dirty after 100 tries` even with
`LongPathsEnabled=1`. Never fix this with hand-made junctions (`node_modules/.pnpm` ->
`C:\p`, packages moved elsewhere): Metro cannot resolve packages through them and web/Android
bundling breaks. Use a CMake whose bundled ninja is >= 1.12 via `cmake.dir` in
`android/local.properties` instead: `sdkmanager "cmake;3.31.6"`, then `pnpm android:build`
(`tools/android/local-properties.mjs` writes `cmake.dir` after prebuild). The doctor checks it.

Android 17 debug builds load the bundle from Metro over the local network: if the app shows
"Unable to load script" after the "Nearby devices" prompt was denied, run
`adb shell pm grant app.loqua.mobile android.permission.ACCESS_LOCAL_NETWORK`.

Start Metro without `CI=1`: CI mode disables file watching, so the device keeps getting the
old bundle after edits. Use `--clear` once after dependency or Tamagui changes.

## Hermes gaps

Hermes on Android ships a partial `Intl` (no `PluralRules`) and no Web Crypto. The UI
package falls back to one/other plural rules (`selectPluralCategory`) and
`apps/app/src/lib/crypto-polyfill.ts` installs `expo-crypto` `getRandomValues` before any
UUID v7 is generated. Web works without them, so test new `Intl`/`crypto` usage on Android.

First build downloads Gradle 9.4.x and Android dependencies. `apps/app/android/`
is generated and ignored; never commit it. A debug build permits cleartext
localhost HTTP. If Gradle complains about Java, set `JAVA_HOME` to the Android
Studio JBR (or install JDK 17/21).

## Local test checklist

For screens that need history (Progress, error notebook, phrases), run
`pnpm seed:demo --android`: it creates `demo@loqua.test` through the API (placement, three
sessions, phrases; no AI calls) and opens the emulator app signed in as that user.
`--reset` recreates it.

- First launch -> anonymous session -> onboarding.
- Sign-in: `/login` magic link arrives in Mailpit (`http://127.0.0.1:54324`);
  the link opens `loqua://` and restores the server profile. Add the deployed
  origin/`loqua://**` to Supabase redirect URLs when changing hosts.
- Session: start, answer, resume, complete; check Today plan focus.
- Microphone: use the emulator extended controls (host microphone) to allow
  input, and test the denied path. Text input must remain usable.
- Notifications: Android 13+ runtime permission; denied state must switch to
  in-app banners without re-prompting.
- Media: taste form, recommendations, reflection.
- Verify the device receives requests: if API/Supabase fail, rerun
  `pnpm android:reverse` and confirm `adb reverse --list`. If requests reach the API but
  fail (CORS, missing route), run `pnpm api:check` and rebuild the API image.

## Maestro (optional E2E)

Install Maestro separately (`curl -Ls https://get.maestro.mobile.dev | bash`),
then author flows under `apps/app/e2e/` or `tools/e2e/`. `pnpm test:e2e:mobile`
is not wired yet; M7 owns Maestro Android E2E (`pnpm android:doctor` is the
current preflight).

## Rules

- Never commit `apps/app/android/` or `apps/app/ios/` (generated by prebuild).
- Do not replace `localhost` with `10.0.2.2` without checking Supabase issuer.
- Do not log tokens, emails, or `adb` output containing personal data.
- Test permission-denied and network-down states, not only the happy path.
- Keep Android smoke checks local; no production data, no live store builds.
