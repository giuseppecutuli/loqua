# production.evaluate

- **Version:** 3 (v3: `corrected` on each correction; v2: `rule_bank` comes first in the user prompt, for the provider cache)
- **Tier:** fast
- **Temperature:** 0.1
- **Cacheable:** yes (deterministic input)
- **Input schema:** `ProductionEvaluateInput` (`packages/ai/src/prompts/production.evaluate.ts`)
- **Output schema:** `ProductionEvaluateOutput`
- **Golden set:** `packages/ai/fixtures/production.evaluate.recorded.json`

## Goal

Rate one short written or spoken practice answer inside a daily session (`answerMode` `write` or
`speak`). It is cheaper than `assessment.evaluate`: no CEFR dimensions, just whether the task was
done, rule-cited errors, a short natural version and one line of feedback.

## Input

`targetLang`, `nativeLang`, `explanationMode`, `proficiencyFramework`, `cefrLevel` (the item
level), `mode` (`writing` | `speaking`), `taskPrompt`, `learnerText` (typed text or the speech
transcript) and `rules` (the target-language rule bank as `{id, title}[]`).

## Output

```json
{
  "taskAchieved": true,
  "comment": "one encouraging sentence with the main tip",
  "natural": "short natural answer or null",
  "corrections": [{ "span": "", "errorType": "", "ruleId": "", "severity": "low|medium|high", "confidence": 0.7, "explanation": "", "corrected": "" }]
}
```

## Server rules (the model does not decide these)

- Corrections are kept only when `span` is an exact substring of the answer and `ruleId` is in
  the rule bank; at most 5.
- `natural` goes through the same filter as conversation rephrasings (differs from the answer,
  not much longer, safe).
- Correct/wrong comes from `scoreProduction` in `packages/core/src/production.ts`: an off-task
  answer never passes; severity penalties (low 0.05, medium 0.15, high 0.3); pass at 0.7.
- Answers outside the level word range (`PRODUCTION_WORD_RANGE`) are rejected before any AI call.
- No `ai_processing` consent, no gateway, budget exhausted or provider error: the answer is
  recorded unscored (no learner-model, SRS or XP change) and the sample answer is shown.
- Speaking needs `voice` consent for audio; the browser speech fallback sends text.

## Eval

`pnpm eval:recorded` validates the golden output. `pnpm eval` also runs it live on answers of 60-90 words.
