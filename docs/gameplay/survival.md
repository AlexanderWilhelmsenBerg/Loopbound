# Loopbound Survival — Health, Hydration, Satiety, Risk, and Productive Death

**Status:** Slice 8 Health and Slice 9 Hydration, Satiety, exertion and routine supplies are shipped. Slice 10 is active on Forgejo PR #14 and composes those shipped Survival rules with route Knowledge and Maren's explicit treatment cost/time; it does not add a parallel Survival subsystem.  
**Owner:** Agent 20 — Gameplay Mechanics & Balance.  
**Related:** `plan.md`, `sprint-planning/slice 9/00-integration.md`, `sprint-planning/slice 10/00-integration.md`, `CONTENT_AUTHORING.md`, `docs/gameplay/skill.md`, and `docs/gameplay/magic.md`.

Survival creates route decisions, preparation pressure and meaningful danger. It reinforces Loopbound's central fantasy:

> **Every meaningful attempt can teach. The body resets; what was genuinely learned does not.**

The physical body resets each loop. Knowledge of sources, routes, hazards and techniques can persist through the existing Knowledge, Skill, Aptitude and Mastery systems. Survival itself does not add a permanent-stat treadmill.

## 1. Three loop-local body values

The current model uses three independent loop-local values:

- **Health** — immediate bodily condition and the canonical fatal resource;
- **Hydration** — the faster expedition pressure;
- **Satiety** — the slower expedition pressure.

All use a normalized `0..100` range. A fresh body starts at 100/100/100. Hydration and Satiety have separate loop-local disclosure latches; no Survival need or disclosure latch becomes permanent progression.

Same-loop saves preserve legitimate values. Old-save repair distinguishes an absent legacy field from malformed present data: missing Hydration/Satiety repair to 100, finite values clamp into 0..100, and malformed present values repair to 0. Physical Survival stock is also loop-local and resets to authored start amounts.

## 2. Health remains the one death path

Health does not passively drain during safe ordinary lived time. It is lost through explicit danger such as Method danger or zero-state deprivation.

Current Health semantics remain those accepted in Slice 8:

- fresh/max Health = 100;
- Healthy = 100;
- Injured = 25 < Health < 100;
- Critical = 0 < Health <= 25;
- Dead = Health <= 0;
- severity itself applies no hidden debuff;
- Health disclosure is loop-local and latches once legitimately revealed;
- Health zero truncates the current attempt before completion rewards/events;
- legitimate continuous practice earned before the fatal instant remains;
- all death settlement/reset behavior uses the existing canonical Health path.

The west sentry Swordplay and Evocation Methods still author 95 Health/hour danger. Slice 9 does not change that rate.

## 3. Lived-time metabolism

Hydration and Satiety move only while the game advances chosen in-world activity time. Menu time, paused dialogue and away time with no eligible active activity do not drain them.

Base rates:

- Hydration: **3.0 points per lived hour**;
- Satiety: **2.0 points per lived hour**.

Exact exertion multipliers:

| Exertion | Hydration | Satiety |
| --- | ---: | ---: |
| None | 0.65 | 0.75 |
| Light | 1.00 | 1.00 |
| Moderate | 1.25 | 1.15 |
| Heavy | 1.60 | 1.35 |
| Extreme | 2.10 | 1.60 |

The authoritative formulas are:

```text
HydrationLoss = 3.0 × HydrationMultiplier(exertion) × livedSeconds / 3600
SatietyLoss   = 2.0 × SatietyMultiplier(exertion) × livedSeconds / 3600
```

Execution uses the resolved semantics of the activity actually being lived:

- Action/Method resolved exertion;
- TravelEdge exertion;
- generated Explore action exertion;
- school study semantics;
- Rest semantics.

Skill and Mastery reduce Survival cost only when they already reduce exact lived duration. Holding duration/exertion constant while changing Skill/Mastery does not alter metabolism.

For conditional travel-time authoring, the route resolver first selects the authored fallback or active conditional base, then applies normal Travel Mastery once. Survival receives only that final lived travel duration and the edge's authored exertion. A known shortcut therefore saves Hydration/Satiety solely by removing lived seconds; it does not add a second metabolism modifier.

## 4. Need states and presentation

Hydration internal bands:

| Value | Internal | Player-facing |
| ---: | --- | --- |
| 70–100 | Comfortable | Hydrated |
| >40 and <70 | Thirsty | Thirsty |
| >15 and <=40 | Dehydrated | Dehydrated |
| >0 and <=15 | Severe | Dehydrated |
| 0 | Depleted | Dehydrated — Health falling |

Satiety internal bands:

| Value | Internal | Player-facing |
| ---: | --- | --- |
| 70–100 | Fed | Fed |
| >40 and <70 | Hungry | Hungry |
| >15 and <=40 | Famished | Starving |
| >0 and <=15 | Starving | Starving |
| 0 | Depleted | Starving — Health falling |

Nonzero low bands are warnings/planning pressure only. Slice 9 adds no low-need action-speed, combat, Skill-learning or Mastery penalty.

Display formatting never rounds upward into a safer-looking state: exact 0 and 100 remain exact, values below 0.1 may show `<0.1`, otherwise display floors to one decimal while persistence retains full precision.

## 5. Zero-state Health pressure

Reaching zero does not instantly kill the player.

During later lived time:

- Hydration 0 contributes **12 Health/hour**;
- Satiety 0 contributes **4 Health/hour**;
- both zero contribute **16 Health/hour**;
- authored Method danger adds to those components.

Example: both needs at zero during a 95 Health/hour dangerous Method produce 111 Health/hour total pressure.

The rate begins only after the exact zero crossing. Restoring a need above zero immediately removes that component for future lived time. Exertion does not multiply zero-state Health pressure.

There are no dehydration/starvation death flags or parallel death screen. Health reaching zero remains the fatal event.

## 6. Routine supplies

Resources opt into Survival behavior through generic metadata:

```json
"survival": {
  "need": "hydration",
  "restoreAmount": 40,
  "usePolicy": "routine",
  "routinePriority": 100
}
```

Routine thresholds are:

- Hydration **<=40**;
- Satiety **<=35**.

At an eligible reconciliation boundary, routine stock is consumed until the need is above threshold or no eligible whole unit remains. Lower numeric `routinePriority` wins; ties break by resource ID ascending. This ordering is deterministic across live/offline execution and save/reload.

A `protected` Survival resource is never auto-consumed but may still be used manually. A resource without Survival metadata is never selected merely because its name sounds edible or magical.

Auto-use is synchronous with the state transition. A save cannot observe “need restored, stock not spent” or the reverse.

## 7. Manual use

Manual Drink/Eat is an optional agency path rather than maintenance busywork:

- exactly one whole eligible unit;
- target need must be below 100;
- restore authored amount, clamp at 100;
- 0 in-loop seconds;
- no Skill, Mastery, Knowledge or persistent progression;
- routine and protected resources are both manually usable.

The UI exposes manual controls only after the corresponding need is disclosed. Before disclosure, ordinary supplies may still exist and auto-use according to engine truth.

## 8. Minimum production supply loops

### Hollow Cold Spring

- Resource: `water_portion` / **Water**;
- +40 Hydration;
- routine, priority 100;
- starts/reset at 0;
- source action: `act_fill_water_at_hollow_spring`;
- Hollow, Gather / Light;
- 300 lived seconds;
- persistent Journal gate: `poi_hollow_spring`;
- completion grants +2 Water;
- repeatable/renewable;
- cancellation grants no water and does not refund lived need drain.

### Bellhollow travel provisions

- Resource: `food_ration` / **Rations**;
- +35 Satiety;
- routine, priority 100;
- starts/reset at 0;
- source action: `act_buy_travel_provisions`;
- Bellhollow, Social / None;
- 300 lived seconds;
- upfront cost 4 current-loop gold;
- completion grants +2 Rations;
- repeatable while affordable;
- cancellation follows existing no-refund cost semantics.

Slice 9 does not add a food-shop subsystem, cooking, spoilage, containers, carry caps or a Bellhollow well interaction.

## 9. Rest integration

**Rest and tend yourself** remains the Slice-8 recovery primitive:

- 1,800 lived seconds;
- Rest / None;
- +20 Health on successful completion;
- zero resource cost;
- repeatable while Health <100 and otherwise eligible;
- no Mastery compression/progression from Rest itself.

One full Rest drains 0.975 Hydration and 0.75 Satiety before any threshold reconciliation.

To prevent infinite deprivation healing, Rest may start only if Hydration >0 and Satiety >0. This is authored using the generic `needAbove` Method requirement, not an action-ID engine exception.

A Rest begun while both needs are positive may cross one to zero. It can still complete and grant +20 if Health survives. Another Rest cannot start until both needs are restored above zero.

## 10. Progressive disclosure

The HUD reveals complexity in the order the player needs it:

1. Health;
2. Hydration;
3. Satiety.

Hydration may disclose only after Health is disclosed, when actual Hydration is below 70, the player carries a whole Hydration-restoring supply, or a legitimately rendered/startable exact projection would cross Hydration relevance, auto-use water or reach zero.

Satiety may disclose only after Hydration is disclosed, when actual Satiety is below 70 or a legitimate exact projection would cross Satiety relevance, auto-use food or reach zero.

Merely carrying/buying food while Fed does not disclose Satiety.

Before disclosure there is no meter, placeholder, reserved slot or accessibility-only future-state text.

## 11. HUD, supplies and projections

Health remains the full-width primary body row. Hydration and Satiety are compact secondary meters beneath it, followed by one **Supplies** area and then active-task progress.

Survival resources are excluded generically from ordinary top-bar resource chips so stock has exactly one quantity surface.

Each visible need exposes:

- label;
- current/max;
- semantic state;
- progressbar semantics with min/current/max/value text.

Continuous tiny decrements are not aria-live. Meaningful state transitions, routine/manual consumption, depletion, causal Health pressure and recovery receive explicit feedback.

Visible/startable actions/routes may show qualitative advice from the same deterministic engine projection used by execution:

- **Water/Food likely needed** when routine stock will auto-use;
- **Water/Food recommended** when the activity enters the first warning band without qualifying stock;
- **Water/Food will run out during this activity** when exact projection reaches zero.

No raw metabolism multiplier, hidden event or “death in X hours” prediction is exposed.

## 12. Offline behavior

Safe deliberately selected activity may advance offline, capped by the existing offline-progress policy. It uses the same need boundaries, routine-use ordering, zero-state Health pressure and fatal ordering as live play.

Dangerous positive-Health-damage Methods remain offline-ineligible.

Completion-only rewards retain their existing contract: safe work may reach zero remaining offline, while completion grants/events resolve through the normal live completion path. This preserves Slice-8 Rest behavior while still charging the actual offline lived interval for Survival.

No active activity means no offline need drain.

## 13. Knowledge and efficiency are Survival progression

The body does not permanently learn to need less water or food.

Persistent improvement comes from existing systems:

- discovering the Cold Spring or later sources;
- learning routes and shortcuts;
- exact/broad Mastery reducing execution time;
- Skill improving execution where already authorized;
- learning safer Methods;
- later treatment/foraging/hunting Knowledge.

Do not add generic “-20% hunger from Mastery,” permanent metabolism, permanent need maxima or Survival XP. Time saved by mastery is already a real Survival benefit.

The fixed uncorrected catastrophe deadline remains 48 in-loop hours. Auto/manual consumption does not pause or extend it.

## 14. Productive death and future Survival

Death remains an intended learning mechanic. Dangerous attempts can retain legitimate execution learning and discovered Knowledge even when the physical body resets.

Future Survival work may add authored healing items, hunting, monsters, stealth-to-combat transitions and dangerous magic, but it should continue to follow the current principles:

- physical consequences reset;
- genuine learning may persist;
- no hidden story-ID rules in the engine;
- routine maintenance should not become click spam;
- repeated known failure should not be an infinite learning exploit.

Slice 9 explicitly does **not** add Fatigue, Stamina, sleep, temperature, encumbrance, disease, calories/macros, detailed wounds, cooking, spoilage, permanent metabolism or a Survival progression tree.
