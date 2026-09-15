# Loopbound Skills — Tree, Learning Math, and Act Gates

**Status:** Slice-4 foundation implemented in PR #42 pending final independent acceptance/merge; the applied-learning design below remains future Slice-5+ work.  
**Owner:** Agent 20 — Gameplay Mechanics & Balance.  
**Related:** `plan.md`, `docs/story/acts/act-01-the-hollow.md`, `act-02-the-schools-and-the-prison.md`, `act-03-arenthia-and-the-source-of-magic.md`.

## Current implementation boundary — Slice 4

The repository now has the formal mundane Skill foundation:

- minimal `SkillDef` content definitions with stable ID, display name, and description/domain;
- sparse persistent Skill competence stored on `PersistentProgress.progress`;
- safe zero defaults and repair/fail-closed behavior for missing or malformed competence;
- read-only `skillAtLeast` conditions;
- exactly one production Skill: `swordsmanship` / **Swordsmanship**.

That foundation is intentionally player-invisible and mechanically inert. There is currently **no** production Skill earning/practice path, Skill mutation effect, player-facing Skill/Learning UI, or Skill-based performance effect. Existing Mastery, magical Aptitude, historical progress, sentry content, and `rep_swordplay` do not seed or convert into Swordsmanship competence.

Everything below about applied practice, learning curves, self-taught plateaus, learning ceilings, teachers, curricula, challenge relevance, performance effects, Skill-based Methods, Survival interaction, and later Skill trees is **future Slice-5+ design**, not shipped Slice-4 behavior.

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
ΔS = (C - S) * (1 - exp(-R * H * Q * I / C))
S' = min(C, S + ΔS)
```

This keeps Skill growth intuitive:

- progress is faster when competence is far below the current ceiling;
- practice quality and challenge relevance matter;
- progress naturally slows near the current ceiling;
- the ceiling remains a real stop rather than a display label.

Recommended prototype rates:

| Rate class | R |
| --- | ---: |
| Slow | 0.30 |
| Standard | 0.45 |
| Fast | 0.65 |

Swordsmanship is intentionally a **Slow** Skill. Meaningful sword use can establish crude Swordsmanship once the protagonist understands what they are attempting; formal instruction is not required for the first point of competence. Serah/another credible teacher becomes important for getting beyond self-taught habits.

Example at a self-taught ceiling `C=20`, `R=0.30`, full challenge relevance and `I=1.0`:

| Effective practice | Skill |
| --- | ---: |
| 15 min | 1.5 |
| 1 hour | 5.2 |
| 4 hours | 13.4 |
| 12 hours | 19.5 |

Unguided dangerous fighting uses a lower prototype quality (`I≈0.75`). At full challenge relevance that is approximately `+0.5` Skill for 12 minutes of lived exposure, `+1.9` for 45 minutes, `+4.7` for 2 hours, and `+8.6` for 4 hours from a starting Skill of zero. A few sentry deaths therefore create visible broad learning without remotely making the protagonist an expert swordsman.

The first prototype uses the continuous equation above. If later balance testing shows that short actions need discrete minimum-learning quanta or hidden accumulation, Agent 20 should specify that separately rather than letting implementation invent it.

### Productive practice quality

Prototype general-Skill practice quality:

| Practice source | I |
| --- | ---: |
| Passive exposure / observation only | 0.00 |
| Routine use below challenge | 0.20 |
| Unguided dangerous use | 0.75 |
| Deliberate relevant practice | 1.00 |
| Competent guided instruction | 1.30 |
| Exceptional specialist instruction | 1.60 |

These multipliers are starting points, not guaranteed final balance constants.

### Challenge relevance

`Q` describes whether the action still presents meaningful transferable learning for the current Skill.

Prototype bands:

- `1.0` — genuinely difficult/new problem;
- `0.6` — still instructive but partly solved;
- `0.25` — routine repetition with little transferable learning;
- `0.0` — trivial/fully solved for general-Skill purposes.

Challenge relevance must not be inferred solely from exact Mastery. Content context, opponent difficulty, Method, equipment and current Skill may all matter. Agent 20 owns the eventual formula/authoring primitive.

## 4. Learning ceilings and plateaus

Every general Skill has a persistent **current learning ceiling**.

When `S` reaches the current ceiling `C`, related practice produces **zero additional broad Skill progress** until a better source raises that ceiling. Do not accumulate latent XP behind the cap. Otherwise the optimal strategy becomes grinding a solved action while capped and receiving an instant multi-tier jump after one later conversation.

Raising a ceiling does **not** directly increase `S`. It raises the space in which later practice can produce learning.

Teachers, schools, books and discoveries may:

- raise the current ceiling;
- improve practice quality;
- unlock more advanced practice opportunities;
- unlock Methods, Knowledge or demonstrations;
- reveal future learning sources.

They should not normally grant finished Skill levels directly.

If part of a lesson is real practice, that practice may produce ordinary Skill progress using the same learning equation at an appropriate `I` (prototype competent teacher `I=1.30`). This is not a flat XP purchase. Direct finished-level awards should be exceptional and justified by the fiction/mechanic rather than the default teacher contract.

## 5. Teacher/source model

A teacher is not a shop item. Access should arise through the world.

A credible learning source may require:

- knowing the teacher exists;
- reaching the region;
- social trust/reputation;
- payment or service;
- prerequisite Skill/Knowledge/Aptitude;
- a prior demonstration;
- the right loop timing;
- a discovered book/manual or school access.

The source then changes what the protagonist can learn, not what the player can purchase instantly.

Prototype curriculum source structure:

```text
skillId
requires
ceilingAfterInstruction
practiceQuality
unlocksMethods
unlocksKnowledge
repeatable?
```

The actual authoring primitive should remain generic and validated when implemented.

## 6. Sentry example: exact Mastery vs Swordsmanship

The bandit sentry is the canonical vertical-slice example.

The encounter should support distinct persistent layers:

1. **Knowledge** — tells, phases, habits, observed attacks.
2. **Exact Mastery** — familiarity with this exact sentry fight.
3. **Swordsmanship** — broad transferable technique.
4. **Methods** — sword fight, stealth bypass, magic, equipment-assisted options, etc.

Repeatedly fighting the sentry:

- teaches exact sentry Mastery rapidly until that exact endpoint is exhausted;
- may still give Swordsmanship practice only while the encounter remains challenge-relevant and the Skill is below its current learning ceiling;
- can reveal Knowledge when new attacks/tells are legitimately observed;
- must not become an infinite optimal general-Skill trainer after the encounter is trivialized.

The amount of sentry-specific knowledge is **independent of Swordsmanship**. Better Skill does not raise the exact-Mastery cap. It lets the protagonist exploit the same learned tells more effectively through better positioning, defence, techniques and Methods.

## 7. Skill learning-rate classes

Use broad rate classes rather than arbitrary per-Skill decimals unless balance testing demands exceptions.

### Slow

Physical or conceptual disciplines where transferable competence should take substantial repeated use.

Examples:

- Swordsmanship
- Archery
- Heavy Armour
- Ritual Theory

### Standard

Skills where focused practice and field use should create steady improvement.

Examples:

- Tracking
- Woodcraft
- First Aid
- Bartering
- Lockpicking

### Fast

Skills with narrower scope or high-quality feedback where learning can accelerate quickly.

Examples:

- local navigation conventions
- basic tool maintenance
- simple trade etiquette

Do not use Fast for a system that effectively becomes a one-loop purchase.

## 8. Proposed Act-1 mundane Skill set

The final number of Skills should remain small enough that each one changes routing or interpretation rather than merely filling a tree.

| Skill | Access / demonstration | Rate | First meaningful ceiling |
| --- | --- | ---: | ---: |
| Swordsmanship | dangerous sword use; later credible teacher | Slow | ~20 self-taught |
| Tracking | field signs + hunt/bandit evidence | Standard | ~25 self-taught |
| Woodcraft | repeated gathering/campcraft needs | Standard | ~30 self-taught |
| First Aid | injury need + healer/herbalist access | Standard | ~15 unguided, higher with teacher |
| Bartering | Bellhollow trade/social exposure | Standard | ~20 self-taught |
| Lockpicking | lock/tool discovery + practice hardware | Standard | ~10 unguided, higher with tutor/manual |

These ceilings are design targets for future implementation, not current shipped constants.

## 9. Hidden curriculum graph

The player should not receive a giant future-tech tree at the beginning.

Internally, content may have a dependency graph, but presentation is progressive.

Example internal graph:

```text
Tracking
  -> Hunting
  -> Monster Ecology

Woodcraft
  -> Trapping
  -> Field Engineering

First Aid
  -> Surgery
  -> Alchemical Treatment

Bartering
  -> Negotiation
  -> Court Etiquette

Swordsmanship
  -> advanced sword Methods
  -> magical weapon techniques (with relevant Aptitude)
```

The UI reveals only what the protagonist has discovered or has a believable reason to anticipate.

## 10. Books/manuals

Books should not be repeatable Skill-XP dispensers.

A book/manual can:

- reveal a Skill or technique;
- satisfy a Knowledge prerequisite;
- raise a learning ceiling;
- improve practice quality for a related practice source;
- unlock a new Method or curriculum step;
- explain a demonstration requirement.

Rereading the same source should normally produce no new broad Skill unless the fiction/content specifically gives a new interpretation after another prerequisite is met.

## 11. Teacher lesson contract

A teacher interaction should communicate:

1. why the current technique is limited;
2. what the protagonist now understands differently;
3. what kind of practice should follow;
4. what new potential/method has opened.

The result is renewed learning opportunity, not purchased XP.

A useful lesson outcome might be:

```text
+ Knowledge: "Keep the point on line"
Swordsmanship ceiling 20 -> 35
+ unlock deliberate drill action
+ unlock Method prerequisite marker
```

Current Swordsmanship remains unchanged until later practice.

## 12. Demonstrations

Competence should sometimes require proof, not only a number.

Examples:

- win a duel with a qualifying Method;
- stabilize a serious wound;
- track prey across multiple terrain types;
- craft a field shelter under pressure;
- negotiate a specific trade outcome;
- solve a lock without destroying it.

Demonstrations are persistent curriculum facts. They prevent pure low-risk grinding from substituting for meaningful application.

## 13. Knowledge/Skill/Aptitude prerequisites

A curriculum step can require several independent prerequisites.

Example:

```text
Advanced Warding
requires:
  Knowledge: glyph grammar
  Skill: Ritual Theory >= 25
  Aptitude: Abjuration >= 3
  Demonstration: stabilize a ward under load
```

This does not merge magical Aptitude into mundane Skill. It combines separate systems at a content gate.

## 14. Act 2 — school-gated Skills

Act 2 can introduce Skills that only become meaningful once magical education exists.

Examples:

| Skill | Magical gate | Other prerequisite | Rate |
| --- | --- | --- | ---: |
| Ritual Theory | school access + relevant Aptitude | glyph Knowledge | Slow |
| Mana Instrumentation | Divination/Aether concepts | tool access | Standard |
| Magical Herbcraft | Life Aptitude | Woodcraft/First Aid | Standard |
| Enchanted Smithing | Evocation/Abjuration concepts | Crafting domain Skill | Slow |
| Runic Engineering | Abjuration/Transmutation concepts | Ritual Theory | Slow |

These advanced Skills should have little or no meaningful self-taught ceiling before their magical prerequisites exist. The protagonist cannot brute-force a discipline they lack the concepts to formulate.

## 15. Act 3 — synthesis Skills

Act 3 should reward combinations of prior mundane Skill, Knowledge and magic rather than replacing them.

Examples:

| Skill | Rate | Role |
| --- | ---: | --- |
| Ley Surveying | Slow | combine map knowledge + magical sensing |
| Arcane Logistics | Standard | move people/material through magical constraints |
| Dimensional Navigation | Slow | traverse unstable spaces |
| Ritual Command | Slow | coordinate multi-person high-stakes magic |

## 16. Language is persistent Knowledge, not one generic Skill number

Languages should not normally be represented as a single 0–100 Skill.

Instead use persistent Knowledge milestones such as:

- recognizes script;
- basic spoken comprehension;
- working vocabulary;
- ritual vocabulary;
- fluent reading;
- dialect/cultural context.

A language-learning activity may still use curriculum structure, but the player-facing result is remembered Knowledge capability rather than “Language Skill 63.”

## 17. Skills and Knowledge reinterpret old areas

Old locations should gain new meaning when later competence exists.

A mature location can have layered interpretation:

1. **Discovered** — the thing exists.
2. **Observed** — the protagonist has seen enough to record facts.
3. **Interpretable** — required Knowledge/Aptitude exists.
4. **Executable/interpretable** — required Skill + Knowledge + Method conditions are met.
5. **Optimized** — exact Mastery makes this known solution efficient.

Examples:

- a track seen in the Hollow becomes meaningful after Tracking;
- herbs become medically relevant after First Aid/Life concepts;
- a crude lock becomes a shortcut after Lockpicking;
- sentry posture becomes tactically useful after Swordsmanship Knowledge/Skill;
- old glyphs gain deeper meaning after school training.

This is a core reason to revisit old areas.

## 18. Act emphasis

| Act | Skill emphasis |
| --- | --- |
| Act 1 | basic mundane survival/field/trade/combat competence |
| Act 2 | formal magical education unlocks advanced hybrid disciplines |
| Act 3 | synthesis across Skills, Knowledge, Aptitudes and route mastery |

The intent is not to replace prior Skills every Act. Later Acts should combine and reinterpret them.

## 19. Anti-grind rules

Do not:

- grind practice while Skill-capped to bank hidden XP for a later teacher unlock;
- reread one book forever for Skill;
- buy Skills from teachers as soon as gold permits;
- infer general Skill solely from broad Mastery;
- keep a trivial solved encounter as an optimal broad-Skill source forever;
- reveal a giant undiscovered future Skill tree in the UI;
- put all new Skill interactions only in new regions so old areas become obsolete.

## 20. Old-save migration rule

Introducing general Skills must preserve what old progress **actually meant** rather than manufacture a new history for existing saves.

- historical **task Mastery** remains exact/repeated execution familiarity; it does not convert into Skill competence;
- historical **group Mastery** remains broad execution familiarity; it does not convert into Skill competence merely because a group is named `combat`, `travel`, etc.;
- magical **Aptitude** remains the separate seven-school magical progression system; it is not converted into mundane Skills;
- existing **exploration/progress** remains Discovery/Knowledge and may make a newly introduced Skill/source immediately discoverable where appropriate, but does not grant arbitrary competence;
- existing **flags/accomplishments** may satisfy future factual demonstrations when they unambiguously prove the player already did the thing (for example, a recorded prior sentry victory), but they do not imply an invented Skill level.

Canonical migration principle:

> Existing players keep every accomplishment they actually earned, but new general-Skill levels are not retroactively inferred from unrelated counters.

## 21. Implementation requirements for the future Skill system

When the full learning system is implemented, it requires:

- stable Skill IDs;
- persistent Skill competence;
- current ceiling per Skill or a ceiling derived from unlocked sources;
- content-driven Skill/Knowledge/Aptitude prerequisites;
- persistent demonstration/curriculum milestones;
- challenge relevance and practice quality;
- a generic practice/learning application path;
- validator support for Skill IDs, references, prerequisites, and circular dependency mistakes;
- Mastery remaining separate, including the shipped broad group layer as execution familiarity rather than Skill;
- no hidden Skill-XP banking beyond the current learning ceiling;
- authoring support for sources/teachers/books/Methods as content, not story-ID engine conditionals.

## 22. Acceptance scenarios for later Skill slices

The full system should eventually prove that the player can:

- discover a relevant Skill through the world, not a complete menu;
- learn slowly through meaningful practice;
- plateau when self-teaching stops being productive;
- find a believable source that raises future learning potential without directly granting levels;
- practice again and continue improving;
- carry general competence into a new problem with zero exact Mastery;
- unlock a prerequisite-dependent Skill such as Hunting from Tracking;
- reach Act 2 and encounter Skills that could not meaningfully exist before formal magical education;
- distinguish Skill, exact/group Mastery, Knowledge, and Method in play;
- retain progress across death while loop-local resources reset;
- see broad Skill practice from a solved encounter collapse when the Skill ceiling or challenge relevance makes it unproductive;
- preserve old-save achievements without silently converting historical Mastery/Aptitude into Skill competence.
