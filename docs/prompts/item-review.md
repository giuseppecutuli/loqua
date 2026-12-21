# item.review

- **Version:** 1
- **Tier:** reason
- **Temperature:** 0.0
- **Cacheable:** yes
- **Input schema:** `itemReviewInputSchema`
- **Output schema:** `itemReviewOutputSchema`

## Goal

Second pair of eyes on the authored bank. An offline batch, never called for a learner: it reads
an exercise as a teacher would and reports a second right answer, a wrong key, unnatural English,
a wrong level, an answer that gives itself away, or an explanation that does not explain.

## Input

Up to 12 items with their level, concept, mode, prompt, audio text, key, wrong options and
explanation. No learner data.

## Output

One verdict per item (`ok`, `fix`, `retire`), the issues found, a corrected version of the parts
that need it, a `hint` that nudges without giving the answer, and the `typedAnswers` that would be
right if the learner typed the gap.

## Rules and guardrails

- Verdicts are proposals. `pnpm content:audit run` only writes
  `packages/content/audit/item-review.json`; a person reads the fixes before
  `services/api/scripts/build-item-revisions.ts` turns them into
  `packages/content/src/bank/revisions.json`.
- The model does not see the word bank of word-order items, so its rewritten prompts for them are
  dropped.
- A clue that contains the answer is dropped.

## Evaluation

Calibrated by seeding 11 known defects into good items: 8-9 were found. The misses are why the
fixes are read by a person and why the remaining items were reviewed by hand.
