# Loopbound Skills — Tree, Learning Math, and Act Gates

**Status:** Act I includes Swordsmanship, Sneaking, Tracking, Mycology, Hunting, Herbology, Alchemy and Magic Sense. Field Dressing is retained technique Knowledge. See [Act-1 delivery and acceptance](act1-redesign.md).
**Owner:** Agent 20 — Gameplay Mechanics & Balance.  
**Related:** `plan.md`, `docs/story/acts/act-01-the-hollow.md`, `act-02-the-schools-and-the-prison.md`, `act-03-arenthia-and-the-source-of-magic.md`.

## Original implementation boundary and Act-1 redesign

The original expansion through Slice 7 established:

- formal mundane `SkillDef` and sparse persistent competence;
- the first production mundane Skill: `swordsmanship` / **Swordsmanship**;
- persistent current Skill ceiling and persistent known marker, with safe sparse old-save resolution;
- explicit `ActionMethod.skillRelationship` metadata for Skill performance and practice;
- lived-time applied learning with diminishing gain, exact self-taught plateau, fixed-problem challenge relevance and transferable Swordsmanship performance;
- Serah Rook's distinct 300-second Swordsmanship demonstration and 1800-second **measure and recovery** lesson, which raises the resolved Swordsmanship learning ceiling to at least 50 without granting competence or lesson Mastery.

Slice 7 adds a separate axis rather than another Skill. `ActionMethod.discoveredIf` expresses whether a contextual solution is legitimately conceived; ordinary Method `requirements` then decide whether it is executable. The west-sentry **Slip past him** Method is discovered only from exact retained Journal Knowledge `poi_hollow_west_watch`, while execution additionally requires the independently learned quiet-footwork capability.

Quiet footwork was **not** a formal Skill in the original Slice 7. Serah's separate 900-second watch-drill lesson still grants the existing persistent capability `skill_shadowstep_known` and nothing else: no Swordsmanship competence, ceiling, recognition, practice relationship, Method discovery, Journal topic or Mastery. The internal flag name is not player-facing. Capability-first therefore does not reveal the Method; observation-first reveals it as unavailable until the capability is learned.

Act-1 redesign Slice 2a defines `sneaking` / **Sneaking** separately from that
capability. A new 600-second Bellhollow quiet-footwork drill becomes available
after instruction and develops competence through the existing lived-time Skill
primitive. Agent 20's tuning for this increment is self ceiling `30`, rate `5`
per effective hour and plateau snap `0.05`; adaptive quality is `1`. Sneaking
shortens this drill through normal time performance, without any exact, broad or
legacy Mastery award. Instruction and capability-only old saves grant no
competence or recognition. Hide and the west sentry remain unchanged. Prepared
camp arrival now requires Sneaking 5, Tracking 5 and independently researched
approach Knowledge; a separate committed infiltration applies Sneaking performance
and fixed-challenge practice to establish this loop's physical access.

The redesign also implements Tracking, Mycology and Hunting. Each has a
600-second adaptive drill with self ceiling 15 and snap 0.05; Tracking's rate is
5 and the other two use 3.5 per effective hour. Instruction raises potential
without competence: Toren teaches Tracking/Hunting ceilings 50/50, while Maren
teaches Mycology ceiling 40. Tracking 5 plus a genuine trail investigation unlocks
Hunting instruction. Hunting 5 permits Field Dressing instruction on a market
catch before the player's first carcass. Mycology 5 supports independent inkcap
identification; Hunting and Field Dressing support a survived boar hunt and
intact extraction. These field results supply Sema's repeatable physical-key
commission. All practice, research and material-access boundaries are documented
in [the redesign contract](act1-redesign.md).

A skill begins at Beginner when the protagonist recognizes it. An Act I
teacher opens the rest of the Beginner → Intermediate band. Completing that
band earns Intermediate. Later teachers open the bands toward Expert, Master,
and Grandmaster. The seven magical Aptitudes have their own formula and
practice requirements.

Tracking helps the protagonist explore ground more quickly. Magic Sense helps them study and finish magical exercises sooner, with strain still settling at each release. Each Skill adds a speed factor from 1× at the start of Beginner to 2× at Intermediate. Intermediate opens a fresh field familiarity factor that rises from 1× to 2× over twelve equivalent uses. A learned technique such as Power Slash contributes another 2× to qualifying work. These factors multiply the existing task and family familiarity. A faster encounter with the west sentry reduces exposure to his attacks.

A deliberate drill takes the same time and teaches the same amount regardless of prior task familiarity. Once the watch drill reaches its limit, Serah can assess the protagonist's form. Her course continues from the practice already earned.

Method familiarity remains derived from the existing exact/broad Mastery architecture. There is no Method XP, Method level, Method-known persistence or global Method screen, and `✓ Fully familiar` still means exact-Mastery completion only.

Slice 8 preserves that separation. The west sentry's authored Health danger does not add a direct Health-defence multiplier from Swordsmanship, exact Mastery or broad Combat Mastery. Existing progression makes dangerous execution safer only where it already shortens execution time, reducing lived exposure. Fatal Swordplay may retain qualifying Swordsmanship and exact/broad Mastery genuinely earned before Health reaches zero; death itself adds no progression and completion-only rewards do not fire.

## 1. Core learning contract

Loopbound should not award meaningful skills through a single `Read book`, `Take lesson`, `Tend garden`, or trainer-shop action.

A meaningful Skill is a persistent multi-loop curriculum:

> need → discovery → access → instruction → practice → demonstration → competence → plateau → better source → renewed practice

Teachers, schools, books, experiments, quests, and field discoveries provide **understanding, practice opportunities, methods, and higher learning ceilings**. They do not sell finished levels.

A Skill tier should conceptually require:

```text
practice threshold
AND required knowledge
AND prerequisite skills/aptitudes
AND persistent demonstration milestone
```

Important curriculum events persist across loops and change what the world offers.

A second core rule is:

> **A fully explored location is not a fully understood location.**

New Skills, magical Aptitudes, and Knowledge can reveal new information, actions, and methods in places explored many loops earlier.

## 2. Keep five concepts separate

- **Discovery** — what exists.
- **Knowledge** — facts, concepts, clues, language, theories, remembered information.
- **Skill** — broad transferable competence.
- **Mastery** — persistent execution familiarity gained through repetition. It has an exact task/route/encounter layer and the shipped broad-group execution layer.
- **Method** — one particular solution or technique.

Example:

- Discovery: there is a west sentry.
- Knowledge: he pauses after his second sweep.
- Skill: Swordsmanship.
- Mastery: familiarity with this exact sentry fight.
- Method: counter his overcommit, sneak around him, or cast a spell.

Guarding, countering, disarming, ripostes, and similar techniques should normally be Methods unlocked by Skill + Knowledge + milestones, not separate full Skills.

### Existing broad Mastery groups are not Skills

The shipped Mastery model already contains both exact task familiarity and broad groups such as `combat`, `travel`, `searching`, `gathering`, and `study`. Those broad groups remain **execution familiarity**: the protagonist becomes less awkward and more efficient at repeated kinds of work. They are not renamed into the future general Skill system.

Canonical relationship:

- **exact Mastery** — fast, narrow familiarity with this exact task/route/encounter;
- **group Mastery** — modest execution transfer between closely related repeated actions;
- **Skill** — slower transferable competence, understanding and technique that matter against new problems.

Group Mastery does not have teachers, curricula or learning ceilings and does **not** directly feed Skill XP. The same action may independently produce exact Mastery, group Mastery and Skill practice, but each reward is calculated by its own rules. Broad Mastery should not become a second player-facing Skill tree that duplicates the same progression fantasy.

### Minimum relationship to action performance

Formal Skill is not only a progression gate. A higher relevant Skill must improve meaningful action performance even when exact Mastery is zero, so competence transfers to unfamiliar problems.

- **Method** chooses the authored solution profile: prerequisites, base costs/time, risks and possible outcomes.
- **Skill** provides broad competence. Depending on the action family it may affect capability/eligibility, success reliability, quality, risk control and/or an appropriate share of execution efficiency.
- **Exact Mastery** provides bounded familiarity/efficiency for the exact action, route or encounter and stops improving at its authored cap.
- **Group Mastery** remains the shipped modest execution-familiarity transfer across closely related repeated work. It does not gain teachers/curricula/capability tiers and must not become a second transferable Skill curve.

These are independent inputs, not conversion paths. A skilled swordsman should approach a new opponent better than a novice even with zero opponent Mastery. Conversely, a novice can become fully familiar with one sentry yet still execute with novice-level general technique. Skill does not raise exact-Mastery capacity, and no rule requires all progression layers to reduce the same duration number.

## 3. General Skill learning curve

General Skills learn toward a **current finite learning ceiling**. Each visible
rank band ends at the competence required to earn that rank. Act I instruction
opens the rest of Beginner → Intermediate. A later teacher opens the next band.

Let:

- `S` = current competence;
- `C` = resolved current learning ceiling;
- `R` = base learning rate per effective in-loop hour;
- `Q` = challenge relevance in `[0,1]`;
- `I` = positive practice-quality multiplier;
- `H` = qualifying lived in-loop hours.

When `S < C`, `Q > 0`, `I > 0`, and `H > 0`:

```text
if instruction opens practice beyond the self-taught ceiling:
    candidate = S + R * Q * I * H
else:
    candidate = C - (C - S) * exp(-(R * Q * I * H) / C)
clamped   = min(C, max(S, candidate))

if C - clamped <= plateauSnap:
    S_new = C
else:
    S_new = clamped
```

Otherwise Skill gain is exactly zero. Slice-5 production values are `R = 3.5` competence/effective hour and `plateauSnap = 0.05`. There is no completion bonus. Repeated bounded execution steps are equivalent to the same closed form for the actually lived time, and no time beyond an action's simulated execution is credited.

### Self-taught Swordsmanship

Swordsmanship starts with a self-taught ceiling of `25`. The deliberate drill uses `Q=1` while below that ceiling and quality `I=1.00`; the west sentry sword Method uses quality `I=0.75` plus its fixed-problem relevance model. Early practice therefore teaches visibly, but broad learning slows as competence rises.

The plateau is literal: when the snap boundary is crossed the stored value becomes exactly the current ceiling, and all excess is discarded. At `S >= C`, further qualifying practice awards zero broad Skill gain. There is no hidden XP, banked hours, pending overflow, or later payout if a future source raises the ceiling. Competence already above a resolved ceiling is preserved rather than reduced.

Learning-state presentation uses the remaining fraction `(C-S)/C`: above `35%` remaining is **Learning through practice**; `10–35%` is **Learning more slowly**; `0–10%` is **Near the limit of self-teaching**; `S >= C` is **Self-taught limit reached**. This classification is engine-owned, not recalculated in React.

## 4. Sources raise learning potential

A source can change any combination of:

- `C` — raise the learning ceiling;
- `I` — improve practice quality;
- Methods — reveal techniques/solutions;
- interpretation — make old evidence legible;
- curriculum access — expose the next learning project.

Prototype general-Skill practice quality:

| Source | `I` |
| --- | ---: |
| unguided trial and error | 0.75 |
| normal self-practice | 1.00 |
| useful manual/exercises | 1.10 |
| competent teacher/guided practice | 1.30 |
| specialist facilities + expert teaching | 1.50 |

Prototype ceiling vocabulary:

| Learning source reached | Typical ceiling |
| --- | ---: |
| raw observation/experimentation | 10–20 |
| basic self-teaching | 20–30 |
| local instruction/manual | 35–50 |
| competent specialist | 50–65 |
| formal institution | 65–85 |
| master-level sources + experience | 85–100 |

Serah opens the coached band from `C=25` to `C=50`. Coached practice earns
two hours of credit per lived hour. Thirty-five credited hours earn Intermediate
and Power Slash. Each loop provides a shift of up to four lived hours after the
player demonstrates their form. Ordinary sword drills and fights can still build
familiarity. Higher instruction belongs to later curricula.

### No hidden XP banking beyond the ceiling

When `S` reaches the current ceiling `C`, related practice produces **zero additional broad Skill progress** until a better source raises that ceiling. Do not accumulate latent XP behind the cap. Otherwise the optimal strategy becomes grinding a solved action while capped and receiving an instant multi-tier jump after one later conversation.

Capped practice can still be worthwhile for other reasons: exact Mastery may be unfinished, group Mastery may still advance, the physical action may still be necessary, and a Method may still need practice. Those rewards remain independent.

### What teachers normally do

Instruction primarily changes **what can be learned next**, not how many completed levels the player can buy. A normal lesson can combine:

- a higher learning ceiling / unlocked curriculum tier;
- persistent Knowledge that corrects a bad habit or explains a principle;
- one or more newly available Methods/techniques;
- improved practice quality for **genuine guided practice performed during the lesson**.

If part of a lesson is real practice, that practice may produce ordinary Skill progress using the same learning equation at an appropriate `I` (prototype competent teacher `I=1.30`). This is not a flat XP purchase. Direct finished-level awards should be exceptional and justified by the fiction/mechanic rather than the default teacher contract.

## 5. Trivial practice stops teaching

Challenge relevance controls **broad Skill learning only**. Slice 5 deliberately does not use current weakness, equipment sabotage, deliberately slow execution, death count, or Method switching as a proxy for challenge. The west sentry uses retained capability against one fixed problem.

Let:

```text
S_eff = clamp(S, 0, 100)
E = clamp(exactTaskReps / exactHardCapReps, 0, 1)
G = clamp((combatGroupSpeed - 1) / (combatGroupMaxSpeed - 1), 0, 1)
P = S_eff + 6 * E + 4 * G
```

Then:

```text
P <= 8   -> Q = 1
P >= 24  -> Q = 0
otherwise -> Q = (24 - P) / 16
```

Increasing retained Swordsmanship, exact sentry familiarity, or broad Combat familiarity can only keep relevance equal or make it lower. Once `P >= 24`, the sentry grants literally zero further broad Swordsmanship even if the encounter is still repeatable and exact/broad Mastery can independently change. Evocation and slip-past have no Swordsmanship practice relationship, so switching Methods cannot reset this relevance.

This fixed-problem model is authored through the `fixed_west_sentry` challenge profile rather than inferred from the Combat category. Other problems may use different explicit profiles; absence of Skill metadata means no Skill relevance.

## 6. Exact Mastery has a finite endpoint

Exact task, local route/travel-familiarity and encounter Mastery use a **literal finite effective-practice cap**. The current shipped diminishing-return task curve is a useful foundation, including the local travel-familiarity path that reuses it, but an authored exact task, route or encounter must eventually reach a point where further repetitions grant **no additional exact-Mastery/familiarity benefit**. Repetition counters may continue for telemetry/history if implementation needs them; effective exact Mastery does not. Route discovery/Knowledge remains separate: the finite route endpoint describes execution familiarity with an available route, not whether the protagonist knows that route exists.

For the west sentry, a provisional design seed is:

```text
exact useful familiarity cap ≈ 12 units
current task curve foundation: maxSpeed = 4, softCapReps = 8
```

Using the current task curve only as a pacing prototype gives approximately:

| Useful sentry familiarity | Exact speed | 13,500 s fight after exact layer only |
| ---: | ---: | ---: |
| 0 | 1.00× | 3h 45m |
| 2 | ~1.66× | ~2h 15m |
| 4 | ~2.18× | ~1h 43m |
| 6 | ~2.58× | ~1h 27m |
| 8 | ~2.90× | ~1h 17m |
| 10 | ~3.14× | ~1h 12m |
| 12 | ~3.33× | ~1h 08m |

This table shows the earlier prototype. The current sword fight starts at 6,300 seconds before familiarity, equipment or Skill bonuses. The canonical rule is the finite endpoint, not the number 12.

At full familiarity:

- the sentry grants no further exact sentry-Mastery benefit;
- the UI may truthfully report **fully understood/mastered** without having exposed the hidden denominator earlier;
- fighting him may still give Swordsmanship practice only while the encounter remains challenge-relevant and the Skill is below its current learning ceiling;
- broad Combat group Mastery may still progress under its own diminishing curve;
- the physical encounter remains executable when story/routing calls for it.

The amount of sentry-specific knowledge is **independent of Swordsmanship**. Better Skill does not raise the exact-Mastery cap. It lets the protagonist exploit the same learned tells more effectively through better positioning, defence, techniques and Methods.

This is the core two-speed contract: the protagonist should become familiar with **this sentry** roughly 4–8× faster in player-visible terms than they become broadly competent with swords. A typical Hollow trajectory should reach full/near-full sentry familiarity while Swordsmanship is still in the single digits or low teens, not after the protagonist has become a general combat expert.

## 7. Skill learning-rate classes

| Class | Prototype `R` | Use |
| --- | ---: | --- |
| Fast | 7.0/h | obvious practical fundamentals |
| Standard | 5.0/h | ordinary trainable competence |
| Slow | 3.5/h | technical/judgement-heavy |
| Difficult | 2.0/h | advanced/interdisciplinary |
| Exceptional | 1.0/h | late-game synthesis |

Prerequisites and ceiling access matter at least as much as raw `R`.

## 8. Hidden prerequisite graph

The complete tree is an authoring structure. The player should only see branches they have enough context to conceive of.

Suggested player-facing states:

```text
Unknown → Suspected → Available to pursue → Learning → Practiced → Plateaued
```

Do not show Act 3 Portal Archaeology as a greyed-out node during Act 1.

## 9. Act 1 — practical foundations

```text
FIELDCRAFT
Observation
├── Foraging
│   └── Herbalism
├── Tracking
│   ├── Wayfinding
│   ├── Hunting
│   │   └── Field Dressing
│   └── Trapping ─────────────┐
└── Stealth                   │
                              │
PRACTICAL                     │
Tool Use                      │
├── Woodcraft                 │
└── Mechanisms ───────────────┘

COMBAT
Footwork
└── Swordsmanship

CARE
First Aid
└── Herbal Treatment ← Herbalism
```

### Act 1 initial tuning

| Skill | Access / demonstration | Rate | First meaningful ceiling |
| --- | --- | ---: | ---: |
| Observation | Wren/Hollow observation | Fast 7.0 | 25 |
| Foraging | Observation + careful gathering + Maren | Standard 5.0 | 20 self / 45 Maren |
| First Aid | assist with real treatment + Maren | Standard 5.0 | 15 self / 50 Maren |
| Tool Use | practical task + Poll | Fast 7.0 | 20 self / 50 Poll |
| Tracking | Observation + spoor curriculum + trail demonstration | Standard 5.0 | 15 self / 50 Toren |
| Footwork | sentry/combat need + Serah drills | Standard 5.0 | 10 self / 50 Serah |
| Swordsmanship | meaningful sword use; first Serah correction after a genuine plateau | Slow 3.5 | 25 self / 50 first Serah lesson |
| Herbalism | Foraging + plant-identification milestones | Slow 3.5 | 10 self / 50 Maren |
| Woodcraft | Tool Use + build a useful item | Standard 5.0 | 25 self / 55 Poll |
| Mechanisms | Tool Use + inspect/repair mechanism | Slow 3.5 | 15 self / 55 Poll |
| Stealth | observation + successful unnoticed movement | Standard 5.0 | 30 self |
| Wayfinding | Observation + Tracking + route discoveries | Slow 3.5 | 30 self / 55 specialist |
| Hunting | Tracking threshold + `tracked_first_animal` | Slow 3.5 | requires curriculum / 50 Toren |
| Field Dressing | Hunting + successful recovery | Standard 5.0 | 40 Toren |
| Trapping | Tracking + Mechanisms + guided placement | Slow 3.5 | 45 combined curriculum |
| Herbal Treatment | First Aid + Herbalism + treatment demonstration | Slow 3.5 | 50 Maren |

These are prototype balance targets for later playtest, not implementation already present in `main`.

## 10. Model curriculum: Tracking → Hunting

```text
discover game trail
→ realize tracks exist but cannot be interpreted
→ find Toren
→ earn his attention through Observation / a field task
→ learn basic spoor concepts
→ practice on persistent field investigations
→ successfully track an animal
→ persistent milestone: tracked_first_animal
→ Hunting curriculum becomes available
→ learn wind/approach/stalking
→ guided hunt
→ independent practice
→ successful hunt demonstration
→ Hunting foundation established
```

Toren should not teach Hunting until the player proves they can locate an animal.

## 11. Model curriculum: Swordsmanship

```text
find old sword
→ use it badly / meet sentry wall
→ self-taught Swordsmanship begins at a low ceiling
→ exact sentry familiarity rises much faster than broad Swordsmanship
→ broad learning slows toward the self-taught plateau
→ identify need for instruction
→ earn Serah's training access
→ Footwork / safe-handling correction + guided practice
→ first Serah lesson raises Swordsmanship ceiling (implemented Slice 6: 25 → at least 50)
→ return to real practice; broad learning becomes productive again
→ sentry exact Mastery eventually reaches its independent finite cap
→ later, harder sources/challenges are required for further Swordsmanship
```

Serah raises learning potential and may provide ordinary progress for real guided drills. She does not instantly make the protagonist a swordsman, and practice performed while previously capped is not released as banked XP after the lesson.

## 12. Books are persistent learning sources, not XP consumables

Books/manuals should have access and interpretation requirements.

A useful pattern is:

```text
find or earn access to book
→ understand only basic material
→ prerequisite Skill/Knowledge makes a chapter legible
→ persistent study project reveals a principle
→ field demonstration proves understanding
→ ceiling/method/reveal state changes
→ later competence makes advanced chapters useful
```

The same book can therefore become more useful in later Acts without changing physically.

## 13. Magic remains a separate, harder Aptitude system

Magic should **not** use the mundane Skill curve as a replacement for the existing seven-school Aptitude system.

Current schools in `src/content/core.json`:

- Evocation;
- Glyphs;
- Magitek;
- Mana Control;
- Life;
- Mana Fusion;
- Transmutation.

The current Aptitude threshold is exponential:

```text
XP_next(level) = xpBase * xpGrowth^level
```

Current `src/content/balance.json` values:

```text
xpBase = 100
xpGrowth = 3
```

Current learning-source multipliers:

```text
instruction      2.5
dedicatedStudy   1.5
appliedUse       1.0
passiveExposure  0.25
```

This exponential structure is appropriate for magic. Later competence should become dramatically harder.

The longer story should make magic harder mainly through **access and curriculum gates**, not by simply inflating XP again.

A magical tier may require:

```text
aptitude XP threshold
AND specific lesson/spell/knowledge source
AND school/access milestone
AND prerequisite aptitude(s)
AND practical demonstration where appropriate
```

### Bellhollow foundations versus Act 2 formal schools

| School | Act 1 | Act 2 formal progression |
| --- | --- | --- |
| Evocation | Spark/basic practice | Ashcourt / approved equivalent |
| Glyphs | Sema: letters/simple wards | Glyph school / Scriptoria |
| Magitek | Poll: apprentice concepts | Brasswater Works |
| Mana Control | breathing/channeling foundations | Stillwater House |
| Life | Maren: practical foundations | Green Cloister |
| Transmutation | concept/early experimentation when discovered | Glass College |
| Mana Fusion | concept / very limited experimentation | Concordance or equivalent |

The current prototype can unlock Mana Fusion from Evocation 1 + Mana Control 1. In the long-arc design, that combination should at most reveal that deliberate fusion is possible. Formal Mana Fusion should require serious interdisciplinary competence and institutional access.

## 14. Act 2 — school-gated Skills

```text
Observation / Tracking + Mana Control
└── Arcane Tracking

Swordsmanship + Footwork + Evocation + Mana Control
└── Battlecasting

First Aid + Life
└── Magical Medicine

Tool Use + Mechanisms + Magitek
└── Arcane Instrumentation

Tool Use + Transmutation
└── Material Analysis

Research Practice
└── Archival Research

Research Practice + Glyphs + Life + Mana Control
└── Binding Analysis

Binding Analysis + Archival Research
+ Mana Fusion + Transmutation + advanced Glyphs
└── Ritual Systems Analysis
```

| Skill | Magical gate | Other prerequisite | Rate |
| --- | --- | --- | ---: |
| Research Practice | none | formal institution + real research problem | Slow 3.5 |
| Arcane Tracking | Mana Control | Tracking ~30 + mana-flow evidence | Difficult 2.0 |
| Battlecasting | Evocation + Mana Control | Footwork + Swordsmanship | Difficult 2.0 |
| Magical Medicine | Life | First Aid + treatment milestones | Difficult 2.0 |
| Arcane Instrumentation | Magitek | Tool Use + Mechanisms | Difficult 2.0 |
| Material Analysis | Transmutation | Tool Use + transformed-material evidence | Difficult 2.0 |
| Archival Research | none | Research Practice + archive access | Slow 3.5 |
| Binding Analysis | Glyphs + Life + Mana Control | Research Practice + Vane/anchor evidence | Exceptional 1.0 |
| Ritual Systems Analysis | advanced Glyphs + Mana Fusion + Transmutation | Binding Analysis + Archival Research | Exceptional 1.0 |

These advanced Skills should have little or no meaningful self-taught ceiling before their magical prerequisites exist. The protagonist cannot brute-force a discipline they lack the concepts to formulate.

## 15. Act 3 — synthesis Skills

```text
Archival Research
+ Glyphs + Magitek + Mana Control + Transmutation
└── Portal Archaeology

Tracking or Herbalism
+ Life + Mana Control
└── Ley Ecology

Research Practice
+ interdisciplinary magic
+ Arenthian language/cultural knowledge
+ exposure to Arenthian magical practice
└── Comparative Magic
```

| Skill | Rate | Role |
| --- | ---: | --- |
| Portal Archaeology | Exceptional 1.0 | turns ancient nodes into earned fast travel |
| Ley Ecology | Difficult 2.0 | reads ecological effects of mana leakage |
| Comparative Magic | Exceptional 1.0 | compares cultural models instead of treating human schools as universal law |

Portal Archaeology should require only schools that answer a real part of the portal problem. Do not require all seven schools merely to lengthen progression.

## 16. Language is persistent Knowledge, not one generic Skill number

Arenthian language should accumulate persistent components such as:

- vocabulary;
- grammar;
- pronunciation/listening;
- written forms;
- idioms;
- cultural concepts.

Memorized phrases can unlock Methods before fluency. Language/cultural knowledge later becomes a prerequisite for Comparative Magic and targeted research.

## 17. Skills and Knowledge reinterpret old areas

Content needs a conceptual distinction between:

```text
reveal condition
execution condition
```

Suggested states:

1. **Hidden** — the protagonist has no basis for conceiving the action/fact.
2. **Visible but not understood/actionable** — something is present, but capability is missing.
3. **Executable/interpretable** — required Skill + Knowledge + Method conditions are met.

### Hollow shrine example

- Act 1: weathered stones; some markings may be deliberate.
- basic Glyph knowledge: repeated marks are structured.
- formal Glyph grammar: the marks are instructions rather than prayer.
- Binding Analysis: the text describes maintaining a restraint.
- Portal Archaeology: part of the structure matches transporter addressing geometry.

The place did not change. The protagonist did.

The same rule should apply to Tracking, Herbalism, Swordsmanship, Magitek, Life, Mana Control, and language knowledge.

## 18. Availability by Act

| Act | Skill emphasis |
| --- | --- |
| Act 1 early | Observation, Foraging, First Aid, Tool Use |
| Act 1 middle | Tracking, Footwork, Swordsmanship, Herbalism, Woodcraft, Mechanisms, Stealth |
| Act 1 late | Wayfinding, Hunting, Field Dressing, Trapping |
| Act 2 early | Research Practice, Arcane Tracking, Battlecasting, Magical Medicine, Arcane Instrumentation, Material Analysis |
| Act 2 middle | Archival Research, Binding Analysis |
| Act 2 late | Ritual Systems Analysis |
| Act 3 early | Portal Archaeology |
| Act 3 middle | Ley Ecology, Arenthian language/cultural knowledge |
| Act 3 late | Comparative Magic |

## 19. Grind and dominant-strategy protections

The design fails if any of these becomes optimal:

- farm the tutorial sentry forever for general Swordsmanship;
- grind practice while Skill-capped to bank hidden XP for a later teacher unlock;
- reread one book forever for Skill;
- buy Skills from teachers as soon as gold permits;
- idle one safe practice action until an entire discipline is mastered;
- gain advanced magic without school/knowledge prerequisites;
- reveal the complete future tree at game start;
- require every magic school for every late-game synthesis;
- put all new Skill interactions only in new regions so old areas become obsolete.

Practice remains valuable while it exposes a real lesson or challenge. When it no longer does, learning value should collapse.

## 20. Existing-save semantic policy

Introducing general Skills must preserve what old progress **actually meant** rather than manufacture a new history for existing saves.

Canonical migration semantics:

- historical **task Mastery** remains exact/repeated execution familiarity; it does not convert into Skill competence;
- historical **group Mastery** remains broad execution familiarity; it does not convert into Skill competence merely because a group is named `combat`, `travel`, etc.;
- magical **Aptitude** remains the separate seven-school magical progression system; it is not converted into mundane Skills;
- existing **exploration/progress** remains Discovery/Knowledge and may make a newly introduced Skill/source immediately discoverable where appropriate, but does not grant arbitrary competence;
- existing **flags/accomplishments** may satisfy future factual demonstrations when they unambiguously prove the player already did the thing (for example, a recorded prior sentry victory), but they do not imply an invented Skill level.

Rule:

> Existing players keep every accomplishment they actually earned, but new general-Skill levels are not retroactively inferred from unrelated counters.

This avoids double-paying veteran saves while preserving genuine historical achievements.

## 21. Implementation-facing constraints

This document does not lock a schema, but later implementation must preserve:

- persistent Skill competence;
- persistent curriculum/access milestones;
- current ceiling per Skill or a ceiling derived from unlocked sources;
- content-driven Skill/Knowledge/Aptitude prerequisites;
- separate reveal and execution conditions where needed;
- authored learning chains/events in content rather than hard-coded story rules;
- old-save defaults and `repair()` behavior for persisted fields;
- validator support for Skill IDs, references, prerequisites, and circular dependency mistakes;
- Mastery remaining separate, including the shipped broad group layer as execution familiarity rather than Skill;
- literal finite effective-practice caps for authored exact Mastery where the design requires a true endpoint;
- no hidden Skill-XP banking beyond the current learning ceiling;
- magical Aptitude remaining separate.

The smallest implementation slice should prove one full Act 1 chain end-to-end, preferably **Tracking → Hunting** or **Footwork → Swordsmanship**, before the entire graph is authored.

## 22. Acceptance contract

A fresh player should be able to:

- encounter something they cannot yet understand;
- discover a relevant Skill through the world, not a complete menu;
- earn access to a believable source;
- practice across several loops;
- feel useful early improvement and a natural plateau without silently banking XP beyond it;
- receive instruction that raises future learning potential rather than simply buying completed levels;
- satisfy a real demonstration milestone;
- unlock a prerequisite-dependent Skill such as Hunting from Tracking;
- revisit an old place and gain new information/actions because their understanding changed;
- reach Act 2 and encounter Skills that could not meaningfully exist before formal magical education;
- distinguish Skill, exact/group Mastery, Knowledge, and Method in play;
- fully exhaust an exact encounter's useful Mastery while that encounter can still be physically repeated;
- see broad Skill practice from a solved encounter collapse when the Skill ceiling or challenge relevance makes it unproductive;
- experience magic as substantially harder because of exponential Aptitude growth, access, schools, prerequisites, research, and practice rather than because every magical action merely has a huge timer.
