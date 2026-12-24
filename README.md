# Loqua

**English, every day.** A web-first app for learning English progressively, adaptively, and
conversationally, with Android as the final client.
It builds the path around the learner's real gaps (grammar, vocabulary, everyday
comprehension) instead of forcing everyone through the same linear course.

> **Status:** app 0.4.1. M1-M5.5 are complete, M6 (web hardening) is in progress, then comes M7,
> the Android release; standalone APKs can already be built. Open M6 gates: a decision on crash
> reporting (Sentry), load tests, a backup and restore drill, and a sampled live eval. iOS and desktop
> are out of scope (ADR-025). The app is online-first: no offline queue (ADR-023). See
> `docs/02-roadmap.md`.

## What the app does

- **Today**: a lesson on the skill of the day, sized on the learner's daily minutes, plus the daily
  practice of the 3,000 most used words.
- **Practice**: recurring mistakes, saved phrases with spaced repetition, and films, series and books
  at the right level.
- **Talk**: guided conversations by voice or text, with corrections and a final report.
- **Progress**: level per skill, recurring mistakes, comparison with the week before, a goal for the
  next one and milestones.
- **Everywhere**: tap a word to see its meaning, listen to sentences, ask for a hint or a translation.
  Levels go from A1 to C1, with an entry check and level tests.
- **Web**: light and dark theme, following the system. The Android app is light only for now.

## In one sentence

Adaptive assessment -> learner model -> generated and validated curriculum -> daily loop
(FSRS review + contextual exercises + AI conversation) -> gamification and notifications
-> metrics of real competence.

## Key decisions

| Area              | Choice                                                                                                                                  |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Name              | **Loqua** — English, every day.                                                                                                         |
| Client            | Expo (React Native) + expo-router + React Native Web + Tamagui, TypeScript                                                              |
| Platforms         | Web first, then Android. iOS and desktop are out of scope (ADR-025).                                                                    |
| Runtime           | Node 26 LTS, pnpm 12, TypeScript 6, Turborepo                                                                                           |
| Database          | Postgres (Supabase) as source of truth; online-first, no local mirror                                                                   |
| Auth              | Anonymous-first, email magic-link sign-in restores the server account; link email from Settings                                         |
| Backend           | Hono as the only data API. In production it runs as a Supabase Edge Function (ADR-026); locally on Node or Docker                       |
| Text AI           | DeepSeek first (cheap), provider-agnostic gateway in Hono, versioned prompts, daily budget per learner that also covers speech-to-text  |
| Speech            | AssemblyAI for speech-to-text, Web Speech as fallback. ElevenLabs voices recorded once per sentence, device voice as fallback (ADR-027) |
| SRS               | FSRS-7 via `ts-fsrs` v6 (requires Node >= 24)                                                                                           |
| Learner model     | Elo per micro-skill + evidence tracking, CEFR A1-C1 with test-out                                                                       |
| UI / explanations | Italian UI in phase 1; explanations in simple target language (default) or native, configurable                                         |
| Languages         | English target + Italian native + Italian UI in phase 1; UI locale and target/native language are configuration, not code               |
| Recommendations   | Movies, series, and books with taste onboarding, A1-C1 level fit, feedback loop, legal availability                                     |
| Content           | 3,618 authored exercises and 250 media titles + deterministic selection + adaptive generation (not a fixed course)                      |
| Data path         | Hono for all user data and AI; the client uses Supabase only for Auth                                                                   |
| Safety / privacy  | Untrusted AI input, moderation, consent gates (analytics included), retention, request limits                                           |
| Gamification      | Production streak, reuse-based XP, quests, badges. No hearts/energy                                                                     |

## Documentation

| Document                           | Content                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| `docs/00-decisions.md`             | ADRs: decisions, rejected alternatives, revisit triggers                                         |
| `docs/01-prd.md`                   | PRD: vision, persona, functional and non-functional requirements, metrics                        |
| `docs/02-roadmap.md`               | Milestones M0-M7 with scope, exit criteria, and estimates                                        |
| `docs/03-architecture.md`          | Stack, layers, flows, security, costs                                                            |
| `docs/04-adaptive-engine.md`       | Assessment, learner model, curriculum, SRS, conversational tutor                                 |
| `docs/05-gamification.md`          | Mechanics, retention, notifications, ethical guardrails                                          |
| `docs/06-ai-harness.md`            | Prompt registry, schemas, evals, caching, budget, model routing                                  |
| `docs/07-ux.md`                    | Information architecture, screens, flows, UI guidelines                                          |
| `docs/08-data-schema.md`           | Postgres canonical schema, RLS, invariants                                                       |
| `docs/09-testing.md`               | Test strategy, quality gates, CI, release checklist                                              |
| `docs/10-backlog.md`               | Epics and stories with MoSCoW priority                                                           |
| `docs/11-content-ops.md`           | Item lifecycle, coverage, QA, audio, media catalog                                               |
| `docs/12-media-recommendations.md` | Taste onboarding, ranking, feedback, legal constraints                                           |
| `docs/13-safety-privacy.md`        | Threat model, prompt injection, GDPR/AI Act, retention, encryption                               |
| `docs/14-observability-ops.md`     | Events, SLOs, dashboards, release, runbooks                                                      |
| `docs/15-agent-workflow.md`        | Token efficiency, Caveman evaluation, autonomous testing, skills                                 |
| `docs/16-agent-context.md`         | Short context pack for coding agents                                                             |
| `docs/17-learning-experience.md`   | Research-backed coverage model, level UX, content batches                                        |
| `docs/18-content-blueprint.md`     | Theme bank, 60 scenarios, recipes and content metadata                                           |
| `docs/prompts/`                    | Versioned prompt specs (assessment, exercises, tutor, correction, plan, media, adaptive content) |
| `AGENTS.md`                        | Development harness: conventions, commands, definition of done                                   |

## Repository layout

```
apps/
  app/            # Expo app: web (primary) and Android
packages/
  core/           # pure domain: assessment, sessions, SRS, words, phrases, gamification
  db/postgres/    # Drizzle schema and repositories (source of truth)
  ai/             # provider gateway, prompts, Zod schemas, cost table
  ui/             # design tokens (light and dark) and i18n catalogs (it, en)
  content/        # exercises, dictionary, essential words, media catalog, rule-bank
services/
  api/            # Hono API: all user data, AI gateway, export/delete
supabase/
  migrations/     # Postgres migrations + RLS policies
  functions/api/  # the API bundled as an Edge Function
infra/            # Docker Compose: API, Caddy; optional monitoring profile
tools/
  brand/          # logo, icons and splash screen
  android/        # doctor, build and standalone APK
  content/        # coverage, review and promotion of exercises
  db/             # reset, RLS, migration and backup checks
  e2e/            # interface tests on the exported web app
  eval/           # prompt evaluation harness
  ops/            # dashboard, latency, retention
  verify/         # autonomous verification harness (compact output)
.opencode/skills/ # project skills for coding agents
docs/
```

## Getting started

You need Node 26, pnpm 12 and, for the local database, Docker. If a pnpm installed through npm does
not start, reinstall the pinned version: `npm install -g pnpm@12.16.1`.

```bash
pnpm install
cp .env.example .env       # .env.local, if present, wins over .env
pnpm supabase:start        # local Postgres, Auth, Studio and Mailpit (Docker)
pnpm supabase:local:reset  # migrations + content
pnpm api:dev               # API on http://localhost:8787
pnpm web                   # web app
```

AI needs `DEEPSEEK_API_KEY`, voice input `ASSEMBLYAI_API_KEY` and new recordings
`ELEVENLABS_API_KEY`. Gemini and OpenAI keys are optional fallbacks.

## Commands

```bash
# App
pnpm dev                 # Expo dev server
pnpm web                 # web app
pnpm web:cloud           # web app against Supabase Cloud (.env only)
pnpm build:web           # static web export
pnpm android             # Expo dev server, opened on Android
pnpm android:doctor      # SDK/adb/emulator/JDK/AVD preflight
pnpm android:build       # Android development build
pnpm android:dev         # Metro for the installed development build
pnpm android:reverse     # map emulator localhost ports to the host
pnpm android:apk         # standalone APK in dist/ against the cloud (--emulator, --store)

# API and Docker
pnpm api:dev             # Hono API on Node
pnpm edge:build          # bundle the API for the Supabase Edge Function
pnpm infra:up            # API + Caddy (serves the web export)
pnpm infra:monitoring    # optional Uptime Kuma profile
pnpm api:check           # is the API image older than its sources?

# Checks
pnpm test                # Vitest, watch
pnpm test:ci             # Vitest, single run
pnpm test:e2e:web        # interface tests in a browser (no Docker, keys or network)
pnpm test:rls            # two-user isolation (Docker Postgres)
pnpm typecheck
pnpm lint
pnpm smoke:e2e           # local auth + RLS + API export
pnpm smoke:account       # queries on a real Postgres
pnpm smoke:ai            # live DeepSeek correction (needs a key)
node tools/verify/verify.mjs --level=fast|core|full

# Database
pnpm db:generate         # new migration from the schema
pnpm db:migrate          # apply migrations to DATABASE_URL
pnpm db:check            # schema drift
pnpm db:migration-test   # upgrade from the previous version
pnpm db:backup-drill     # dump and restore on a throwaway database

# Content
pnpm seed:content        # exercises and content graph
pnpm seed:demo           # demo learner with history (--reset, --android)
pnpm content:coverage    # coverage matrix and gaps
pnpm content:review      # sample of approved exercises to re-read
pnpm tts:warm            # record missing sentences (paid, needs a key)

# Evaluation and operations
pnpm eval:recorded       # prompt eval on fixtures (no network, no cost)
pnpm eval                # live prompt eval (needs keys)
pnpm ops:dashboard       # events, media, cost and latency snapshot
pnpm ops:retention       # retention dry-run; --apply to mutate
```

The full list, with the content batch tools, is in `AGENTS.md`.

`verify` fails when a step cannot start or when nothing was checked. CI runs `core` with a real
Postgres on every push and pull request, then the interface tests.

`pnpm supabase:reset` (without `:local`) is the fast test harness: a small Docker Postgres
(`loqua-postgres`, port `54329`) with an `auth.uid()` shim, used by `test:rls`. The full
local stack runs on `54321/54322` and is controlled by the Supabase CLI. See `infra/README.md`.

## Version policy

Use the latest compatible versions, not blind latest. Run `pnpm outdated -r` and
`docker compose pull` before releases.

- TypeScript is pinned to **6.0.3**: `typescript-eslint` 8.72 hard-fails on TS 7.0, so `tsc`
  and ESLint cannot use TS 7 in the same toolchain yet. Bump both together when
  typescript-eslint supports it.
- Our containers use `node:26-alpine`, `postgres:18-alpine`, `caddy:2-alpine`, and
  `uptime-kuma:2` (optional monitoring profile).
- The Supabase CLI controls its own images, currently Postgres 17. That major follows the
  Supabase-supported version, not ours.

Web is a standard Expo Router SPA. It does not need COOP/COEP headers or a SQLite WASM database.

## Guiding principles

1. **Production before recognition.** What counts is speaking and writing, not tapping answers.
2. **Errors are content.** Recurring mistakes generate micro-drills, not punishments.
3. **Costs under control.** Foundation bank, caching, adaptive generation with caps, cheap models.
4. **Server-backed account.** Postgres is the source of truth; sign in with email to restore your data. Writes require connectivity.
5. **Measure competence, not streaks.** Streaks and XP are means, not the product.
6. **No fixed course.** A1-C1 placement, test-out, targeted remediation, and content that adapts to progress.

## License

To be defined (likely MIT for code, human-reviewed generated content).
