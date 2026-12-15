# Loopbound Magic — Schools, Lifetimes of Study, and Looper Training

**Status:** Act I rules are implemented below. The later schools and training model remain design contracts.

**Owners:** Agent 20 owns mechanics/balance; Agent 10 owns story/worldbuilding details and final school texture.  
**Related:** `plan.md`, `docs/gameplay/skill.md`, `docs/gameplay/survival.md`, and `docs/story/acts/act-02-the-schools-and-the-prison.md`.

Magic should feel fundamentally different from ordinary skill acquisition.

> **An ordinary mage can spend an entire lifetime becoming excellent in one school. The protagonist uses the time loop, repeated death, and accumulated memory to do something ordinary human education considers impossible: learn them all.**

The protagonist reaches Act 2 still physically about fourteen, nearing fifteen. Their subjective experience can already be far greater than their appearance suggests, but every school initially sees a child asking to enter institutions built around dangerous disciplines that normally take decades to learn.

## Act I rules

Magic is rare enough that someone in Bellhollow can know which doors to knock
on without ever seeing a working. Talent helps a person notice or shape a
current. It takes a learned form, practice, and restraint to survive using it.
Most people who tried a novice's improvised working would have only one chance.
The protagonist can return with a memory of the moment the working turned.

- **Finding and reading.** A credible lead, a useful service, or an actual
  demonstration can earn a look at a hidden source. Money buys ordinary
  supplies and services. A formula or lesson never comes with the purchase
  of a seat in Bellhollow. Reading can teach a mark and why it matters.
  Applied work or earned instruction opens practical use.
- **Making an attempt.** Watching and reading leave clues. Running current
  through an exercise can leave strain in the person attempting it. Several
  small workings can add up to fatal recoil. The character notices the
  physical signs before they understand them. Let the prose and the
  sensation hint convey danger. Never display the hidden strain or fatal cutoff.
- **Practising a known form.** The Schools screen runs practical exercises
  for a base fifteen in-game minutes each. Once the protagonist recognizes Magic
  Sense, competence shortens each exercise. The release settles strain first,
  then awards Aptitude for a survived exercise. A half-finished exercise
  can resume in the same body after a pause or save. Background time cannot
  execute a hazardous working. Ordinary death, a forced interruption or a
  catastrophe at the release takes priority over its rewards.
- **Learning from recoil.** The first fatal working leaves a concrete
  memory. Repeated magical deaths sharpen perception and eventually let
  the protagonist name Magic Sense. Practice and a demonstrably trained
  sense reduce the strain of exercises. Grounding it through a known outlet
  costs world time. Waiting or travelling leaves the charge in the body.
  The current, the unfinished exercise, and the body all reset together.
- **Trying a field route again.** A character can keep their search coverage,
  witnessed mistakes, diagrams, formulae and learnt technique from one
  attempt to the next. A root, prepared fitting, gate or completed treatment
  must physically exist to use it. Give the player a real replacement or
  recovery step when one is possible. If someone leaves or an irreversible
  event happens, identify the physical reason to return earlier, and make
  the remaining time useful where the character can still investigate.

For Act I balancing, an inexperienced exercise contributes 30 strain
against the fatal threshold at 100. Each school tier reduces the exercise
by three, to a reduction of at most twelve. Practiced Magic Sense reduces
it by six more. These are internal authoring values. A first guided field
working should leave a consequential charge, and an unsafe variation should
put an already strained character in immediate danger. Applied spells,
travel, and the ritual deadlines keep their separately authored rules.

## 1. Keep magical Aptitude separate from general Skills

Loopbound already has seven magical Aptitudes:

- Evocation;
- Glyphs;
- Magitek;
- Mana Control;
- Life;
- Mana Fusion;
- Transmutation.

These remain their own progression domain. Do not convert them into ordinary entries in the general Skill curve.

General Skills can require magical Aptitudes. Magical Aptitudes can require Skills, Knowledge, school access, lessons, demonstrations, and other Aptitudes.

Examples:

- Swordsmanship + Evocation + Mana Control can unlock Battlecasting;
- First Aid + Life can unlock Magical Medicine;
- Tracking + Mana Control can unlock Arcane Tracking;
- Magitek + Mechanisms can unlock Arcane Instrumentation;
- several formal schools together can make ancient Glyph work intelligible.

## 2. Conventional magical education takes years or decades

Safe magical practice is intentionally slow because ordinary magical institutions optimize for one overriding constraint:

> **The student must survive long enough to become a mage.**

A normal student learns safe mana capacity, correct posture, channel discipline, theory, controlled exercises, emergency release, and only then increasingly dangerous applications.

A serious practitioner commonly devotes most of a lifetime to one school. Cross-school competence exists, but deep mastery of many schools should be extraordinarily rare because human time is finite.

This is not merely flavor. The progression model should make safe advanced study far too slow to solve the catastrophe within the protagonist's available loop horizon.

## 3. Existing exponential Aptitude math is the foundation

Current Aptitude progression uses:

```text
XP_next(level) = xpBase × xpGrowth^level
```

with the current balance baseline:

```text
xpBase = 100
xpGrowth = 3
```

Current learning-source multipliers are:

```text
instruction      2.5
dedicatedStudy   1.5
appliedUse       1.0
passiveExposure  0.25
```

The exponential threshold is directionally appropriate for magic: later competence becomes dramatically harder.

However, advanced magic should not be difficult only because the XP number is large. Progress must also require:

- finding the relevant school/source;
- surviving the route there;
- earning admission;
- satisfying prerequisite Skills/Aptitudes/Knowledge;
- completing persistent curriculum events;
- performing practical demonstrations;
- learning spells/techniques/concepts that make the next tier possible;
- dangerous practice where the protagonist exploits the loop.

## 4. The safe path and the looper path are not equivalent builds

The ordinary safe path is the path every responsible school teaches.

It is intentionally measured in years and decades.

The protagonist does not have decades of forward-moving world time. At the first formal school, an old mage eventually realizes that the protagonist is caught in a time loop and reaches the critical conclusion:

> The protagonist can attempt exercises no sane teacher would permit, because fatal physical failure resets while remembered experience survives.

This becomes the defining educational break of Act 2.

The exact old mage's identity, personality, dialogue, and moral response are Story-owned. Mechanically, the character must provide a repeatable **proof route**: after the first successful revelation, the protagonist can increasingly quickly convince the reset mage in later loops that the loop is real.

The mage does not simply grant levels. They reveal a radically different curriculum.

## 5. Looper training weaponizes death

Dangerous magical practice deliberately operates above the protagonist's currently safe capacity.

Let:

```text
L = attempted magical load / currently safe magical load
```

- `L <= 1` represents conventional controlled practice;
- `L > 1` represents overloading, unstable flow, or otherwise unsafe practice.

A useful prototype for dangerous-practice learning is:

```text
DangerLearningMultiplier = L^3
```

so:

| Relative load | Prototype learning multiplier |
| ---: | ---: |
| 1.0× | 1.0× |
| 1.25× | ~2.0× |
| 1.5× | ~3.4× |
| 2.0× | 8× |
| 2.5× | ~15.6× |
| 3.0× | 27× |

This is a starting shape, not final tuning.

Risk must grow at least as quickly as learning and usually faster. The player should never get a mathematically obvious free optimum of "always select maximum overload."

Danger can increase:

- Health damage rate;
- instability chance;
- catastrophic-failure severity;
- resource/mana loss;
- number of interacting failure modes;
- chance of immediate death before meaningful exposure.

A dangerous attempt that kills the protagonist instantly without exposing anything new may teach less than a lower load they can survive long enough to understand.

## 6. Death is not magical XP by itself

The protagonist does **not** learn because dying awards points.

They learn because the attempt exposed a state, failure mode, timing, sensation, or relationship they can remember.

Pattern:

```text
attempt unstable channel
→ feel compression before collapse
→ die
→ remember the warning sign
→ compensate next loop
→ reach a later failure state
→ learn again
→ eventually stabilize what was once fatal
```

Meaningful magical learning can therefore depend on:

```text
BaseXP × SourceQuality × DangerLearning × Novelty × Exposure
```

where Novelty and Exposure use the same anti-suicide principles as Survival.

Repeating an already-understood explosion forever should stop being useful.

## 7. The lethal frontier moves outward

The desired progression is:

```text
2× safe load → instant death
→ 2× safe load → recognize instability
→ 2× safe load → survive but badly injured
→ 2× safe load → controlled
→ attempt 2.5×
→ attempt 3×
```

What killed the protagonist yesterday eventually becomes routine.

This mirrors the west sentry tutorial at a much larger scale: Act 1 teaches the player that death can improve execution; Act 2 teaches them to deliberately use death as an experimental resource.

## 8. Reaching a school is itself a multi-loop project

A school must never function as a map pin followed by a trainer menu.

For each formal school, progression should include two distinct chains:

### Discovery / approach chain

Possible components:

- hear that the institution exists;
- identify where it actually is;
- obtain a route clue, map, contact, or transport method;
- traverse a long and dangerous route;
- understand local schedules or access windows;
- survive authored hazards, traps, wards, monsters, terrain, or social barriers;
- discover the actual entrance or safe approach;
- optimize that journey across loops.

### Admission chain

Possible components:

- prove prerequisite Aptitude/Skill;
- acquire a sponsor or reference;
- solve an institution-specific test;
- perform service/work;
- demonstrate restraint or competence;
- provide evidence of serious purpose;
- overcome distrust of a fourteen-year-old applicant;
- prove the applicant is not merely performing tricks or repeating stolen answers;
- eventually convince a suitable teacher that exceptional instruction is justified.

School access itself is persistent Knowledge/progression even though doors, people, schedules, and physical tests reset each loop.

## 9. Age is a real admission problem

The protagonist is about fourteen and nearing fifteen when formal school progression becomes central.

Faculty should react accordingly.

A child arriving with implausible technical knowledge should not automatically be celebrated as a prodigy. Plausible responses include:

- refusal for safety reasons;
- assumption that an adult coached the answers;
- suspicion of stolen work;
- legal/institutional age restrictions;
- demands for a guardian/sponsor;
- simplified entrance material that the protagonist must bypass or prove beneath them;
- concern that the protagonist lacks years of foundational physical conditioning;
- ethical refusal to expose a child to dangerous practice.

The protagonist's persistent Knowledge turns these barriers into social/admission routes. They learn what evidence convinces which faculty member and what demonstration cannot plausibly be faked.

The first old mage's recognition of the loop is important precisely because it explains the otherwise impossible mismatch between the protagonist's body and accumulated expertise.

## 10. School hazards and traps test the school's values

Each school route should contain hazards/trials that make thematic sense. Do not build seven arbitrary dungeon gauntlets merely because "schools need traps."

The exact fiction remains provisional until Story approves it, but the gameplay contract is that finding and entering a school is a substantial persistent multi-loop challenge.

Hazards can include:

- ancient or institutional wards;
- deliberate entrance trials;
- environmental danger around the school;
- old defensive traps;
- navigation puzzles;
- magical instability;
- creatures adapted to the local mana environment;
- social traps/tests where the wrong assumption closes access;
- practical demonstrations that can injure or kill an unprepared applicant.

Learning the safe route through a school's defenses should itself become Mastery/Knowledge and eventually compress dramatically.

# 11. Mana Control — Stillwater House (provisional)

**Narrative purpose:** learn that magical power without control is self-harm.  
**Long-form role:** foundation for safely or deliberately unsafely manipulating mana; natural candidate for the first formal school and the old mage who understands the loop.  
**Difficulty:** Hard.

### Discovery and approach

The school should be difficult to locate without understanding mana-flow clues, old references, or a trusted contact. Its reservoir/spring environment makes the route itself a lesson in flow.

Potential hazards/trials:

- water/reservoir crossings where wasteful channeling creates danger;
- pressure wards that punish uncontrolled output;
- routes visible only when the protagonist recognizes current/flow patterns;
- sections where brute magical force makes the problem worse.

### Admission

The institution distrusts uncontrolled self-taught channelers. Raw output should count against an applicant who cannot demonstrate restraint.

The fourteen-year-old protagonist may be dismissed until they can demonstrate impossible precision, repeated knowledge, or a proof route that convinces the old mage something extraordinary is happening.

### Looper curriculum

Mana Control is where the protagonist learns the lethal-training principle most explicitly:

- overchannel;
- recognize instability;
- attempt emergency venting;
- survive longer;
- learn internal flow;
- move the safe boundary outward.

Failure modes can include internal mana burns, collapse, pressure rupture, uncontrolled discharge, and explosion.

### Unlock relationships

Formal Mana Control can gate or support:

- Arcane Tracking;
- Battlecasting;
- Binding Analysis;
- portal-flow analysis;
- safe use of later schools;
- increasingly dangerous looper training itself.

# 12. Evocation — Ashcourt (provisional)

**Narrative purpose:** controlled release of magical energy; demonstrate that "throwing fire" hides years of safety discipline.  
**Difficulty:** Hard.

### Discovery and approach

Ashcourt's remote high-ground location should demand travel planning and survive wind/exposure/warded approach hazards.

Potential trials:

- wind-cut paths that make uncontrolled release dangerous;
- heat/blast wards;
- range-safety corridors where bad timing causes backlash;
- territorial magical creatures drawn to discharged energy.

### Admission

Raw Aptitude is insufficient. The school can require:

- Mana Control foundation or safety certification;
- sponsorship;
- demonstration of controlled release;
- proof that the child applicant understands collateral danger.

### Looper curriculum

Dangerous Evocation practice can teach through:

- backblast;
- uncontrolled release;
- heat/shock trauma;
- mistimed shaping;
- reflected or redirected energy;
- deliberately larger releases than conventional students would attempt.

### Unlock relationships

Formal Evocation can support:

- Battlecasting;
- destructive/clearing Methods;
- monster-specific solutions;
- later portal/ritual experiments only where direct energy is actually relevant.

# 13. Life — Green Cloister (provisional)

**Narrative purpose:** understand living systems, healing, growth, biological binding, and the danger of treating "Life" as automatically gentle.  
**Difficulty:** Hard and ethically constrained.

### Discovery and approach

The Cloister should be embedded in real medical/agricultural work rather than isolated as a spell academy.

Potential approach barriers:

- service requirements;
- routes through disease/blight/unsafe natural environments;
- protected gardens containing dangerous species;
- biological wards/trials that punish careless intervention.

### Admission

Access can require:

- Maren's sponsorship;
- First Aid competence;
- service to real patients;
- demonstrating restraint and consent around vulnerable people;
- proof that the young applicant understands that experimentation on others is unacceptable.

### Looper curriculum

The protagonist may use their own resetting body for experiments ordinary Life teachers would never permit.

Failures can include:

- uncontrolled growth;
- incorrect tissue repair;
- shock;
- sealing poison/injury inside the body;
- systemic failure;
- lethal feedback.

Risky self-experimentation must never imply that experimenting lethally on other resetting/non-resetting people is equally acceptable.

### Unlock relationships

Formal Life can support:

- Magical Medicine;
- Living Binding Analysis;
- understanding Wren/Kestrel's anchor state;
- Ley Ecology;
- advanced recovery Methods.

# 14. Magitek — Brasswater Works (provisional)

**Narrative purpose:** measurement, magical engineering, instruments, mechanisms, and repeatable failure analysis.  
**Difficulty:** Hard, strongly dependent on practical prerequisites.

### Discovery and approach

The Works should be geographically embedded in machinery, canals, mills, and industrial hazards.

Potential trials:

- mechanical access systems;
- canal/lock timing;
- energized machinery;
- old devices built around misunderstood ancient structures;
- trap-like maintenance systems where practical Tool/Mechanism knowledge matters.

### Admission

The school may dismiss a child with village tinkering until the protagonist can present:

- Poll's work/portfolio;
- a repaired mechanism;
- reliable measurements;
- a prototype;
- evidence that they understand failure instead of hiding it.

### Looper curriculum

Dangerous Magitek training can involve:

- mana feedback;
- exploding capacitors/storage devices;
- mechanical failure;
- shrapnel/heat;
- runaway powered mechanisms;
- deliberate testing beyond rated limits.

Because the protagonist remembers each failure, destructive testing becomes an extraordinary learning accelerator—but costs loop time, components, and Health/death.

### Unlock relationships

Formal Magitek supports:

- Arcane Instrumentation;
- portal diagnostics;
- ritual measurement;
- advanced tools and alternate Methods.

# 15. Transmutation — Glass College (provisional)

**Narrative purpose:** controlled changes of matter/state; force the protagonist to account for what a transformation truly changes and where waste/energy goes.  
**Difficulty:** Hard.

### Discovery and approach

The school's furnaces/glass/ceramic environment should make heat and material behavior part of the route.

Potential trials:

- heat zones;
- fragile/altered structures;
- material-state puzzles;
- old failed transmutations that act as hazards;
- paths that become safe only after understanding what can and cannot be transformed.

### Admission

Barriers can include:

- expensive materials;
- strict lab discipline;
- accounting exercises;
- proving Tool Use/material understanding;
- demonstrating that the applicant will not treat transformation as consequence-free magic.

### Looper curriculum

Failures can include:

- toxic products;
- thermal runaway;
- unstable phases;
- structural collapse;
- transforming unintended material;
- incomplete reversals.

### Unlock relationships

Formal Transmutation supports:

- Material Analysis;
- Ritual Systems Analysis;
- portal material-state understanding;
- advanced crafting/solution Methods.

# 16. Mana Fusion — The Concordance (provisional)

**Narrative purpose:** combine multiple magical systems without assuming their interactions are additive or safe.  
**Difficulty:** Very Hard; not a beginner school.

### Discovery and approach

The Concordance should not be meaningfully accessible until the protagonist has real competence in multiple schools.

Potential trials:

- a route/ward that reacts differently to different schools;
- multi-stage mechanisms requiring more than one magical perspective;
- hazards where using the correct single-school answer at the wrong time creates conflict;
- access geometry that becomes legible only after repeated interdisciplinary discoveries.

### Admission

No amount of gold should replace prerequisites.

Admission should require demonstrated competence in multiple schools and the ability to explain interactions rather than merely cast separate spells.

The current prototype rule that can unlock Mana Fusion from low Evocation + Mana Control should eventually become only a **discovery that fusion is possible**, not formal competence.

### Looper curriculum

Fusion failures can be especially lethal:

- resonance cascades;
- mutually amplifying spells;
- incompatible flows;
- delayed instability;
- one school masking failure in another.

This is where the player's habit of learning from death becomes genuinely alarming even to veteran mages.

### Unlock relationships

Formal Mana Fusion supports:

- Ritual Systems Analysis;
- high-level interdisciplinary magic;
- Comparative Magic;
- later seal/portal work where interacting systems genuinely require it.

# 17. Glyphs — The Scriptoria (provisional)

**Narrative purpose:** magical language, structure, law, mathematics, architecture, history, and persistent instructions.  
**Difficulty:** Exceptional; deliberately near the end of Act 2's main progression.

### Discovery and approach

The Scriptoria should be hard to reach both geographically and intellectually.

Potential trials:

- routes described only in old notation;
- wards that execute literal written rules;
- inscriptions whose safe interpretation requires prior school knowledge;
- logic/orientation traps where superficially recognizing a symbol is dangerous;
- archive/navigation barriers that cannot be brute-forced by generic reading.

### Admission

The protagonist should face the strongest age/credibility barrier here.

Admission can require:

- references from multiple institutions;
- formal foundations in other schools;
- proof of serious research purpose;
- ability to distinguish symbol recognition from grammar;
- a demonstration using evidence from Vane/the Hollow rather than rote entrance answers.

### Looper curriculum

Glyph danger is often delayed and exact rather than explosive in the Evocation sense.

Failure can include:

- a malformed instruction executing precisely as written;
- persistent wards storing an incorrect relation;
- orientation/reference mistakes;
- dangerous recursion;
- bindings that fail only after activation.

The protagonist can exploit resets to test hypotheses no archivist would responsibly activate without years of proof—but each test still requires understanding, setup, and often lethal consequences.

### Unlock relationships

Formal Glyph competence supports:

- Binding Analysis;
- Ritual Systems Analysis;
- seal reinforcement;
- Portal Archaeology;
- reinterpretation of Hollow shrine stones, tower inscriptions, and ancient infrastructure.

# 18. Schools are not a fixed A → B → C checklist

The seven schools should interlock as a graph.

Some paths may be strongly recommended, but the player should have room to choose which institution to tackle next based on:

- discovered routes;
- available sponsors;
- current Skills;
- which magical prerequisite they need;
- which problem they are trying to solve;
- which school journey they have already optimized.

Hard prerequisites should exist only when fiction/mechanics justify them.

Examples:

- Mana Control before high-risk Evocation is a plausible safety gate;
- Life + Glyphs + Mana Control before Binding Analysis is a conceptual gate;
- several schools before Mana Fusion is fundamental to the discipline;
- broad foundations before advanced Glyph work are needed because ancient grammar references concepts from other schools.

Do not require all seven schools for every major late-Act-2 action merely to lengthen progression.

# 19. School progression is persistent even though the institutions reset

Faculty, doors, schedules, physical exams, and school-world state reset each loop.

The protagonist retains:

- location/route Knowledge;
- entrance timings;
- trap/ward solutions;
- what proof persuades each faculty member;
- prerequisite Skills/Aptitudes;
- curriculum progress where it represents understanding/practice;
- exact Mastery of repeated demonstrations;
- research questions and solved concepts.

Therefore a school journey should transform from:

```text
Where is this place?
→ how do I survive the road?
→ how do I get inside?
→ how do I convince them?
→ how do I survive the lesson?
```

into an optimized sequence the protagonist can execute rapidly on later loops.

# 20. The first old mage creates a repeatable proof route

The first realization that the protagonist can abuse death for magical learning must be narratively and mechanically important.

First time:

- the mage is skeptical;
- the protagonist demonstrates impossible loop knowledge;
- the mage tests the claim;
- the moral/educational implications become clear;
- the mage identifies that conventional decades-long training cannot solve the current crisis;
- the dangerous looper curriculum is offered/required as the only viable path in time.

Later loops:

- the protagonist knows exactly which prediction, private fact, or technical demonstration proves the loop;
- convincing the mage becomes a mastered social/knowledge route;
- the teacher still experiences the revelation for the first time that loop.

The mage must not gain persistent memory unless Story later gives a specific reason.

# 21. Why no one else learns all schools

The world needs a simple answer:

> **There is not enough human lifetime.**

A master may spend forty or fifty years in one discipline and still have unresolved questions. Supporting knowledge from another school is plausible; deep competence everywhere is not.

The protagonist breaks the human-lifetime constraint by accumulating remembered experience across deaths.

Experienced mages should therefore increasingly react to the protagonist with disbelief, suspicion, fear, professional fascination, or moral concern. They know how impossible the apparent age/competence combination is.

# 22. Magic and Survival deliberately overlap

Dangerous magical practice can leave the protagonist:

- injured but alive;
- low on supplies after reaching a remote school;
- without mana/resources;
- dead and reset;
- with new persistent knowledge.

This creates meaningful choices:

```text
heal and continue this loop
→ spend scarce potion / first-aid resources

rest
→ preserve resources but spend precious lived time

attempt one more dangerous experiment
→ risk losing the remaining loop

accept death/reset
→ keep the lesson and start the next route clean
```

Sometimes deliberate acceptance of death is strategically correct. Death should remain consequential because it ends all remaining opportunities in the current loop.

# 23. Magic acceptance contract

By the end of the Act 2 implementation arc, a player should understand without external explanation that:

- safe magical mastery normally takes years or decades;
- most mages specialize because one lifetime is not enough for deep mastery of everything;
- reaching each school is a multi-loop exploration/route problem;
- entering each school is a separate persistent admission problem;
- the protagonist's age makes admission materially harder;
- the first old mage recognizes the loop and reframes death as an educational advantage;
- dangerous practice accelerates learning by exposing states conventional students avoid;
- death does not itself award progress; meaningful exposure and new understanding do;
- repeated identical magical suicide eventually teaches almost nothing;
- each school has distinct dangerous failure modes and distinct institutional values;
- school routes and admissions compress dramatically through knowledge/mastery;
- the protagonist can eventually accumulate multiple lifetimes of magical learning while the world and teachers reset;
- advanced general Skills unlock from combinations of mundane Skills and formal magical Aptitudes;
- mastering all schools feels impossible to ordinary mages for a believable reason rather than because the game arbitrarily locks buttons.
