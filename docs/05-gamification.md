# Gamification and retention

Goal: make daily practice desirable without punishing mistakes and without turning learning
into work. Mechanics are means to sustain the loop, not the product.

## 1. Principles

1. **Reward production, not tapping.** Speaking and writing count.
2. **Errors cost nothing.** No hearts, energy, or lives.
3. **Ethical loss aversion.** Protect the habit (grace day, repair), do not manipulate.
4. **Rewards tied to real progress.** Badges for verifiable milestones.
5. **No toxic competition.** No global leaderboards.
6. **One choice per day.** Today's plan is already decided.

## 2. Mechanics

What the app does today. Ideas not built yet are in section 12.

| Mechanic | Rule | Purpose |
|---|---|---|
| Streak | A day counts with one exercise answered, one word or saved phrase recalled, or one conversation turn | Habit |
| Grace day | 1 missed day every 7 is forgiven, automatically | Reduce churn |
| Repair | A 5-minute conversation the day after a missed one restores it, once every 30 days | Active recovery |
| XP | Correct answers, completed quests, finished titles and reflections | Visible progress |
| Per-skill levels | 10 levels per domain, based on mastery | Competence, not grinding |
| Daily quests | 3 small objectives, renewed daily | Direction |
| Weekly mission | 5 active days from Monday to Sunday | Consistency |
| Badges | 5 verifiable milestones | Recognition |
| Activity calendar | The last 28 days | Awareness |

### What is NOT there

- Hearts, energy, lives.
- Global leaderboard.
- Buying the streak with money.
- XP for mindless repeated answers.
- Guilt-inducing notifications.

## 3. Streak

### 3.1 Definition of a valid day

A day is valid with at least one exercise answered (right or wrong), one word or saved phrase
recalled, or one conversation the learner took part in. The first plan asked for 3 minutes spoken
or 80 words written: a higher bar that made short days feel useless. Production is rewarded by the
talking quest instead.

The streak is account-level, not device-level, and uses the time zone of the learner profile.

### 3.2 Modes

- **Daily** and **flexible**: every day counts, with the grace day.
- **Weekend off**: Saturdays and Sundays without study are ignored.

The profile stores the mode; onboarding sets `flexible` and there is no screen to change it yet.
Today flexible behaves like daily.

### 3.3 Grace and repair

- Grace: a missed day is forgiven when the previous missed day is at least 7 days older. It is not
  counted, but it does not end the streak. Two missed days in a row end it.
- The best streak follows the same rule, so it never goes down.
- Repair: when yesterday was missed and the day before was not, a conversation of at least 5
  minutes makes yesterday count. At most once every 30 days.
- The app presents repair as an opportunity, not a debt.

## 4. XP

### 4.1 Values

| Action | XP |
|---|---|
| Correct exercise | 10 to about 20, by difficulty |
| Correct exercise with a hint | 60% of the above |
| Word or saved phrase recalled | 5 |
| Media finished | 40 |
| Media reflection | 25 |
| Quest: study today | 10 |
| Quest: 8 correct answers | 20 |
| Quest: have a conversation | 20 |
| Weekly mission | 60 |

### 4.2 Rules

- An exercise gives XP only the first time it is answered correctly; a word or phrase once a day.
- A wrong answer gives nothing and takes nothing.
- Speed is never rewarded.
- Quest and mission XP is granted when progress is read (`GET /v1/gamification`), for today and
  for yesterday, so closing the app right after the last answer does not lose it. The unique key
  on `xp_events` prevents a second grant.
- There is no daily cap: XP cannot be repeated on the same item, so there is nothing to grind.

### 4.3 Per-skill levels

`level = floor(mastery * 10)`, from 1 to 10. The level is per skill: it avoids the illusion "I am
level 12" while speaking is stuck. A separate overall level comes from total XP.

## 5. Quests

| Quest | Completed when |
|---|---|
| Study today | The day is valid for the streak |
| Correct answers | 8 correct exercises |
| Have a conversation | One conversation turn today |

Weekly mission: 5 active days between Monday and Sunday.
Quests do not expire punitively: if not completed, they simply renew.

## 6. Badges

First day of study, 3 days in a row, 7 days in a row, 500 XP, first conversation. They are derived
from the activity history, with no table of their own.

## 7. Notifications

### 7.1 Types and triggers

| Type | Trigger | Window | Example copy (Italian UI) |
|---|---|---|---|
| Plan ready | morning, if the plan has not started | 07:30-09:00 | "Il piano di oggi è pronto: 18 minuti, con 2 frasi che ti erano sfuggite." |
| Due review | ≥ 10 cards due | 12:00-14:00 | "Hai 12 ripassi in scadenza. 5 minuti e sei a posto." |
| Streak at risk | evening, no production | 19:30-21:00 | "Ti mancano 3 minuti di conversazione per tenere il ritmo di oggi." |
| Weekly mission | Sunday, mission incomplete | 10:00-12:00 | "La missione 'standup' scade stasera. Ti va di provarla?" |
| Media pick | weekly, taste profile exists | 10:00-12:00 | "Questa settimana: un film da 90 minuti al tuo livello. Ti va?" |
| Re-engagement | 3 days inactive | 18:00-20:00, once | "Nessun problema per la pausa. Quando vuoi, ripartiamo da 5 minuti." |

### 7.2 Rules

Copy is rendered through the locale catalog keyed by `ui_locale`; the Italian strings above are
phase-1 examples.

- Maximum 2 notifications per day, never the same one twice.
- Quiet hours 22:00-07:00. The API accepts other hours; Settings only shows them.
- Local timezone from the learner profile; scheduling respects DST. A timezone change re-plans
  future notifications.
- Ask for notification permission once, with context; if denied, show in-app banners and never
  re-prompt automatically.
- Deep links: plan -> Today, due review -> Practice, streak -> Talk, media -> media detail.
- Web: use in-app banners and, if the browser supports it, best-effort Web Push from the
  Home Screen. Native notifications ship with the Android release; do not promise background
  push on web.
- Every notification must lead to a concrete action in ≤ 2 taps.
- A/B test copy and timing only, never volume.

### 7.3 Copy tone

- Short, concrete sentences, no artificial urgency.
- Never "you lost", "don't disappoint", "last chance".
- Always an exit ("whenever you want").
- Real numbers, not invented ones.

## 8. Visible progress

- **Skill radar**: 7 skills, updated from real data.
- **CEFR trend**: line with a confidence band, not a bare number.
- **Error heatmap**: most frequent rules with examples and trend.
- **Calendar**: active days in the last 28.
- **Week summary**: this week against the one before, with a goal.

Rule: every progress screen must answer "what do I do now?".

## 9. Ethical guardrails

- No mechanic that monetizes errors or fear of loss.
- No public ranking.
- Notifications can be disabled in one tap.
- Progress data is exportable.
- Time spent is not a success metric; production is.

## 10. Metrics

| Metric | Phase 1 target |
|---|---|
| Valid days/week | ≥ 5 (flexible mode) |
| Production/week | ≥ 30 min |
| Quests completed | ≥ 50% |
| Notification → action | ≥ 15% |
| Notification opt-out | ≤ 10% |
| Return after a break (7 days) | ≥ 30% |

## 11. Implementation

Pure functions in `packages/core/src/gamification.ts` and `packages/core/src/notifications.ts`:

```ts
export function computeStreak(input: StreakInput): StreakState;
export function xpForAttempt(input: XpAttemptInput): number;
export function buildGamificationSnapshot(input: GamificationInput): GamificationSnapshot;
export function questRewards(snapshot: GamificationSnapshot, today: string): readonly QuestReward[];
export function planNotifications(input: NotificationPlanningInput): NotificationPlan;
```

No timers or `setTimeout`: logic depends on injected `now` and events. `planNotifications`
handles windows, quiet hours, max 2/day, sent dedupe, timezone/DST and permission state.
The app delivers native notifications where the platform exposes the Notification API and
falls back to in-app banners when permission is denied or unsupported. The server persists
planned rows in `scheduled_notifications` and the client reports sends through
`POST /v1/notifications/sent`.

## 12. Ideas and experiments

Not built: quests chosen from due reviews and recurring errors, an immersion quest, surprise
rewards, XP for reusing old vocabulary, more badges (30 and 100 days, 10 concepts consolidated,
comeback), localized names for skill levels, choosing the streak mode.

Experiments:

- Flexible vs daily streak: impact on valid days and churn.
- Evening vs morning notification: action rate.
- Production vs review quests: impact on spoken minutes.
- "Comeback" badge vs no badge: return after a break.

One experiment at a time, minimum 2 weeks, with a declared primary metric.
