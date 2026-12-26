# Loqua agent context pack

Short map for coding agents working on Loqua. Read this first; open full docs only when needed.
Authoritative details live in `docs/` and `AGENTS.md`.

## Status

- Phase 0 and M1-M5.5 complete. M2 content approved by the maintainer on 2026-11-02.
  Placement timing is modeled and reportable via pnpm placement:timing; a real 4G
  AssemblyAI stream remains a release check.
- Landed: pnpm/Turborepo workspace, `packages/core` domain (profile, consent, devices,
  export checksum), Postgres Drizzle schema + RLS migration, Hono API (JWKS,
  export/delete, consent gate), DeepSeek gateway + recorded eval, i18n catalogs, Expo
  shell with onboarding and 5 tabs.
- Online-first (ADR-023): no PowerSync, no SQLite mirror, no offline write queue.
- Production: Supabase Cloud, with the API as the Edge Function `api` (ADR-026). Docker (Supabase
  CLI stack, API image, Caddy) is for local development. Local `.env.local` overrides `.env`.
- M2 landed: pure placement engine (Elo, stop rule, CEFR intervals), assessment tables + RLS,
  Hono placement routes, and an Expo placement/result flow. The blueprint covers 5 objective
  skills including listening; writing is evaluated live by `assessment.evaluate` and speaking
  is recorded, transcribed by AssemblyAI and evaluated with the same two-pass rubric. Both are
  consent-gated and skippable. Result/progress can measure all 7 skills. Browser mic -> assembly
  E2E is covered by `smoke:speaking:web`.
- Progress tab reads `GET /v1/progress`: overall level, per-skill theta/confidence/mastery,
  recent level events and placement priorities. No offline cache.
- M2 content foundation: 76-concept knowledge graph, 28 can-dos, 33 rule-bank entries, and
  the item bank (3,884 items by the end of 2026, 310 of them speaking or writing). `pnpm content:coverage:strict` and
  `pnpm content:review` are gates.
- M3 foundation: sessions/session_items/attempts/error_events/saved_phrases/srs_cards/srs_reviews,
  FSRS-7 wrapper, deterministic 40/30/30 session planner, attempt updates, and a Today -> session
  loop with resume. SRS cards are created/reviewed from session attempts. Wrong answers are
  written to the error bank; the 3rd occurrence in 14 days appends a same-skill drill item.
  Mistakes, conversations and promotion feed one profile (ADR-032); past sessions in `/history`.
- M3 progress: SRS answer tolerance, hint/slow rating penalty, daily backlog cap, saved phrases
  (`/v1/phrases`), user feedback (`/v1/feedback`, `user_feedback` + RLS), and a deterministic
  14-day curriculum (`/v1/curriculum`). The session player supports MCQ, text and word-order
  modes across 8 exercise types; text/order items schedule `production` SRS cards. Content
  generation (`content.generate` v1): private pending items, TTL, daily cap, rule-bank and
  self-check validation, dedupe and owner-only serving. Generation takes `targetLang` from the
  profile, derives `skillIdFor(targetLang, skill)` and rejects concepts from another language
  (`language_mismatch`). Content packs have update/rollback via
  `tools/content/packs.mjs`; session state is server-backed and resumes after sign-in.
  Promotion of a generated item to the global bank requires explicit review;
  `pnpm content:promote` lists and approves/rejects pending items after the automated gate.
- M4 progress: about 3,000 scenarios, text turns, utterance-level voice turns (record -> AssemblyAI -> tutor),
  browser Web Speech fallback, TTS playback, and a post-hoc report with rule-validated
  corrections, focus points and useful phrases. Conversation errors create `micro` drills and
  production SRS cards when a matching bank item exists. A 40-turn/day quota is enforced;
  prompt-injection/unsafe text checks and per-turn latency/cost metadata are in place. Still
  implemented: web streaming STT + RMS VAD (utterance upload fallback on native), summarized
  older-turn context with a hard character cap, TTS phrase cache, 20-case A1-C1 conversation
  eval, cost gate, and pnpm ops:latency full-turn p95 measurement (an upper bound until LLM
  token streaming lands).
- Structural hardening: placement/session route logic lives in `services/api/src/services/`;
  SRS cards are unique per `(user, profile, source, type)`; the account export includes
  sessions, session items/turns, attempts, errors, SRS, XP and generated items; profile
  placement/server fields are immutable through `PUT /v1/profile`; `/v1/ai/call` is limited to
  `correction.evaluate` with a 20 KB input cap; content generation follows the profile
  `targetLang`.
- M5 complete: append-only `xp_events` with anti-grind (first correct attempt per item), level
  from XP, derived streak with one forgiven day every 7 (or weekends off), daily quests and weekly mission
  that grant XP when progress is read (`settleQuestRewards`), badges, and
  `GET /v1/gamification`; Today shows streak/XP/quests. `GET /v1/insights` adds a 7-day summary,
  28-day activity heatmap and recurring-error heatmap. Progress adds a skill radar, CEFR trend
  with confidence band and calendar. Notifications: pure timezone/DST-aware scheduler
  (`planNotifications`), max 2/day, quiet hours, sent dedupe, permission prompt once, native
  local scheduling via `expo-notifications`, web Notification API, in-app banners when
  denied/unsupported, `scheduled_notifications` persistence, preferences in
  `settings.notification_json`, `GET /v1/notifications`, `PUT /v1/notifications/preferences`,
  `POST /v1/notifications/sent`. Streak repair bridges one missed day after a 5-minute
  conversation (max one per 30 days); media-pick notifications fire when a taste profile
  exists; per-skill 1-10 game levels are returned by progress; `pnpm ops:dashboard` prints
  the event/media/cost/latency snapshot. Event taxonomy is validated server-side
  (`product_events`, `POST /v1/events`, `pnpm ops:events`).
- M2 decisions: concept mastery, test-out, remediation and challenge level are persisted in
  `user_concept_state` and `level_events`; the result screen shows next steps.
- M5.5 complete: 250-title media catalog (movies/series/books, A1-C1, legal regional
  availability), taste onboarding/reset, deterministic `rankMedia`, `media.explain`,
  `media.guide`, `media.reflect`, feedback -> taste updates, media progress/weekly plan,
  reflection -> saved phrases + SRS + XP, and its own pages reached from Pratica (`/library`, `/title`, `/taste`). Eval set:
  10 taste profiles x 5 regions in `packages/content/test/media-eval.test.ts`.
- M6 hardening in progress: device-scoped auth rejects revoked devices (`x-device-id`);
  `POST /v1/account/import` validates version/checksum/ownership; account routes moved to
  `services/api/src/routes/account.ts`; `pnpm db:migration-test` covers previous-version
  upgrades; `pnpm ops:retention` applies the audio/transcript/media/item retention policy;
  pseudo-locale `en-XA` and shared-component accessibility labels landed; Today shows the
  current curriculum day. Email sign-in (`/login` + magic link) restores the server profile;
  Settings can link email, switch account, or sign out. Remaining release gates are
  listed in `docs/02-roadmap.md` (M6).
- Next: finish the remaining M6 release gates, then M7 Android release. iOS and desktop are
  out of scope (ADR-025). Remaining runtime checks: live AssemblyAI
  stream/4G p95 and device notification smoke. Per-story status is in `docs/10-backlog.md`.
- Node 26 LTS (Volta pins pnpm to Node 26). pnpm 12. TypeScript 6. Turborepo.

## Product in one paragraph

Web-first English learning app (Android last; iOS/desktop out of scope), A1-C1 adaptive.
Postgres is the source of truth; the
client is online-first and reads/writes through Hono; Supabase is only Auth and Postgres. Content is a
bank + deterministic selection + on-demand generation (`content.generate`), never a fixed
course. AI runs through a JWT-gated Hono API. UI Italian, explanations in simple target
language. Gamification without hearts/energy. Media recommendations are metadata-only, legal,
spoiler-free, with taste feedback.

## Architecture

| Layer    | Where                      | Rule                                       |
| -------- | -------------------------- | ------------------------------------------ |
| UI       | `apps/app`                 | expo-router, RNW, Tamagui; no literal copy |
| Domain   | `packages/core`            | pure TS, no React/Expo/network             |
| Postgres | `packages/db/postgres`     | canonical schema, migrations, RLS          |
| AI       | `packages/ai`              | gateway, prompts, Zod, cost                |
| API      | `services/api`             | Hono: all user data, AI, export/delete     |
| Content  | `packages/content`         | item bank, media catalog, rule-bank        |
| Infra    | `supabase/`, Docker, Caddy | Supabase Cloud, EU; Docker only locally    |

## Key decisions

- ADR-016: Supabase + Hono, email magic-link accounts. ADR-023 removes
  PowerSync/offline.
- ADR-017: A1-C1, test-out, promotion, remediation without demotion.
- ADR-018: adaptive content, foundation-first, generation only on trigger.
- ADR-020: DeepSeek-first cheap text routing; Gemini/OpenAI optional.
- ADR-033: DeepSeek is for the app at runtime only; the coding agent writes and reviews shared
  content. Theory lessons in `packages/content/theory`, exercise layout from `describeExercise`.
- ADR-026: production is serverless; ADR-021 (Docker) is for local development.
- Language is data (`target_lang`, `native_lang`, `ui_locale`, `explanation_mode`).
- RLS on every user table; `users.id = auth.uid()`.
- Media: metadata only, legal availability, no piracy, no spoilers.

## Learning experience

The private-beta coverage target is 2,400 practice + 600 assessment, 300 listening, 150
speaking and 100 writing tasks. Use `docs/18-content-blueprint.md` for themes, scenarios,
combination recipes and the metadata schema. For the current bank, use `pnpm content:coverage:target`
to see the gap. The baseline gate in `verify` remains the release guard until beta content lands.

See `docs/17-learning-experience.md` for the coverage model, level-by-level UX and content
batch plan. Coverage is measured by level x skill x can-do x concept, not by item count alone.

## Commands

```bash
pnpm supabase:start / supabase:local:reset / supabase:reset
pnpm infra:up / infra:down / infra:logs / infra:monitoring / api:check
pnpm api:dev
pnpm dev / android / web
pnpm android:doctor / android:reverse / android:build / android:apk / android:dev
pnpm seed:demo [--reset] [--android]   # demo learner; --android signs the emulator in
pnpm test / test:ci / test:rls / typecheck / lint / content:review
pnpm db:generate / db:migrate / db:check / db:migration-test / db:backup-drill
pnpm seed
pnpm eval / eval:recorded / eval:media
pnpm ops:events / ops:latency / ops:dashboard / ops:retention
pnpm placement:timing
pnpm content:promote
pnpm content:batch plan|review|approve|reject
pnpm smoke:account / smoke:speaking:live / smoke:speaking:web / smoke:supabase / smoke:e2e / smoke:ai
node tools/verify/verify.mjs --level=fast|core|full
```

## Read this when…

| Task                   | Read                                                         |
| ---------------------- | ------------------------------------------------------------ |
| Product scope          | `docs/01-prd.md`                                             |
| Plan/estimates         | `docs/02-roadmap.md`, `docs/10-backlog.md`                   |
| System design          | `docs/03-architecture.md`                                    |
| Learner model/CEFR/SRS | `docs/04-adaptive-engine.md`                                 |
| Content generation     | `docs/11-content-ops.md`, `docs/prompts/adaptive-content.md` |
| Prompts/evals          | `docs/06-ai-harness.md`, `docs/prompts/`                     |
| Data/RLS               | `docs/08-data-schema.md`                                     |
| Auth/RLS               | `docs/03-architecture.md`, ADR-016                           |
| Safety/privacy         | `docs/13-safety-privacy.md`                                  |
| Ops/observability      | `docs/14-observability-ops.md`                               |
| Agent workflow         | `docs/15-agent-workflow.md`, `.opencode/skills/`             |
| Media recs             | `docs/12-media-recommendations.md`                           |
| Android emulator       | `.opencode/skills/android-emulator/SKILL.md`                 |

## Invariants to never break

- Postgres authoritative; the client has no local write queue.
- `attempts`, `srs_reviews`, `error_events`, `xp_events`, `prompt_calls` append-only.
- One active plan per profile; one card per `(user, profile, source, type)`.
- Only approved items served; generated items private + validated + TTL.
- Corrections need a valid `rule_id`, exact `span`, confidence ≥ 0.7.
- Consent before AI/voice; audio deleted within 24-48h; no PII in logs.
- No secrets in client/bundle/logs. Provider keys only in Hono.
- No fixed course; no full transcripts; no piracy links.

## Token discipline

- Answer first; no recap.
- Read smallest window; grep/glob first.
- Targeted tests, then `verify`.
- Paste verify summary + failure excerpt, never full logs.
- Code/commands/paths verbatim.
- No emojis unless asked.
