# Loopbound Skills — Tree, Learning Math, and Act Gates

**Status:** gameplay design contract for PR #33; not implemented.  
**Owner:** Agent 20 — Gameplay Mechanics & Balance.  
**Related:** `plan.md`, `docs/story/acts/act-01-the-hollow.md`, `act-02-the-schools-and-the-prison.md`, `act-03-arenthia-and-the-source-of-magic.md`.

Formal mundane Skills do not exist in the current game yet. Existing **Mastery** and magical **Aptitude** are real systems and must remain separate.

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
- **Mastery** — fast, narrow familiarity with one exact action/route/encounter.
- **Method** — one particular solution or technique.

Example:

- Discovery: there is a west sentry.
- Knowledge: he pauses after his second sweep.
- Skill: Swordsmanship.
- Mastery: familiarity with this exact sentry fight.
- Method: counter his overcommit, sneak around him, or cast a spell.

Guarding, countering, disarming, ripostes, and similar techniques should normally be Methods unlocked by Skill + Knowledge + milestones, not separate full Skills.

## 3. General Skill learning curve

General Skills use a saturating curve toward a **current learning ceiling**.

Let:

- `S` = current competence, 0–100;
- `C` = current learning ceiling, 0–100;
- `R` = base learning rate in skill-points per effective in-loop hour;
- `H` = effective practice time in hours;
- `Q` = challenge relevance, 0–1;
- `I` = instruction/practice quality multiplier.

Proposed update:

```text
S_new = C - (C - S) * exp(-(R * Q * I * H) / C)
```

Equivalent instantaneous rate:

```text
dS/dH = R * Q * I * (1 - S/C)
```

This gives rapid early learning and naturally diminishing returns near the current ceiling.

### Prototype self-taught Swordsmanship

With `S=0`, `C=25`, `R=6`, `Q=1`, `I=1`:

| Effective practice | Skill |
| ---: | ---: |
| 1 h | ~5.3 |
| 2 h | ~9.5 |
| 4 h | ~15.4 |
| 8 h | ~21.3 |
| 12 h | ~23.6 |
| 20 h | ~24.8 |

The player improves visibly at first, then reaches the point where repeating the same mistakes teaches almost nothing.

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

A teacher raising `C=25` to `C=55` does **not** move `S`. Practice simply becomes productive again.

## 5. Trivial practice stops teaching

Use challenge relevance so weak enemies and easy actions eventually stop being useful training:

```text
Q = 1 / (1 + exp((S - D) / W))
```

- `D` = learning difficulty of the action/encounter;
- `W` = width of the useful challenge band.

Prototype west-sentry broad Swordsmanship values:

```text
D = 30
W = 6
```

| Swordsmanship | sentry `Q` |
| ---: | ---: |
| 0 | ~0.99 |
| 15 | ~0.92 |
| 25 | ~0.70 |
| 30 | 0.50 |
| 40 | ~0.16 |
| 50 | ~0.03 |
| 60 | <0.01 |

The sentry remains a physical obstacle but eventually stops being a useful combat teacher. Exact sentry Mastery also needs a true finite cap.

## 6. Skill learning-rate classes

| Class | Prototype `R` | Use |
| --- | ---: | --- |
| Fast | 7.0/h | obvious practical fundamentals |
| Standard | 5.0/h | ordinary trainable competence |
| Slow | 3.5/h | technical/judgement-heavy |
| Difficult | 2.0/h | advanced/interdisciplinary |
| Exceptional | 1.0/h | late-game synthesis |

Prerequisites and ceiling access matter at least as much as raw `R`.

## 7. Hidden prerequisite graph

The complete tree is an authoring structure. The player should only see branches they have enough context to conceive of.

Suggested player-facing states:

```text
Unknown → Suspected → Available to pursue → Learning → Practiced → Plateaued
```

Do not show Act 3 Portal Archaeology as a greyed-out node during Act 1.

## 8. Act 1 — practical foundations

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
| Swordsmanship | Footwork + safe handling + combat practice | Slow 3.5 | 25 self / 55 Serah |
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

## 9. Model curriculum: Tracking → Hunting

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

## 10. Model curriculum: Swordsmanship

```text
find old sword
→ use it badly / meet sentry wall
→ identify need for instruction
→ earn Serah's training access
→ Footwork drills
→ safe-handling demonstration
→ Swordsmanship curriculum
→ practice in real encounters
→ plateau
→ better correction / later sources
```

Serah raises learning potential. She does not instantly make the protagonist a swordsman.

## 11. Books are persistent learning sources, not XP consumables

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

## 12. Magic remains a separate, harder Aptitude system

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

## 13. Act 2 — school-gated Skills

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

## 14. Act 3 — synthesis Skills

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

## 15. Language is persistent Knowledge, not one generic Skill number

Arenthian language should accumulate persistent components such as:

- vocabulary;
- grammar;
- pronunciation/listening;
- written forms;
- idioms;
- cultural concepts.

Memorized phrases can unlock Methods before fluency. Language/cultural knowledge later becomes a prerequisite for Comparative Magic and targeted research.

## 16. Skills and Knowledge reinterpret old areas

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

## 17. Availability by Act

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

## 18. Grind and dominant-strategy protections

The design fails if any of these becomes optimal:

- farm the tutorial sentry forever for general Swordsmanship;
- reread one book forever for Skill;
- buy Skills from teachers as soon as gold permits;
- idle one safe practice action until an entire discipline is mastered;
- gain advanced magic without school/knowledge prerequisites;
- reveal the complete future tree at game start;
- require every magic school for every late-game synthesis;
- put all new Skill interactions only in new regions so old areas become obsolete.

Practice remains valuable while it exposes a real lesson or challenge. When it no longer does, learning value should collapse.

## 19. Implementation-facing constraints

This document does not lock a schema, but later implementation must preserve:

- persistent Skill competence;
- persistent curriculum/access milestones;
- current ceiling per Skill or a ceiling derived from unlocked sources;
- content-driven Skill/Knowledge/Aptitude prerequisites;
- separate reveal and execution conditions where needed;
- authored learning chains/events in content rather than hard-coded story rules;
- old-save defaults and `repair()` behavior for persisted fields;
- validator support for Skill IDs, references, prerequisites, and circular dependency mistakes;
- Mastery remaining separate;
- magical Aptitude remaining separate.

The smallest implementation slice should prove one full Act 1 chain end-to-end, preferably **Tracking → Hunting** or **Footwork → Swordsmanship**, before the entire graph is authored.

## 20. Acceptance contract

A fresh player should be able to:

- encounter something they cannot yet understand;
- discover a relevant Skill through the world, not a complete menu;
- earn access to a believable source;
- practice across several loops;
- feel fast early improvement and a natural plateau;
- satisfy a real demonstration milestone;
- unlock a prerequisite-dependent Skill such as Hunting from Tracking;
- revisit an old place and gain new information/actions because their understanding changed;
- reach Act 2 and encounter Skills that could not meaningfully exist before formal magical education;
- distinguish Skill, exact Mastery, Knowledge, and Method in play;
- experience magic as substantially harder because of exponential Aptitude growth, access, schools, prerequisites, research, and practice rather than because every magical action merely has a huge timer.
