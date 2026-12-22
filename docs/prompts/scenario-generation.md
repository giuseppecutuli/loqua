# scenario.generate

- **Version:** 2 (`setting` and `goal` address the learner as "you")
- **Level scope:** A1-C1
- **Tier:** fast
- **Temperature:** 0.8 (variety; every draft is validated and deduplicated by code)
- **Max output:** ~1900 tokens per call (count <= 6, usually 5)
- **Cacheable:** gateway cache by input hash (offline batch)
- **Input schema:** `scenarioGenerateInputSchema` (`packages/ai/src/prompts/scenario.generate.ts`)
- **Output schema:** `scenarioGenerateOutputSchema`
- **Golden set:** `packages/ai/fixtures/scenario.generate.recorded.json` (recorded live, B1 repairs)
- **Expected cost:** ~$0.0012 per call of 5 scenarios with `deepseek-chat`

## Goal

Grow the conversation scenario bank offline (target 3,000 for English: A1 500, A2 650, B1 750,
B2 600, C1 500). Never called at runtime: `pnpm scenario:batch` plans calls over a fixed topic
taxonomy (`packages/content/src/scenario-topics.ts`, 12 learner-facing topics, 64 domains with a
CEFR range), calls the prompt through the gateway, validates and deduplicates the drafts, and
stores them as pending. A human spot-checks a 10% sample before approval writes
`packages/content/src/scenarios-generated.ts`.

## Input

```ts
type ScenarioGenerateInput = {
  targetLang;
  nativeLang;
  proficiencyFramework;
  domain: { id; label; hints: string[] }; // one generation area of a topic
  level: CefrLevel;
  count: number; // 1-6
  registers: Register[]; // mix chosen per level by the planner
  angles: string[]; // one situation angle per scenario (variety)
  avoidTitles: string[]; // last 60 titles of the same domain
};
```

## Output

```ts
type ScenarioBatch = {
  scenarios: {
    title; setting; goal; learnerRole; tutorRole; register;
    targetPhrases: string[];  // 3-6
    openingLine;              // tutor's first line, in role
    maxTurns: 8-12;
    safetyNotes: string[];    // 1-3
  }[];
  batchSelfCheck: { allDistinct; levelConsistent; notes };
};
```

## Deterministic checks (code, `packages/content/src/scenario-generation.ts`)

- Register must be one of those requested; 3-6 distinct target phrases; 8-12 turns; safety notes.
- Target phrase length capped per level (A1 9 words … C1 26).
- Banned topics (politics, religion, weapons, gambling, credentials, …) rejected.
- Near-duplicates rejected: same normalized title, similar title words (Jaccard >= 0.6), or
  similar setting+goal (Jaccard >= 0.6) against the same level or domain.
- Ids are namespaced: `en.scenario.<domain>.<level>.<title-slug>`.

## Workflow

```bash
pnpm scenario:batch plan                      # dry run: calls, scenarios per level, cost
pnpm scenario:batch generate --max-usd=2      # resumable; saves progress every 10 calls
pnpm scenario:batch sample                    # .verify/scenario-review-sample.md (10%)
pnpm scenario:batch approve --batch=<id> --all
```
