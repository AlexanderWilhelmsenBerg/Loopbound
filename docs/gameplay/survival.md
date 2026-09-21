# Loopbound Survival — Health, Hydration, Satiety, Risk, and Productive Death

**Status:** Slice 8 Health is implemented on Forgejo PR #9 but remains unmerged. Hydration, Satiety, exertion drain and later Survival systems remain planned Slice-9+ work.  
**Owner:** Agent 20 — Gameplay Mechanics & Balance.  
**Related:** `plan.md`, `docs/gameplay/skill.md`, `docs/gameplay/magic.md`, and the current Act 1–3 story briefs.

Survival exists to create route decisions, preparation pressure, and meaningful danger. It must reinforce Loopbound's central fantasy:

> **Every meaningful attempt can teach. The body resets; what was genuinely learned does not.**

Survival is not a punishment layer placed on top of the loop. A failed fight, failed hunt, magical accident, or other dangerous attempt can reset the body while still producing persistent understanding, Skill practice, exact Mastery, or discovered Knowledge.

## 1. Three loop-local survival resources

The broader Survival design uses three loop-local values, each conceptually normalized to `0–100`. **Slice 8 implements Health only**:

- **Health** — immediate bodily condition and danger;
- **Hydration** — the faster expedition clock;
- **Satiety** — the slower expedition clock.

All three are **loop-local physical state**. They reset with the world. Ordinary progression should not permanently raise their maxima, grant generic permanent metabolism reductions, or otherwise turn the protagonist's resetting body into a traditional permanent-stat treadmill.

Knowledge of springs, wells, caches, food sources, monster behavior, treatment Methods, safe routes, teachers, and related Skills persists. Persistent survival progression is primarily **better preparation and execution**, not a larger permanent body.

This distinction is fundamental:

> The body resets. What the protagonist learned about keeping that body alive does not.

## 2. Health is danger, not another passive timer

Health starts at full at loop reset and is primarily lost through dangerous events:

- combat;
- monster and animal attacks;
- failed hunts;
- traps and environmental hazards;
- dangerous magical practice;
- failed magical experiments;
- dehydration and starvation at critical states;
- poisonous or otherwise harmful resources;
- later authored injuries or hazards.

Normal lived time should **not** continuously drain Health.

### Slice-8 implemented Health contract

On the unmerged Slice-8 implementation PR:

- maximum and fresh-loop Health are **100**;
- Health is loop-local and same-loop save/load preserves injury;
- a newly created loop restores **100** and resets Health disclosure;
- **Healthy** = 100, **Injured** = 25 < Health < 100, **Critical** = 0 < Health <= 25, and **Dead** = Health <= 0;
- severity carries no hidden Slice-8 debuff;
- Health remains hidden until a legitimately rendered `known` danger needs pre-commit disclosure or an `onFirstLoss` danger actually removes Health;
- once disclosed, Health stays visible for that loop even after recovery to full;
- the disclosure latch is loop-local presentation state, not permanent Knowledge.

Danger is authored on individual Methods. The west sentry's Swordplay and Evocation Methods use **95 Health/hour**; Slip past him has no danger profile. Player-facing UI communicates risk without revealing the internal rate or expected-damage arithmetic.

### No free passive regeneration

Do not give the protagonist meaningful always-on Health regeneration. Wounds should matter after the danger that caused them, and recovery should create a time/resource decision.

Forgejo PR #9 implements one deliberate Hollow recovery action, **Rest and tend yourself**: 1,800 in-loop seconds for +20 Health, completion-only and clamped to 100. Cancelling gives no partial recovery. It spends meaningful loop time and grants no passive regeneration. Once Hydration/Satiety exist in Slice 9, their ordinary lived-time rules may make that same rest time carry additional Survival cost; Slice 8 does not pre-implement those meters.

Prototype identities, subject to tuning:

| Recovery source | Prototype role |
| --- | --- |
| Rest | very slow recovery; expensive in loop time |
| Bandage | common, quick, small-to-moderate recovery / bleeding control |
| First-aid kit | stronger mundane recovery; takes some treatment time |
| Health potion | fast, strong, scarce/valuable recovery |
| Herbs / prepared remedies | variable recovery unlocked by Foraging/Herbalism knowledge |
| Life magic | Act 2+ specialist recovery with mana, Skill, and risk constraints |

Slice-8's single recovery value is intentionally locked for this slice: Rest restores +20 Health. Other recovery sources in the table remain future design space and are not shipped by Slice 8.

## 3. Combat damages Health continuously

Combat should expose the protagonist to danger while it is happening rather than charge a single arbitrary damage amount only at completion.

Conceptually:

```text
DamageTaken = EncounterDanger × ExposureTime × DefenceFactor
```

Where:

- `EncounterDanger` is explicitly authored on the Method;
- `ExposureTime` is the actual dangerous execution time lived;
- Slice 8 fixes `DefenceFactor = 1.0`.

Slice 8 therefore has **no separate Health-damage multiplier** from Skill, exact Mastery, broad Mastery, equipment or resistance stats. Those existing systems can make an encounter safer only when they already shorten execution time. Later slices may extend the conceptual defence term only through a separately approved contract.

The desired sentry progression is qualitative:

```text
first attempts: die quickly
→ survive long enough to observe more
→ understand specific patterns
→ last much longer
→ nearly win but leave badly injured
→ win
→ later fight cheaply or bypass entirely
```

The player should be able to *feel* that yesterday's lethal problem is becoming understood.

## 4. Enemies, monsters, and animals are survival content

Danger should exist throughout the world, not only at named bosses.

Regions can contain:

- bandits and armed humans;
- predators;
- dangerous prey;
- monsters;
- territorial creatures;
- magical wildlife;
- environmental threats and traps.

Encounters should not all be mandatory combat buttons. Skill, Knowledge, equipment, route discovery, stealth, magic, timing, and social Methods can prevent or transform combat.

### Hunting can be lethal learning

Large-game or monster hunting is allowed to kill the protagonist repeatedly.

A hunt can persistently teach:

- where the creature lives;
- tracks and migration patterns;
- senses and alarm triggers;
- attacks and phases;
- weaknesses;
- escape behavior;
- anatomy;
- useful positioning;
- which equipment or magic changes the encounter.

The physical creature, bait, wounds, traps, and kill reset normally unless a later authored mechanic explicitly says otherwise.

## 5. Stealth failure transitions into physical danger

Stealth should not be a detached binary alternative to combat.

The Bandit Camp is the model case. A stealth approach can have multiple stages:

```text
approach unseen
→ cross outer watch
→ reach target area
→ search / act
→ escape
```

Detection at a relevant stage can transition into combat against the enemies actually alerted.

This lets several systems combine:

- patrol Knowledge reduces detection risk;
- Stealth Skill improves execution;
- exact route Mastery reduces time exposed;
- equipment/magic creates alternate Methods;
- failed stealth creates a real Health consequence rather than a simple "action failed" message.

A player may deliberately choose the fight approach because their combat route is now cheaper than their stealth route.

## 6. Hydration is the faster expedition clock

Hydration decreases with **lived action time**, not with real-world idle time and not as a flat tax at action completion.

Prototype model:

```text
HydrationLoss = hydrationBaseRate × hydrationExertionMultiplier × livedHours
```

Initial prototype:

```text
hydrationBaseRate = 3.0 points / lived hour
```

Prototype exertion multipliers:

| Exertion | Hydration multiplier |
| --- | ---: |
| None / Rest | 0.65 |
| Light | 1.00 |
| Moderate | 1.25 |
| Heavy | 1.60 |
| Extreme | 2.10 |

These values are tuning seeds, not implementation truth.

Hydration should become strategically relevant before Satiety. Early symptoms should communicate future danger rather than immediately cripple the player.

Suggested bands:

| Hydration | State | Intended effect |
| ---: | --- | --- |
| 70–100 | Comfortable | no penalty |
| 40–70 | Thirsty | information/warning only |
| 15–40 | Dehydrated | recovery and strenuous execution begin to suffer |
| 1–15 | Severe | meaningful danger / stronger penalties |
| 0 | Critical | Health loss begins |

At `0`, Hydration enters a critical state and begins ongoing Health loss; reaching zero is not an arbitrary instant-death trigger. Exact damage/penalty values require playtest. Avoid stacking so many multipliers that low Hydration becomes an unrecoverable death spiral before the player can react.

## 7. Satiety is the slower expedition clock

Satiety also decreases with lived action time, but more slowly.

Prototype model:

```text
SatietyLoss = satietyBaseRate × satietyExertionMultiplier × livedHours
```

Initial prototype:

```text
satietyBaseRate = 2.0 points / lived hour
```

Prototype exertion multipliers:

| Exertion | Satiety multiplier |
| --- | ---: |
| None / Rest | 0.75 |
| Light | 1.00 |
| Moderate | 1.15 |
| Heavy | 1.35 |
| Extreme | 1.60 |

Suggested bands:

| Satiety | State | Intended effect |
| ---: | --- | --- |
| 70–100 | Fed | no penalty |
| 40–70 | Hungry | information/warning only |
| 15–40 | Famished | recovery / strenuous work mildly impaired |
| 1–15 | Starving | stronger danger |
| 0 | Critical | slower Health loss than dehydration |

At `0`, Satiety begins slower ongoing Health loss than critical dehydration rather than killing instantly. Hydration should be the sharper immediate pressure. Satiety should shape longer expeditions and preparation.

## 8. Supplies are found, carried, and automatically consumed

Routine eating and drinking should not become click maintenance.

The player can discover or obtain consumable supplies such as:

- water pouches / waterskins;
- food portions / rations;
- berries and gathered food;
- prepared hunted game;
- camp supplies;
- bandit provisions;
- shop-bought food;
- later magical or specialized provisions.

Routine food/water supplies should be consumed automatically when the corresponding meter reaches a configured threshold.

Conceptual default behavior:

```text
Hydration falls below auto-drink threshold
AND ordinary water supply exists
→ consume one water portion

Satiety falls below auto-eat threshold
AND ordinary food supply exists
→ consume one food portion
```

Prototype auto-use thresholds can begin around `40–50` Hydration and `30–40` Satiety, then be tested.

Rare or strategic consumables should not be silently auto-consumed unless explicitly configured for automatic use.

### Discovery matters more than clicking

A remembered supply cache is route knowledge.

Examples:

- a water pouch in the western Bandit Camp tent;
- a spring in the Hollow;
- Bellhollow's reliable public well;
- berries on an early route;
- monster meat after a learned hunt;
- a healer or potion source near a dangerous school route.

The physical supply resets; knowledge of where and how to obtain it persists.

## 9. Healing items and treatment

Health-related items should have distinct purposes rather than all being renamed red potions.

Possible categories:

- **Bandages** — fast, common, limited treatment;
- **First-aid kits** — broader mundane treatment and better recovery;
- **Health potions** — scarce, fast, high-value recovery;
- **Herbal remedies** — require knowledge/Skill and can be gathered/prepared;
- **specialized antidotes/treatments** — later hazards;
- **Life-magic treatment** — powerful but dependent on magical aptitude, knowledge, mana, and risk.

First Aid, Herbalism, Magical Medicine, and later Life competence should improve *what treatments are available and how effectively they are used*, rather than grant passive Health regeneration.

## 10. Productive death

Death is an intended game mechanic, not merely failure.

A dangerous attempt can reset the loop while retaining some combination of:

- exact encounter Mastery;
- relevant general Skill practice;
- observed enemy behavior;
- discovered Knowledge;
- persistent investigation/curriculum progress;
- newly revealed Methods;
- new failure information.

This applies to:

- the west sentry;
- monsters and large-game hunting;
- school hazards;
- dangerous magical practice;
- experimentation;
- traps and environmental hazards where the protagonist could realistically learn from the attempt.

### Do not make suicide the optimal grind

Learning from danger should depend on whether the attempt actually produced new information or meaningful practice.

Conceptually:

```text
PersistentLearning = BaseLearning × Challenge × Novelty × Exposure
```

- **Challenge** falls when the activity is beneath the protagonist's competence;
- **Novelty** falls when the same understood failure is repeated without new insight;
- **Exposure** rewards surviving long enough to reach new stages/phases.

Example monster progression:

```text
attempt 1: die to tail sweep → learn the tell
attempt 2: avoid tail, die to fire → new information
attempt 3: reach airborne phase → new information
attempt 10: intentionally stand in the already-understood fire → almost no new learning
```

Death is renewable. Meaningful information is not infinitely farmable.

## 11. Magic is a major survival risk

Act 2 magical education intentionally uses Health and death.

Conventional mages spend years or decades learning to channel safely. The protagonist can instead attempt dangerous loads and experiments because physical death resets while learned control persists.

A magical failure can:

- damage Health;
- consume mana/resources;
- create an injury state;
- interrupt the action;
- explode or otherwise kill the protagonist;
- produce persistent magical learning if the attempt revealed something meaningful.

See `docs/gameplay/magic.md` for the full contract.

## 12. Survival progression comes from knowledge and efficiency

Survival Skills should mostly improve capabilities and routing rather than directly reduce metabolism.

Examples:

- Foraging reveals reliable food;
- Herbalism reveals safe/medical plants;
- Tracking/Hunting creates richer food sources;
- First Aid improves treatment options;
- Tool Use/Woodcraft enables preparation, containers, fires, or other authored survival Methods;
- Wayfinding shortens travel, thereby naturally reducing Hydration/Satiety use;
- combat Skill/Mastery shortens exposure to damage;
- Life magic adds later healing Methods.

Avoid generic rules such as:

```text
Mastery grants -20% hunger
```

If a mastered task takes one fifth the time, it already consumes approximately one fifth the time-based survival cost. Do not stack a second generic metabolism discount on top.

The baseline uncorrected catastrophe state remains **48 in-loop hours**. Survival progression, route knowledge and Mastery reclaim portions of that budget; ordinary progression does not extend it. The separately approved Act 1 causal intervention may replace the current-loop deadline with the corrected **absolute 120-hour-from-loop-start** state because the physical cause changed. That exception is a world-state transition, not Survival progression, and reset restores the 48-hour state.

## 13. Survival complexity arrives because the player succeeds

Do not overwhelm the first minutes with three flashing meters.

Desired introduction order is relevance-driven rather than tied to an arbitrary loop number:

1. **Health** becomes visible/meaningful when credible bodily danger first arrives through the sentry and other hazards;
2. **Hydration** becomes visible/noticeable as the player survives and travels for long enough that water planning can change a route;
3. **Satiety** matters once long expeditions become normal enough that food planning creates a real decision;
4. healing supplies and preparation become part of route planning;
5. dangerous magic and large-monster hunting later turn death itself into deliberate learning strategy.

The player progression should feel like:

```text
How do I survive this fight?
→ I can win, but the route leaves me injured.
→ I can survive the route, but I need water.
→ I know where to refill, but long expeditions need food.
→ I know exactly what supplies and risks this loop requires.
```

## 14. Persistent versus loop-local activity presentation

The UI must make persistence semantics legible before the player commits large amounts of loop time.

Do not rely on color alone.

Persistent-progress activities should have a distinct combination of:

- color treatment;
- iconography;
- text/label;
- retained progress visualization after reset where appropriate.

Suggested conceptual label:

```text
◆ Persistent progress
```

Loop-local physical work should use ordinary styling.

### Mixed actions

Many important actions have both loop-local outcomes and persistent learning.

Example:

```text
Fight west sentry
⚔ Physical outcome resets
◆ Sentry familiarity persists
```

Likewise:

```text
Hunt monster
⚔ Kill/resources reset
◆ Track/encounter learning persists
```

and:

```text
Risky Mana Control practice
⚠ Health/mana consequences reset
◆ Aptitude/knowledge gained can persist
```

Do not color the entire action as if the physical completion itself survives the loop.

## 15. Authoring and implementation constraints

Later implementation must support or explicitly design around:

- Health/Hydration/Satiety as loop-local state with no ordinary permanent-max/metabolism progression;
- continuous time/exertion-based Hydration/Satiety drain;
- continuous or staged encounter damage where appropriate;
- combat transitions from failed stealth;
- consumable food/water with automatic routine use;
- treatment items and Health recovery actions;
- dangerous failures that can end the loop;
- persistent learning produced by dangerous actions;
- diminishing learning from repeated known failures;
- clear persistence semantics in content and UI;
- save migration/`repair()` defaults;
- content validation for survival effects/requirements;
- data-driven enemies, hazards, supplies, and recovery rather than hard-coded story exceptions.

Do not add fatigue, sleep, temperature, encumbrance, disease, detailed nutrition, or a full wound simulation in the first Survival slice unless a concrete gameplay need emerges.

## 16. Initial acceptance contract

A fresh player should be able to:

- lose Health in the sentry fight and understand that danger is physical;
- survive longer on later attempts because of learning, not hidden rubber-banding;
- recover Health using an authored treatment choice rather than free passive regeneration;
- find and automatically consume ordinary water/food supplies;
- experience Hydration as faster pressure than Satiety, with critical zero states causing Health loss rather than arbitrary instant death;
- discover remembered supply locations that improve later routes;
- fail a Bandit Camp stealth approach and transition into combat;
- die during a hunt or dangerous experiment while retaining meaningful learning;
- recognize when repeating the same failure is no longer productive;
- distinguish persistent-progress actions from loop-local physical actions before spending time;
- feel that death can be strategically useful without becoming free or universally optimal.
