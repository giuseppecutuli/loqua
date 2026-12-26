# Architecture and product decisions (ADRs)

Decision log. Each ADR states: context, decision, alternatives, consequences, and revisit
trigger. New decisions are appended; history is not rewritten.

Status: **accepted** unless stated otherwise. Reference date: November 2026.

---

## ADR-001 - Single Expo client (React Native + React Native Web)

> **Platform scope superseded by ADR-025:** only web and Android are supported; iOS and
> desktop are out of scope.

**Context.** The app needs Android, iOS, Web, and Desktop with one codebase, push
notifications, microphone access, audio, and fast iteration for a solo developer.

**Decision.** Expo SDK 58 (RN 0.88, React 19.3) with expo-router and React Native Web.
Single app in `apps/app`. Desktop as a Tauri v2 wrapper (M7). Web-specific components are
isolated in `.web.tsx` files; no DOM dependency in shared code.

**Rejected alternatives.**

- _PWA-only_: on iOS, push works only from the Home Screen, background audio is unreliable,
  and storage is subject to eviction. Does not meet requirements.
- _Tauri v2 mobile as the base_: excellent desktop, but remote push, background audio, and
  plugins require native work on mobile; ecosystem too young for the core.
- _Capacitor_: valid for web-only teams, but WebView UX and plugin quality vary.
- _Flutter_: strong on mobile, weak on web (bundle size, SEO, text selection); mobile is
  not the only platform.

**Consequences.**

- Realistic shared-code coverage is 85-95%; the rest are platform adapters.
- Web requires COOP/COEP headers for SQLite WASM (configured on the host).
- Native builds via EAS; iOS still needs a Mac or EAS Build.

**Revisit trigger.** If web becomes the primary platform, or native features are not
supported by Expo, consider a separate web frontend.

---

## ADR-002 — Local SQLite + Drizzle as the source of truth (phase 1)

**Status:** superseded by ADR-016 (server-backed accounts from day one). Kept for history.

**Context.** The app must work offline, be fast, and not require a backend during the
personal phase. The DB is the source of truth for user state.

**Decision.** `expo-sqlite` + Drizzle ORM, migrations with drizzle-kit, repositories in
`packages/db`. On web: wa-sqlite/WASM with OPFS. `attempts` and `srs_reviews` are
append-only. Derived state (theta, mastery, cards) is updated transactionally.

**Rejected alternatives.**

- _RxDB/WatermelonDB_: custom sync and a document model less suited to analytical queries.
- _IndexedDB only_: not shared with native, poor queries, fragile migrations.
- _Server-only DB_: violates offline-first and adds cost/latency.

**Consequences.** Phase 1 needs JSON backup/export. Sync (ADR-004) is added without changing
the data model, via an outbox and `updated_at`.

**Revisit trigger.** If Android performance degrades with an item bank > 10k, evaluate
`op-sqlite` (JSI) while keeping Drizzle.

---

## ADR-003 — No backend in phase 1; BYOK + Cloudflare Worker proxy

**Status:** superseded by ADR-016 (server-authoritative backend + Hono API). Kept for history.

**Context.** Single user, AI budget < 20 €/month, no desire to manage a server. API keys
must not live in the bundle or in plain text in the browser.

**Decision.**

- Phase 1: user keys stored in `expo-secure-store` on native.
- On web, and to unify logging/caching/rate limiting: `services/proxy` (Cloudflare Worker,
  free tier) holds keys as secrets, exposes typed endpoints, and logs costs.
- The client never calls providers directly when going through the proxy.

**Rejected alternatives.**

- _Key in the web client_: exposed to anyone with devtools.
- _Dedicated backend (VPS/Fly.io)_: unjustified cost and maintenance in phase 1.
- _Local key on every device_: no cost control, no shared cache.

**Consequences.** The proxy is the only component to protect; it is versioned and deployed
with `wrangler`. It must enforce daily limits, timeouts, a model allowlist, and PII-free logs.

**Revisit trigger.** When multiple users or subscriptions arrive, replace the proxy with
Supabase Edge Functions and real auth (ADR-004).

---

## ADR-004 — Self-hosted Supabase + PowerSync for the multi-user phase

**Status:** superseded by ADR-016 (self-hosted Supabase + PowerSync + Hono from M1).

**Context.** Eventually the app needs accounts and per-user AI quotas
without building a backend from scratch.

**Decision.** Postgres + Auth + Storage + Edge Functions on self-hosted Supabase; PowerSync
for bidirectional SQLite <-> Postgres sync with per-user sync rules. Embeddings in pgvector;
audio in Storage with signed URLs and short retention.

**Rejected alternatives.**

- _Firebase_: lock-in, unpredictable costs, no SQL/pgvector.
- _PocketBase_: great for a single-node MVP, pre-1.0, does not scale horizontally.
- _ElectricSQL_: read-path only, requires separate write APIs.
- _Custom backend_: too much maintenance for one developer.

**Consequences.** Superseded by ADR-016: sync is M1, PowerSync manages the local write queue,
and no custom `sync_outbox` is needed.

**Revisit trigger.** If multi-user never happens, Supabase is unnecessary: JSON export/import
and local backup are enough.

---

## ADR-005 — FSRS-7 via `ts-fsrs` v6 for spaced repetition

**Context.** We need efficient scheduling for vocabulary, phrases, and communicative
functions without inventing an algorithm.

**Decision.** `ts-fsrs` v6 with FSRS-7, `desired_retention` 0.90 (configurable). Separate
cards for recognition and production. Free production is not a card: it only creates cards
from confirmed errors, with deduplication.

**Rejected alternatives.** SM-2 (ease hell, no personalization), Leitner (too coarse),
proprietary algorithms (not verifiable).

**Consequences.** Hundreds of reviews are needed to optimize parameters; defaults are used
until then. Log every review with rating, elapsed, and scheduled days.

---

## ADR-006 — Elo-based learner model per micro-skill, not deep learning

**Context.** Scarce initial data, a single user, and the need for explainability and
deterministic tests.

**Decision.** Independent Elo trackers per micro-skill (`theta`, `se`, `n_obs`, `last_seen`)
with shrinkage toward the user mean. A knowledge graph of concepts and prerequisites for the
planner. Transactional updates from append-only `attempts`. No trained model to serve.

**Rejected alternatives.** DKT (requires lots of data and training), IRTree (complex),
simple score averages (ignore item difficulty).

**Consequences.** Quality depends on item difficulty calibration. The initial item bank is
calibrated with 30-50 pilot responses, then updated from real attempts.

---

## ADR-007 — Pre-generated item bank offline; real-time AI only where needed

**Status:** amended by ADR-018. The foundation bank remains, but content composition and
personalization are adaptive and may generate items on demand.

**Context.** Generating exercises every session is expensive, slow, and inconsistent.

**Decision.** Offline batches (`tools/seed`, `pnpm seed`) produce validated, versioned item
packages in `packages/content`. At runtime, AI is used only for conversation, free-production
correction, evaluation, and plan repair. Everything else is deterministic selection from the DB.

**Rejected alternatives.** Live generation per exercise (cost and variance), static content
with no adaptivity (no personalization).

**Consequences.** The app works offline for the core loop. Item bank quality is a product
requirement, not a detail.

---

## ADR-008 — Localized UI, explanations in simple target language

**Context.** The learner is Italian, wants an immediate interface but gradual immersion.

**Decision.** UI chrome in Italian (`ui_locale=it`). Didactic explanations (rules, feedback,
corrections) in the simple target language by default (`explanation_mode=target_simple`),
with a native-language toggle (`explanation_mode=native`) in settings and an automatic
fallback when the learner signals misunderstanding.

**Consequences.** Prompts carry `targetLang`, `nativeLang`, and `explanationMode`. Generated
text is checked for readability. UI strings live in locale catalogs keyed by `ui_locale`
(ADR-012); no literal copy in components.

---

## ADR-009 — Gamification without hearts/energy

**Context.** Literature and Duolingo's redesign show that punishing errors reduces completion,
especially for beginners. The goal is consistency, not monetizing mistakes.

**Decision.** No hearts or energy. The streak is about _production_ (having spoken/written),
not tapping. XP rewards reuse in new contexts. Quests and badges are informative.
No global leaderboard: at most a cohort or friends, opt-in, in phase 2.

**Consequences.** Other retention levers are needed (event-based notifications, quests,
visible progress). The design must make real progress visible, not just XP.

---

## ADR-010 — AssemblyAI primary STT, Web Speech fallback, browser-first TTS

**Context.** Low budget; AssemblyAI offers $50 in starter credits; reliable transcription is
needed for conversation and evaluation.

**Decision.**

- STT: AssemblyAI Universal-Streaming English ($0.15/hr) or Universal-3.5 Pro async
  ($0.21/hr) for files; fallback Web Speech API (free) and Groq Whisper for batches.
- TTS: browser `SpeechSynthesis` as default; OpenAI `tts-1` ($15/1M characters) for
  high-quality audio, with per-text-hash caching; AssemblyAI TTS as an option.
- User audio: transcribed and deleted within 24-48h; no persistent audio.

**Consequences.** Pronunciation assessment is qualitative (STT + LLM), not reliable at the
phoneme level. If phonetic scoring is needed, evaluate Azure Pronunciation Assessment in M5.

---

## ADR-011 — No protected content; original, verifiable item bank

**Decision.** No phrases or audio copied from Duolingo or others. Items are AI-generated and
verified by the rule-bank and human spot-checks. Sources (texts, audio) must have a
compatible license.

**Consequences.** The golden set and rule-bank become proprietary project assets.

---

## ADR-012 — Localization and language configuration (English first)

**Context.** The immediate concern is the language of the **UI**, not an "AI language"
setting: the tutor always speaks the target language. The UI may need another locale in the
future, and the target language may change too. Hardcoding UI copy or language names in
prompts/content would turn either change into a rewrite.

**Decision.**

- UI locale is data: `ui_locale` on the user account, default `it`.
- Target/native language are data: `target_lang` (`en`), `native_lang` (`it`),
  `explanation_mode` (`target_simple` | `native`), `proficiency_framework` (`CEFR`).
- All user-facing strings live in locale catalogs (`packages/ui/i18n/<locale>.json`), loaded
  by `ui_locale`; components never contain literal copy.
- The tutor speaks `target_lang`; explanations follow `explanation_mode`; UI chrome follows
  `ui_locale`. There is no separate "AI language" setting.
- Content is namespaced by `target_lang` (and `native_lang` where L1 transfer matters).
- `rule_id` is namespaced by target language: `en.gram.tense.present_perfect`.
- Speech adapters take a language code (STT) and a locale/voice (TTS).
- Formatting (dates, numbers, plurals) uses `ui_locale`, never hardcoded patterns.
- Layout is RTL-ready (logical properties) even if no RTL locale ships now.

**Phase 1 scope.** Ship only `target=en`, `native=it`, `ui=it`. The onboarding shows the fixed
English course; no language picker is exposed yet. The plumbing exists and is tested.

**Consequences.** Slight schema overhead; content packs and golden sets are keyed by language
pair; pseudo-localization and locale tests are required; adding a UI language is a translation
task, not a refactor.

**Revisit trigger.** When a second UI locale or a second target language is added.

---

## ADR-013 — Media recommendations with taste onboarding and feedback

**Context.** The app should recommend movies, series, and books that improve English, based on
level, gaps, tastes, and feedback. The learner must be able to act on recommendations without
the app hosting copyrighted content.

**Decision.**

- Maintain a metadata-only catalog (`media_titles`, `media_availability`) with legal providers,
  region availability, difficulty estimates, tags, age ratings, and content warnings.
- Onboard tastes (formats, genres, themes, difficulty tolerance, subtitles, weekly time,
  region) and store them in `user_taste_profile`.
- Rank deterministically in `packages/core` (level fit + taste + quality + diversity +
  freshness), with epsilon-greedy exploration. The LLM writes the reason and the guide, not
  the ranking.
- Learn from feedback (accepted, rejected, too easy/hard, finished, abandoned) and update taste
  weights and the difficulty target.
- Watching/reading counts as input XP, not as production streak. A 60-second spoken or 80-word
  written reflection after the session counts as production.
- No full transcripts, no subtitle dumps, no piracy links, no spoilers. Short user-entered
  quotes are allowed for study and SRS.

**Rejected alternatives.**

- _LLM-only ranking_: expensive, inconsistent, hard to test.
- _Scraped catalog with transcripts_: legal risk and storage cost.
- _Streaming-service integration_: scope and licensing complexity; deferred.
- _User-maintained list only_: poor cold start and no difficulty model.

**Consequences.** Catalog curation and availability checks become ongoing content operations.
New schemas and an eval set are required. Recommendation cost stays near zero because ranking
is local and explanations are cached.

**Revisit trigger.** When the catalog exceeds ~500 titles or when embeddings/vector search
become cheaper than tag matching.

---

## ADR-014 — Privacy, retention, and encryption

**Context.** The app handles voice, transcripts, learning history, and taste data. Voice and
free text are sensitive; the learner is in the EU. Data lives on the self-hosted server.

**Decision.**

- Explicit consent for terms, privacy, voice, AI processing, and analytics; stored in
  `consents` with versions and revocation.
- Retention: audio 24-48h, transcripts 90 days by default, prompt metadata 90 days, analytics
  12 months, backups 30 days. The user can delete immediately.
- Server encryption at rest (Supabase Postgres/Storage); EU region.
- No local user-data cache; the client stores only the auth token and device id locally.
  Web relies on device/browser security and is documented as a residual risk.
- Encrypted server backups; full JSON export with `format_version` and checksum; cascade
  deletion with client sign-out and refetch.
- RLS on every user table; `users.id = auth.uid()`.
- No PII or content in logs; hashes only. Provider DPAs and EU regions where available.
- DPIA before public launch; AI Act transparency review.

**Rejected alternatives.**

- _No local encryption_: simpler, but unacceptable for transcripts on a lost device.
- _Local-only data_: cannot restore the account after reinstall (ADR-016).
- _No analytics_: less insight; privacy-safe events are enough.

**Consequences.** Retention jobs, consent gates, RLS tests, key management, and a deletion
runbook are release blockers. Encryption adds a small performance cost.

**Revisit trigger.** When self-hosting, adding a new region, or adding a new data class.

---

## ADR-015 — AI safety: untrusted input, bounded output

**Context.** Learner text and audio can contain prompt injection, unsafe requests, or attempts
to extract answers. The model must never be trusted to enforce product rules.

**Decision.**

- Treat all learner content as untrusted data, never instructions; explicit delimiters and
  instruction hierarchy.
- No tools, no file/API access, no secrets in prompts.
- Schema-bound output for corrections, plans, exercises, and media guides; free text only for
  the conversation turn.
- Post-generation gates: `span` check, `rule_id` allowlist, confidence threshold, moderation.
- Red-team suite and prompt-injection regression tests in CI.
- Budget caps, per-feature quotas, JWT-gated Hono API, rate limits, circuit breaker.

**Rejected alternatives.**

- _Trust the model_: fails on adversarial input and hallucinated rules.
- _Full tool access_: unnecessary risk for phase 1.
- _No moderation_: unacceptable for a consumer app.

**Consequences.** Some valid outputs are rejected by strict gates; fallback paths must be
first-class. Safety logs are metadata-only.

**Revisit trigger.** When tools, browsing, or user-generated public content are added.

---

## ADR-016 — Server-backed accounts from day one: self-hosted Postgres + Hono

**Status:** the account model stands; the VPS deployment is replaced by ADR-026.

**Context.** The learner may use Android and Web. Local-only state would lose progress after
reinstall. The app is online-first (ADR-023). The owner prefers self-hosted, direct control
over SaaS.

**Decision.**

- **Postgres is the source of truth** for user state. There is no local SQLite mirror and no
  write queue (ADR-023).
- **Self-hosted Supabase** (open source, EU VPS): Postgres, Auth, Storage, RLS, pgvector.
  Run with Docker Compose behind Caddy.
- **Auth**: Supabase Auth, anonymous session first, then email magic link (SMTP provider) to
  keep the account and restore it after sign-in. `users.id = auth.uid()`; RLS on every user
  table.
- **Sync**: none; PowerSync and the offline queue were removed by ADR-023.
- **AI**: a small **Hono API** (Node 26) on the same VPS is the gateway for AI, export/delete,
  and admin jobs. It verifies the Supabase JWT, holds provider keys, enforces quotas, and logs
  cost server-side. No Edge Functions, no BYOK in the client.
- **Server state**: append-only events are not lost; SRS cards are recomputed from
  `srs_reviews` history; derived state is recomputed server-side; content is read-only.
- **Connectivity**: writes require network; there is no offline cache or conflict log.
- **Node**: 26.x LTS (latest LTS at November 2026); `ts-fsrs` v6 requires Node >= 24.
- **Export/delete** are server-side and available while online; the client signs out and
  refetches.
- **Deployment**: one VPS (Hetzner CX32 or equivalent: 4 vCPU/8 GB), Docker Compose, Caddy
  for TLS, `pgBackRest`/`pg_dump` backups to object storage, Uptime Kuma + Sentry.
**Rejected alternatives.**

- _Local-only_: no server-backed account, so data cannot be restored after reinstall.
- _Firebase_: no SQL/pgvector, lock-in.
- _Custom auth_: security surface too large; Supabase Auth + RLS is safer.

**Consequences.** Auth, RLS, VPS hardening, backups, SMTP, and upgrades become M1 work.
Infrastructure cost is roughly 10-15 €/month, separate from the AI budget. The app is
online-first; there is no offline cache or sync layer (ADR-023).

**Revisit trigger.** If VPS ops become a burden, migrate to managed Supabase + PowerSync with
the same schema and client code.

---

## ADR-017 — Adaptive A1-C1 with test-out and just-in-time remediation

**Context.** The learner can be anywhere from A1 to C1. A linear course wastes time on what is
already known; gaps from lower levels can surface later during speaking or exercises.

**Decision.**

- **Placement covers A1-C1** with an adaptive item pool and per-skill estimates with intervals.
- **Test-out / skip known.** A concept or skill is "known" when mastery ≥ 0.85 and `se` ≤ 0.25
  with ≥ 5 evidence points, or when a challenge item at the next band is passed. Known content
  is not taught again: it only gets maintenance reviews and production.
- **Level promotion.** When the `theta` interval is fully above the next cut-score for two
  consecutive sessions and mastery ≥ 0.85, the planner moves to the next level and marks the
  lower level as consolidated.
- **No full demotion.** Gaps at lower levels trigger a targeted remediation block (3-5 items +
  1 production task over 3 days) while the current level is kept. The UI says "ripasso mirato",
  not "sei tornato indietro".
- **"Too easy" is a challenge, not a free pass.** The learner gets a harder item; passing it
  promotes, failing it keeps the current level.
- **Goal fit.** The planner skips can-do units whose success criteria are already met and
  inserts "stretch" items from the next level near promotion.
- **Content scope.** Item bank, assessment bank, and media catalog cover A1-C1. Content is
  produced in phases, but the model and UI support the full range from the start.
- **Explainability.** Level changes and skips are recorded in `level_events`.

**Rejected alternatives.**

- _Fixed A2-B1 scope_: too narrow for the user and for "anyone".
- _Linear unlock_: redundant and demotivating.
- _Full demotion_: punitive and wasteful.
- _Let the learner self-declare the level_: unreliable; used only as a weak prior.

**Consequences.** The content bank grows (roughly 1,600-2,100 practice items across A1-C1, plus
assessment items). C1 content needs careful review. Skip/test-out/remediation paths need tests.

**Revisit trigger.** If C1 content quality is not ready, delay the C1 content wave, but keep the
engine, assessment, and UI A1-C1. Do not narrow the product scope.

---

## ADR-018 — Adaptive content composition, not a fixed course

**Context.** The learner must not receive a pre-set course. Content must adapt to progress,
gaps, interests, and context, while staying affordable, offline-capable, and high quality.

**Decision.**

- **Two content layers.** A curated/pre-generated foundation bank (offline, quality, cost) and
  an adaptive layer that selects, personalizes, or generates content on demand.
- **Composition is deterministic.** Every session is composed from due reviews, mastery
  constraints, can-do goals, recent errors, interests, available time, and cached personal
  items. Selection runs in `packages/core/src/content`.
- **Generation is the exception, not the default.** A `content.generate` request is made only
  when: no suitable foundation item exists, a recurring error needs remediation, a new can-do
  needs practice, the learner asks for "more like this", or a media/conversation scenario needs
  a tailored prompt.
- **Content spec.** Every request has a typed `ContentRequest` (purpose, level, concepts,
  context tags, interests, count, constraints). It is validated before generation.
- **Validation and provenance.** Generated items pass schema, rule-bank, uniqueness, level,
  safety, and copyright gates; they are stored with `prompt_id`/`prompt_version`,
  `generation_reason`, and `owner_user_id` (private by default).
- **Caching and dedupe.** Cache by spec hash; reuse before generating; private items expire
  after 30-90 days; good items can be promoted to the global bank after human review.
- **Offline.** Use foundation + cached personal items; queue generation requests and fulfill on
  reconnect. Never block a session on generation.
- **Cost and latency caps.** On-demand generation has per-session and per-day quotas; a
  deterministic fallback item is used when the cap or latency budget is hit.
- **Adaptive ratio.** Target 70-80% foundation/cached content and 20-30% generated/personalized
  content in a normal session; 0% generated when offline.
- **Review.** 100% automated validation, 10% human sample, promotion to global only after
  review.

**Rejected alternatives.**

- _Fully pre-set course_: does not adapt; rejected by the owner.
- _Generate every item live_: too expensive, slow, and inconsistent.
- _No human review_: quality and safety risk.
- _Personalization via free-text PII_: privacy risk; use typed interests/context only.

**Consequences.** New schema (`content_requests`, private item fields), a new prompt
(`content.generate`), a content planner, cost caps, and adaptive-content tests. The session
remains usable offline and within budget.

**Revisit trigger.** If generation becomes cheap and fast enough, raise the adaptive ratio; if
quality drops, lower it.

---

## ADR-019 — Token-efficient agents and autonomous verification

**Context.** Coding agents burn tokens on long outputs, redundant reads, and full logs. The
owner wants faster, cheaper development and a repeatable way for agents to test themselves.

**Decision.**

- Adopt Caveman's useful principles: answer-first brevity, payload verbatim (code/commands/
  paths/errors), compact log/test output, reusable scripts, cache-friendly prompts, context pack.
- Reject the gimmick and third-party paths: no `/megacave`, no broken grammar, no proxy,
  no telemetry, no auto model routing for development.
- Add project skills under `.opencode/skills/`: `token-efficient-dev`, `autonomous-verify`,
  `supabase-sync`, `adaptive-content`, `prompt-eval`, `media-recs`.
- Add `tools/verify/verify.mjs` with `fast|core|full|nightly` levels, compact pass/fail/skip
  output, failure excerpts, no network by default, and no fake passes.
- Add `docs/16-agent-context.md` as the short context map; full docs are opened only on demand.
- Cap tool output (`opencode.json` `tool_output`) and enable compaction.

**Rejected alternatives.**

- _Copy Caveman wholesale_: gimmick, telemetry, proxy, and routing are not needed.
- _No harness_: agents guess and paste full logs.
- _Compress specs/source_: precision loss; only logs/context are compressed.

**Consequences.** Less context and output per task; a single verification command; missing
scripts are reported as SKIP, not faked. The repo stays self-hosted and telemetry-free.

**Revisit trigger.** If the verify harness becomes slow or noisy, split levels further; if a
skill is unused, remove it.

---

## ADR-020 — DeepSeek-first affordable text routing

**Context.** The product is cost-sensitive: a solo-funded app with per-user AI budgets under
€20/month. The owner wants the cheapest credible text models, not premium defaults.

**Decision.**

- Primary text provider is DeepSeek via its OpenAI-compatible API, behind `packages/ai`.
- `fast` and `balanced` tiers use `deepseek-chat`; `reason` uses `deepseek-reasoner`.
- JSON mode is enabled for `deepseek-chat`; the reasoner keeps prose and is schema-repaired.
- Gemini and OpenAI remain optional fallbacks, not defaults. No provider key reaches the
  client; all calls stay JWT-gated in Hono.
- Pricing in `packages/ai/src/cost.ts` is conservative and used only for budget guards.
- The model table is configurable in `settings.model_prefs_json`; tiers stay abstract.

**Rejected alternatives.**

- _Gemini/OpenAI default_: quality is sufficient, but cost is 2-10x higher at our volume.
- _Local small model_: quality/JSON reliability and VPS memory do not fit M1.
- _Model-per-feature hardcoding_: breaks the gateway abstraction and cost controls.

**Consequences.** Lower per-turn cost and a single provider to start; quality must be watched
by eval, especially for corrections and planning. A provider outage falls back to the
deterministic path or an optional fallback model.

**Revisit trigger.** If eval quality drops below thresholds, promote a stronger model for
`reason` only; if DeepSeek pricing or availability changes, switch tiers in one table.

---

## ADR-021 — Self-hosted Docker baseline

**Status:** local development only; production follows ADR-026.

**Context.** The product needs Postgres, Auth, API, TLS, and observability without SaaS
lock-in or recurring platform fees during development.

**Decision.**

- Local development uses the Supabase CLI Docker stack (`pnpm supabase:start`) for Postgres,
  Auth, Studio, and Mailpit.
- `infra/docker-compose.yml` runs the Hono API (Node 26 image), Caddy (TLS/COOP/COEP and
  static web), and Uptime Kuma.
- Configuration is environment-driven (`.env.local` overrides `.env`); secrets stay out of
  git and out of the client bundle.
- Self-hosted only: no managed hosting fallback and no PowerSync.

**Rejected alternatives.**

- _Managed-only_: fast to start, but recurring cost and less control over EU data.
- _VPS-only from day one_: slows the learning loop and adds ops risk before product fit.
- _Custom sync service_: unnecessary; the app is online-first (ADR-023).

**Consequences.** A reproducible local stack and a deployable compose file; more Docker
memory use to operate. The API image currently runs `tsx`; a compiled production image is a
later optimization.

**Revisit trigger.** If the VPS cannot fit the stack on 8 GB, split PowerSync storage or move
to managed sync; if the API image size/latency matters, add a tsc build stage.

---

## ADR-022 — Tamagui as the universal UI layer

**Context.** The app needs one UI layer for Android, iOS, and web without maintaining three
implementations. The custom primitives work, but every new screen would rebuild layout,
input, press, and theme behavior by hand.

**Decision.**

- Adopt Tamagui 3 (`tamagui`, `@tamagui/config/v6`, `@tamagui/core`, `@tamagui/web`) as the
  component and styling layer for Expo and React Native Web.
- Run the Tamagui Metro/compiler plugin; keep `TamaguiProvider` at the root.
- The shared `Button`, `Card`, `Chip`, `Field`, and `Screen` wrappers now render Tamagui
  components, so screens get the same behavior and accessibility on web and native.
- Keep the existing design tokens and Italian/English catalogs: components receive strings
  from `packages/ui` and never contain literal copy.
- Use `style` for the few layout cases where the v3 "flat" style API needs explicit RN
  layout values; new components should prefer Tamagui props and theme tokens.

**Rejected alternatives.**

- _Gluestack + NativeWind_: solid, but adds a Tailwind pipeline on top of Metro and another
  style runtime.
- _React Native Paper_: quickest setup, but Material look and less control over the design
  system.
- _Keep custom primitives only_: more code per screen and duplicated web/native behavior.

**Consequences.** Faster screen work and consistent behavior across web/native; a larger
initial JS bundle and one more compiler step. Tamagui stays behind our wrappers so a future
swap is contained.

**Revisit trigger.** If the Tamagui bundle or compiler blocks web performance targets, move
styling to a lighter layer while keeping the shared component API.

---

## ADR-023 — Online-first: remove PowerSync and the offline write queue

**Context.** The product does not need offline operation. The offline-first design added a
PowerSync service, a second Postgres for bucket storage, replication publications, a SQLite
mirror, a write queue, sync rules/conflict policy, and client schema generation. That is a
large operational and cognitive cost for a capability the product will not use.

**Decision.**

- Postgres (Supabase) is the only source of truth. The client reads and writes through
  Supabase (RLS) for profile/consent/device data and through Hono for AI, export, and delete.
- Remove PowerSync, the SQLite mirror, the offline write queue, and `sync_state` /
  `sync_conflict_log`. Writes require connectivity; there is no offline mode.
- Server state is authoritative: reads refetch; writes require connectivity.
  `devices` and revoke remain for session/device management.
- Export and delete remain server-side and always work while online.
- Supabase local Docker, the Hono API, Caddy, and the optional monitoring profile remain.

**Rejected alternatives.**

- _Keep PowerSync for future offline_: paying the complexity now for an unconfirmed need.
- _Custom outbox + Supabase Realtime_: more code than PowerSync and still conflict-prone.
- _Managed PowerSync_: removes some ops, but keeps the extra service and sync model.

**Consequences.** Fewer services, packages, tables, and tests; no WASM/SQLite/COOP/COEP
requirements. The app needs network for reads/writes. If offline becomes a requirement, add
a new ADR and reintroduce sync deliberately.

**Revisit trigger.** A product requirement for offline study on planes/commutes, or a
measured cohort that cannot use the online loop.

---

## ADR-024 — Hono is the only data API; Supabase stays Auth + Postgres + Studio

**Context.** After removing PowerSync, the client still used two data paths: Supabase PostgREST
(`supabase.from(...)`) for profile/consents/devices and Hono for AI/export/delete. Two contracts,
two validation layers, and two places to change authorization.

**Decision.**

- Hono is the only API the client uses for user data: `/v1/profile`, `/v1/consents`,
  `/v1/devices`, `/v1/account/export`, `/v1/account`, `/v1/ai/call`.
- The client uses Supabase **only for Auth**: anonymous sign-in, email upgrade, session/JWT.
- Supabase remains the Postgres host, RLS enforcer, and Studio. PostgREST stays available for
  admin/debug, but application code does not call it.
- Hono validates every body with Zod, derives `user_id` from the verified JWT (never trusts the
  client), and executes DB writes with `SET LOCAL ROLE authenticated` + JWT claims so RLS stays
  in force as defense in depth.
- No Edge Functions: they would duplicate Hono's routing, validation, JWT and AI logic.

**Rejected alternatives.**

- _Keep direct PostgREST for CRUD_: faster to write, but two contracts and inconsistent validation.
- _Move everything to Supabase Edge Functions_: a second runtime, Deno-only tooling, duplicate AI code.
- _Remove Supabase and write auth in Hono_: more security-critical code (sessions, magic links,
  token rotation, device revoke) for little gain at this stage.

**Consequences.** One API contract and one place for validation/authorization; the client is
easier to reason about and can move to another auth provider later. Hono becomes the data
bottleneck, acceptable for the current scale. RLS still protects against direct access bugs.

**Revisit trigger.** If Hono latency or operation becomes a bottleneck, or if we add PowerSync/
offline later (new ADR), revisit the data path.

---

## ADR-025 - Web-first, Android-last; iOS and desktop out of scope

**Context.** The product only needs a web app and an Android app. Supporting iOS and desktop
adds build, store, notification, installer, and QA surface without serving the current learner
cohort. The roadmap previously carried iOS/TestFlight and a Tauri desktop wrapper.

**Decision.**

- Supported clients are **web** and **Android** only.
- Web ships first; Android is the final release target.
- iOS and desktop are removed from scope: no TestFlight, EAS iOS, Tauri, macOS, or Windows
  installer work is planned.
- Documentation, roadmap, backlog, UX, architecture, observability, and agent instructions are
  updated to match. The `devices.platform` enum keeps `ios`/`desktop` for forward compatibility,
  but those clients are unsupported.
- Adding iOS or desktop back requires a new ADR and a new milestone, not a silent scope change.

**Rejected alternatives.**

- _Keep iOS/desktop as optional later milestones_: keeps distracting build/store work in the
  critical path.
- _Web-only_: Android is still needed for microphone/notification behavior and on-the-go use.
- _Android-only_: web is the cheapest distribution and primary development surface.

**Consequences.** Smaller release surface and a clear critical path (web -> Android). The
existing Expo code remains universal at the framework level, but platform-specific support is
limited to web and Android. Store, test, and ops docs no longer mention iOS/desktop as targets.

**Revisit trigger.** An explicit product decision that iOS or desktop is required for a real
learner segment.

---

## ADR-026 - Serverless deploy: the Hono API runs as a Supabase Edge Function

**Context.** The learner wants no dedicated server to run. Supabase already hosts Auth, Postgres
and Storage. The Hono API was a long-running Node process (Docker + Caddy) that also relayed
microphone audio over a WebSocket and kept the AI budget in memory.

**Decision.**

- Production runs the same Hono app as the Supabase Edge Function `api`
  (`https://<ref>.supabase.co/functions/v1/api`). `services/api/src/bootstrap.ts` builds the
  app from environment variables for both runtimes; `edge.ts` mounts it under `/api` and
  `pnpm edge:build` bundles it for Deno. The Node server and Docker stay for local dev.
- Live speech streams from the client straight to AssemblyAI with a 60-second temporary token
  from `POST /v1/conversations/:id/stream-token`; the final transcript is sent as a normal text
  turn. The API no longer relays audio and keeps no socket open.
- The AI budget and cost log live in Postgres (`ai_usage_daily`, `ai_calls`), per user and
  global, so every isolate shares them.
- Retention runs hourly in the database (`public.run_retention()` via pg_cron).
- The function sets `verify_jwt = false`: the API verifies Supabase JWTs itself (JWKS).

**Consequences.** Edge limits apply: 150 s wall clock on Free (400 s on Pro), 2 s CPU per
request, 256 MB memory. Free projects pause after 7 days without activity; Pro avoids it.
Batch voice transcription still polls AssemblyAI inside the request and is the fallback only.

## Technical choices summary

| Layer                 | Technology                                                                       | Reason                                           |
| --------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------ |
| UI                    | Expo + RNW + Tamagui + own tokens                                                | one codebase, push, audio, real web              |
| Client state          | React context + Supabase repositories                                            | server-backed, no local write queue              |
| DB                    | Postgres (Supabase) source of truth                                              | online-first; no SQLite mirror                   |
| Backend               | Supabase Cloud (Auth/Postgres/RLS) + Hono API as an Edge Function                | no server to run (ADR-026)                       |
| Domain                | Pure TypeScript + Vitest                                                         | deterministic, no network                        |
| AI                    | Own gateway + Zod in Hono API, JWT-gated; DeepSeek primary                       | cheapest credible text tier, provider-agnostic   |
| STT                   | AssemblyAI -> Web Speech                                                         | credits + low cost + free fallback               |
| TTS                   | ElevenLabs neural voice, cached in Postgres -> device SpeechSynthesis            | native accent; paid once per sentence (ADR-027)  |
| Infra                 | Docker Compose for local development only                                        | same API code in both places                     |
| SRS                   | ts-fsrs v6 (FSRS-7)                                                              | standard, maintained; Node 26 LTS                |
| Sync                  | None; online-first                                                               | PowerSync/offline queue removed by ADR-023       |
| Adaptive scope        | CEFR A1-C1 with test-out and remediation                                         | no redundant content                             |
| Content               | Foundation bank + deterministic selection + on-demand generation/personalization | adaptive, affordable                             |
| Languages             | `ui_locale` + `target_lang`/`native_lang` as data; en/it in phase 1              | new locale is a translation task, not a refactor |
| Media recommendations | Metadata-only catalog + deterministic ranking + LLM reason/guide                 | legal, testable, cheap                           |
| Safety                | Untrusted input, schema-bound output, moderation, no tools                       | resists prompt injection                         |
| Privacy               | Consent gates, retention, server + local encryption, PII-free logs               | EU-ready baseline                                |
| Agent workflow        | Caveman principles + verify harness + project skills                             | fewer tokens, autonomous tests                   |

## Research sources

- Duolingo: streak, energy, path, friend streak, leaderboard, notifications.
  `blog.duolingo.com`, `research.duolingo.com`, Q1 FY2024 shareholder letter.
- Duolingo growth: Lenny's Newsletter, "How Duolingo reignited user growth".
- Pedagogy: CEFR Companion Volume 2020; Settles & Meeder 2016 (Half-Life Regression).
- FSRS: `github.com/open-spaced-repetition/ts-fsrs`, Anki docs.
- Stack: Expo docs (SDK 58), Supabase, Drizzle.
- AI pricing: OpenAI, Google, DeepSeek, Groq, AssemblyAI price lists (November 2026).
- LLM-as-judge: arXiv 2306.05685; Whisper: arXiv 2212.04356.

---

## ADR-027 - Native neural TTS (ElevenLabs) with a persistent sentence cache

**Context.** Device voices (`expo-speech` / browser `SpeechSynthesis`) sound robotic and vary
by device; on Windows and many Android phones listening exercises did not sound like a native
speaker, which undermines listening practice.

**Decision.**

- `POST /v1/tts` synthesizes with ElevenLabs (`eleven_multilingual_v2`, one premade native voice
  per target language, overridable with `ELEVENLABS_VOICE_<LANG>`). The key lives only in API
  secrets.
- Audio is content, not learner data: stored once per `sha256(lang, provider:model:voice, text)`
  in `tts_audio` (Postgres, RLS on, no client grants) and shared by every learner.
- Bank listening sentences are pre-generated offline (`pnpm tts:warm --apply`, resumable,
  `--max-credits` cap), with the half-price Flash model except for sentences with digits. Dynamic
  text (suggested answers, reports, saved phrases, tutor turns) is read
  by the device voice of the target language, with no API call.
- Live synthesis goes through the AI budget guard and is logged in `ai_calls` (`tts.synthesize`).
- Each source falls back to the other: recordings to the device voice (offline, signed out, budget,
  provider error, >6 s wait), dynamic text to the API when the device has no voice for the language.
  Text is never read with the voice of another language.

**Consequences.** Supersedes the browser-first TTS line of ADR-010. A one-off cost of ~52k
characters for the current bank; changing model or voice invalidates the cache by design.

---

## ADR-028 - One text model, thinking only where it pays, prefix-cached prompts

**Context.** DeepSeek's price list (checked 2026-12-21) no longer lists `deepseek-chat` or
`deepseek-reasoner`: the affordable model is `deepseek-flash`. It thinks by default, bills that as
output, doubles its price at peak hours and charges cached prompt prefixes at 2% of the input rate.

**Decision.** All text tiers use `deepseek-flash` in JSON mode; only `reason` enables thinking.
Prompts put shared data first and conversation history is append-only. Every prompt has an output
cap. Cost logs use cached tokens and the time of the call; budget checks assume the peak rate.

**Consequences.** Supersedes the model names of ADR-020.

**Update 2026-12-22 (live eval).** Ratings no longer think: with the evidence asked for before the
level, `assessment.evaluate` without thinking matched thinking on 22 synthetic answers (40/63 over three runs against
14/21 exact, all within one level) at about a quarter of the cost and in 2 s instead of 7-25 s. Only the
offline `item.review` still used `reason`; ADR-033 removes it.

---

## ADR-029 - Word meanings and task translations ship with the app

**Context.** Learners get stuck on a word or a whole sentence during an exercise. Free dictionary
APIs are unreliable, and their definitions are written for native speakers. A live AI call for
every tap would be slow and paid.

**Decision.**

- `packages/content/glossary/<target>-<native>.json` holds our own learner's dictionary:
  translation, simple definition and example for each sense, plus irregular forms. Regular endings
  are resolved in `packages/core/src/glossary.ts`.
- `packages/content/translations/<target>-<native>.json` holds one translation per bank item. Both
  files are bundled with the app and loaded on first use: no network, no cost.
- Any word in an exercise, its feedback, a tutor turn or a report opens a small card on tap, with no
  visual marking. In answer options and word tiles a tap keeps answering and a long press opens it.
- A1-A2 texts show the translation first; from B1 the simple definition comes first.
- Vocabulary gaps withhold the meaning of the options, and usage items that of the word tested,
  until the answer is in. The level check and exams offer neither meanings nor translations.
- The translation is the last step of the hint ladder, so it counts as a hint. Looking up a word
  does not.

**Consequences.** New bank items need a translation and new words an entry:
`packages/content/test/glossary.test.ts` fails otherwise. Items generated for one learner have no
translation, and words missing from the dictionary can only be listened to. A second native language
needs its own pair of files and a line in `apps/app/src/features/glossary/data.ts`.

---

## ADR-030 - Essential words are practised every day

**Context.** The item bank trains grammar and skills well, but words were only met by chance. A
learner needs roughly the 3,000 most used words to follow everyday English.

**Decision.**

- `packages/content/words/<target>.json` holds the path: 3,000 verbs, nouns, adjectives and adverbs
  of our dictionary, most used first, plus the other dictionary words, practised only when saved.
  Grammar words, slang and sensitive words are left out of the path.
- The order comes from the OpenSubtitles 2018 frequency list by Hermit Dave
  (github.com/hermitdave/FrequencyWords, content under CC BY-SA 4.0). Only the order is used: every
  translation, definition and example is ours.
- `GET /v1/words` returns today's words: those due (at most 30), then 3-12 new ones depending on the
  daily minutes. Words the learner saved come first; the path starts further on for higher levels
  and returns to the easier words at the end. `POST /v1/words/reviews` grades the first answer of
  each word and schedules it with FSRS (`srs_cards.source_type = 'word'`, one card per word).
- A new word answered well comes back the next day; "I know it" sends it about two months ahead.
- The app builds the exercises from the dictionary, with no AI and no cost
  (`packages/core/src/words.ts`): meaning, gap, listening and typed recall, harder as the word
  settles. Wrong words come back in the same practice until they are right. Only the first answer
  of the day is graded, so they return the next day.
- Lessons and word practice keep separate reviews: `listDueSrsCards` leaves word cards out.

**Consequences.** Words count for points and for the streak. The server must have migration 0029
before the app shows any word. A new target language needs its own list and dictionary.

## ADR-031 - Practice on one's own errors and phrases, and lighter requests

**Context.** Mistakes and saved phrases were shown but could not be practised on purpose. Every
request read the learner's whole history, and every answer read the whole item bank.

**Decision.**

- `POST /v1/sessions/errors` starts a `micro` session on the topics missed most in the last 28 days
  (`buildErrorPractice`): up to 5 topics, 3 questions each, 10 in all. One left halfway is resumed.
- `GET /v1/phrases/practice` returns up to 10 saved phrases with a word missing, those due first;
  `POST /v1/phrases/:id/reviews` grades the first answer of the day with FSRS
  (`srs_cards.source_type = 'saved_phrase'`). Single dictionary words stay in the word practice.
- `GET /v1/insights` adds `review`: the week before and a goal one active day above the current one,
  between 3 and 6.
- `AccountStore.getLearner` reads profile, consents and settings; `getSnapshot` is for export and
  import only. `listItemSummaries` chooses items without their text, `getItems` loads those served.
- Requests are limited per learner (240 a minute, in the memory of each API instance) and bodies to
  10 MB. Product events are stored only with the analytics consent.
- `@loqua/core/srs` is a separate entry, and the app uses `@tamagui/core` with its own buttons and
  fields: the first load on the web went from 835 to 621 KB compressed.

**Consequences.** Lessons no longer include saved phrases. The request limit stops one client, not
a distributed attack; spending stays capped in Postgres.

## ADR-032 - Mistakes, conversations and level feed one learner profile

**Context.** Mistakes made while talking stayed in the report: they did not change the profile, were
counted again at every reading, and had no exercises when the rule was missing from the bank. The
level moved only with a new placement.

**Decision.**

- A mistake belongs to a **topic** (`errorTopic`): a rule and the concepts that practise it
  (`packages/content/src/rule-concepts.ts`). Every rule for written text has at least 8 exercises.
- A topic is `open`, then `practising`, then `overcome` after right answers on two different days
  since the last mistake. It is derived from `error_events` and `attempts`, never stored.
- The report of a completed conversation is saved once in `conversation_outcomes` and read back
  afterwards. One conversation is one observation of speaking (or writing, when most turns were
  typed), needs two checked turns, and right uses in free speech count half.
- `correction.evaluate` quality is measured on 32 wrong and 40 right sentences: precision at least
  97%, recall at least 80%, false alarms at most 3%.
- The level rises by one band when the answers prove it both before and after a lesson
  (`levelReached`). It never goes down. Old measures grow uncertain and are checked in the lesson.
- Listening exercises of a lesson are played in the accent and at the speed that fit the learner
  (`playbackFor`); the learner can change them for that question. The placement and the mock exam
  keep one voice at normal speed, so that results stay comparable.
- `GET /v1/sessions/history` and `GET /v1/sessions/:id/review` show past sessions. Written and spoken
  answers are not kept, so the review says so.

**Consequences.** The report quotes the learner, so its text follows the transcripts: 90 days. New
accents are synthesized on first use and cost credits; only the default voice is pre-generated.

## ADR-033 - Theory from the learner's gaps, readable exercises, content written by the agent

**Context.** The app said what was wrong but never explained the rule. The request, the sentence and
the question of an exercise were one block of English text. Some sentences had several right answers
or made no sense, and an automatic review with DeepSeek did not find them reliably.

**Decision.**

- `packages/content/theory/<pair>.json` holds short lessons in the learner's language. Each covers
  some concepts and rules; tests require one for every rule and for every concept that is not pure
  vocabulary. They ship with the app: no AI, no cost, readable offline. 25 grammar topics that had
  no exercises (plurals, question tags, reflexives, two objects...) got 8 each and their lesson;
  they are not rules yet, so the tutor does not cite them in a conversation.
- The Theory page puts first the lessons behind the learner's open difficulties. A lesson is also
  linked from Today, the feedback after an answer, the summary, the difficulties and the corrections
  of a conversation. Never before an answer, in the placement or in the mock exam.
- `POST /v1/sessions/errors` accepts `topics`: up to 8 exercises on a lesson (`topic_practice`).
  A practice left halfway no longer takes the place of today's lesson, nor the reverse.
- `describeExercise` takes an exercise apart: what to do, the text, the sentence, the question, the
  word to use. Every card shows them in the same places, the instruction in the learner's language.
- DeepSeek works only inside the app. The coding agent writes and reviews shared content;
  `item.review` and its scripts are gone, and `packages/content/audit` is only a record.
- A revision can also replace the script of a listening exercise (`audioText`).

**Consequences.** Corrected exercises reach learners only after `pnpm seed:content`, and practice on a
topic needs the new API: an older one ignores `topics`. A changed script is synthesized again.
