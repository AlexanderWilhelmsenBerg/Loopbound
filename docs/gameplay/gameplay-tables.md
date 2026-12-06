# Gameplay Tables

## Status and ownership

This file is the canonical repository reference for accepted, implementation-facing Gameplay tables. It records settled mappings; it is not a replacement for the design prose that explains the systems.

- **Agent 20 — Gameplay Mechanics & Balance** owns Gameplay meaning, categories, exertion, persistence classifications, and later accepted Gameplay tables.
- **Agent 40 — Coder / Implementation Owner** implements these tables and must not silently change Gameplay decisions to simplify code or schema work.
- **Agent 50 — Code Reviewer / Game Acceptance** verifies implementation against this document.
- Future accepted Gameplay tables may be added here when a stable implementation mapping is needed.
- Changing an accepted value in this file requires an explicit Gameplay decision. Implementation convenience is not a Gameplay decision.

Related design references: [Skill and Mastery](skill.md), [Survival](survival.md), [Combined Task](combined_Task.md), and the [development roadmap](../../plan.md), especially Slice 2. Authoring mechanics remain documented in [CONTENT_AUTHORING.md](../../CONTENT_AUTHORING.md).

## Table contract

The accepted action categories are **Explore, Search, Gather, Hunt, Combat, Craft, Study, Train, Social, Stealth, Travel, Rest, Consume, Treat, Utility**.

The accepted exertion values are **None, Light, Moderate, Heavy, Extreme**.

Category, exertion, and persistence are orthogonal. Persistence may combine:

- **L — loop-local physical outcome**
- **P — persistent progress**
- **C — persistent completion**
- **M — repeatable physical execution with persistent Mastery**

These values are semantic metadata. Existing conditions, effects, grants, `ActionMethod` behavior, `actionKind`, and Mastery behavior remain their own existing mechanisms.

Semantic values must never be inferred from action or method IDs, names, labels, stats, animations, story context, or the existing `actionKind`. A method inherits its base action semantics unless this document explicitly lists an override.

### Legacy compatibility defaults

| Missing field | Compatibility default |
| --- | --- |
| Category | `Utility` |
| Exertion | `None` |
| Persistence semantics | none declared / empty set |

These defaults exist only so older/imported/browser-override content can continue to load. **Repository-owned shipped content must be explicitly classified and must not rely on these defaults.**

## Slice 2 — shipped action classifications

Initial inventory verified against `main` at `8e8381fc2357f9a65734eebd6dc7b9f56d9a42e7`.

The original expansion resolves to **63 `ActionDef`s**, including five Slice-11 Study actions for signed evidence and deadline calibration. The implemented Act-1 redesign adds 30 for **93 `ActionDef`s**. Resolve live merge/acceptance status from GitHub. `src/content/story/order.json` is presentation/composition order metadata and does not define another set of actions.

### Core-authored actions

| Action ID | Readable name | Category | Exertion | L | P | C | M | Gameplay rationale |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| `act_search_hollow_herbs` | Search the Hollow for herbs | Search | Light | ✓ | — | — | ✓ | |
| `act_search_hollow_wood` | Search the Hollow for deadfall | Search | Light | ✓ | — | — | ✓ | |
| `act_forage_herbs` | Forage for herbs | Gather | Light | ✓ | — | — | ✓ | |
| `act_gather_wood` | Gather deadfall wood | Gather | Moderate | ✓ | — | — | ✓ | |
| `act_train_swordplay` | Drill with the scavenged sword | Train | Moderate | — | — | — | ✓ | |
| `act_firebolt_drill` | Firebolt target practice | Train | Light | — | ✓ | — | ✓ | |
| `act_overchannel` | Overchannel the amulet | Train | Heavy | ✓ | ✓ | — | ✓ | Deliberate channeling practice; the physical consequence does not change its training purpose. |
| `act_carve_ward` | Carve a warding glyph | Craft | Light | — | ✓ | — | ✓ | |
| `act_sell_herbs` | Sell herbs at market | Social | None | ✓ | — | — | ✓ | The interaction/transaction is primary; it has no meaningful physical exertion. |
| `act_tend_commons_garden` | Check the pulse of wild cuttings | Gather | Light | ✓ | ✓ | — | ✓ | Hands-on resource work rather than formal Study or Train. |

### Act 1 authored actions

| Action ID | Readable name | Category | Exertion | L | P | C | M | Gameplay rationale |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| `act_search_hedgerow` | Search the hedgerow | Search | Light | ✓ | — | ✓ | ✓ | |
| `act_gather_hedgerow_herbs` | Pick the hedgerow herbs | Gather | Light | ✓ | — | — | ✓ | |
| `act_search_windfall` | Search the orchard for windfall | Search | Light | ✓ | — | ✓ | ✓ | |
| `act_gather_windfall_wood` | Carry the windfall back | Gather | Moderate | ✓ | — | — | ✓ | |
| `act_walk_with_wren` | Walk with {friend} | Social | Light | — | — | — | ✓ | Relationship/interaction is primary; walking supplies the exertion. |
| `act_follow_bandits` | Shadow the bandits | Stealth | Moderate | — | — | ✓ | ✓ | Observation while avoiding detection. |
| `act_search_hollow` | Search the mossy hollow | Search | Light | — | — | ✓ | — | |
| `act_wear_amulet` | Put on the amulet | Utility | None | — | — | ✓ | — | One-off equipment/activation operation. |
| `act_hide_in_hollow` | Hide in the root hollow | Stealth | None | ✓ | — | — | ✓ | |
| `act_scavenge_sword` | Scavenge the old campsite | Search | Light | ✓ | — | ✓ | ✓ | First discovery/search is distinct from later known retrieval. |
| `act_fight_bandit_sentry` | Deal with the bandit sentry | Combat | Extreme | ✓ | — | ✓ | ✓ | Base semantics are the sword-combat execution; alternate methods override only where listed below. |
| `act_scout_patrols` | Scout the bandit patrols | Stealth | Light | — | — | ✓ | ✓ | |
| `act_eavesdrop_camp` | Eavesdrop on the fire pit | Stealth | None | — | — | ✓ | ✓ | |
| `act_dawn_raid` | Raid the supply tent at dawn | Stealth | Moderate | ✓ | — | — | ✓ | |
| `act_listen_gossip` | Listen to market gossip | Social | None | — | — | ✓ | ✓ | |
| `act_crack_tower_gate_lock` | Crack the gate's glyph lock | Craft | Light | ✓ | ✓ | ✓ | ✓ | Applies glyph knowledge to solve a physical obstacle rather than merely studying it. |
| `act_study_ritual_rings` | Study the ritual's glyph rings | Study | None | — | ✓ | ✓ | ✓ | |
| `act_read_anchor_bindings` | Read the anchor bindings | Study | None | — | ✓ | ✓ | ✓ | |
| `act_trace_mana_flows` | Trace the ritual's mana flows | Study | None | — | ✓ | ✓ | ✓ | |
| `act_run_scale_calculation` | Run the scale calculation | Study | None | — | ✓ | ✓ | ✓ | |
| `act_fuse_the_proof` | Fuse the evidence into one proof | Study | None | — | ✓ | ✓ | ✓ | |
| `act_confront_wizard` | Confront Aldous Vane | Social | None | ✓ | — | — | ✓ | Base covers the social resolutions; force overrides only where listed below. |

### Slice 11 evidence and deadline-calibration additions — implementation candidate

| Action ID | Readable name | Category | Exertion | L | P | C | M | Gameplay rationale |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| `act_read_candidate_screening` | Read the candidate screening record | Study | None | — | — | ✓ | — | Persistent documentary evidence; no separate Skill relationship or rescue progression. |
| `act_read_vane_authorization` | Read Vane's authorization | Study | None | — | — | ✓ | — | Persistent signed evidence of Vane's informed lethal choice. |
| `act_calibrate_terminal_mark` | Calibrate the terminal mark | Study | None | — | — | ✓ | — | Converts retained evidence + chamber calibration into exact terminal-deadline Knowledge. |
| `act_calibrate_opening_catastrophe` | Calibrate the remembered catastrophe | Study | None | — | — | ✓ | — | Converts observed opening-catastrophe timing into exact retained Knowledge. |
| `act_calibrate_corrected_catastrophe` | Calibrate the later catastrophe | Study | None | — | — | ✓ | — | Requires a rescued loop plus prior corrected-world observation; grants exact later-catastrophe Knowledge. |

### Slice 6 teacher additions — shipped

Forgejo PR #5 was independently accepted and merged. These two Bellhollow `ActionDef`s are shipped on `main`.

| Action ID | Readable name | Category | Exertion | L | P | C | M | Gameplay rationale |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| `act_demonstrate_swordsmanship_to_serah` | Show Serah your sword form | Train | Moderate | ✓ | — | — | ✓ | Real 300-second physical demonstration; no Skill-practice relationship and no competence/ceiling reward. |
| `act_learn_measure_and_recovery_from_serah` | Learn measure and recovery from Serah | Train | Moderate | — | ✓ | — | — | Real 1800-second instruction; raises future learning potential only. Its method explicitly awards zero exact and broad Mastery. |

The demonstration completion flag is loop-local. The retained source fact and authoritative Skill ceiling are persistent progression; the lesson does not add a second persistent purchase/completion flag.

### Slice 7 Method-integration addition — shipped

Forgejo PR #6 was independently accepted at exact implementation HEAD `8173104582f69f79cdb46b70a3c78fd702d229aa` and merged. Slice 7 ships one separate Bellhollow capability lesson.

| Action ID | Readable name | Category | Exertion | L | P | C | M | Gameplay rationale |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| `act_learn_quiet_footwork_from_serah` | Learn quiet footwork from Serah | Train | Moderate | — | ✓ | — | — | 900-second watch-drill instruction. Grants only the retained quiet-footwork capability; zero authored exact/broad Mastery and no formal Skill relationship. |
| `act_practice_quiet_footwork` | Practice quiet footwork | Train | Moderate | — | ✓ | — | — | Act-1 redesign Slice 2a: 600-second deliberate Sneaking practice after quiet-footwork instruction. Zero exact/broad/legacy Mastery. |

### Act-1 redesign field, literacy and ward additions

The following accepted classifications complete the redesign inventory. Their
costs, gates and source contracts are in [Act-1 progression redesign](act1-redesign.md).

| Action ID | Category | Exertion | Persistence | Gameplay rationale |
| --- | --- | --- | --- | --- |
| `act_practice_tracking` | Train | Moderate | P | Adaptive deliberate practice; zero Mastery |
| `act_practice_mycology` | Train | Moderate | P | Adaptive deliberate practice; zero Mastery |
| `act_practice_hunting` | Train | Moderate | P | Approach-and-withdrawal practice; zero Mastery |
| `act_follow_animal_trail` | Study | Light | P+C | Independent retained trail investigation |
| `act_learn_tracking_from_toren` | Study | Light | P+C | Instruction raises potential without competence |
| `act_learn_mycology_from_maren` | Study | Light | P+C | Instruction raises potential without competence |
| `act_learn_hunting_from_toren` | Study | Light | P+C | Instruction after a genuine trail demonstration |
| `act_learn_field_dressing_from_toren` | Study | Light | P+C | Retained technique learned on a market catch |
| `act_trace_camp_approach` | Study | Light | P+C | Independent patrol research |
| `act_infiltrate_bandit_camp` | Stealth | Moderate | L+P+M | Physical access with authored Sneaking practice and Mastery |
| `act_camp_guarded_approach` | Combat | Heavy | none | Fatal exposed arrival; no learning or success reward |
| `act_ask_sema_about_archive` | Social | None | C | Remember the material commission |
| `act_identify_sema_inkcap` | Consume | Light | P+C | Tasting gives a physical clue. The comparison method overrides category to Explore. |
| `act_follow_maren_to_fallen_birch` | Search | Light | C | Physically follow Maren’s landmark to the herb banks. |
| `act_show_sema_lanterncap` | Social | None | L+C | Set aside the real specimen for Sema and keep his judgment after reset. |
| `act_practice_first_shrine_glyph` | Study | Light | P+C | An applied repair yields first-form knowledge and some Aptitude. |
| `act_dress_ferryman_knuckles` | Treat | None | L+P+C | Apply a fresh trail dressing and observe whether it holds in use. |
| `act_gather_sema_inkcap` | Gather | Light | L | Current-loop specimen |
| `act_hunt_boar` | Hunt | Heavy | L+P+M | Current carcass only after survival; authored Hunting practice |
| `act_extract_boar_tusks` | Craft | Light | L | Consume carcass; preserve or ruin physical tusks |
| `act_deliver_sema_materials` | Social | None | L | Exact physical exchange for a resetting key |
| `act_taste_unknown_fungus` | Consume | None | C | Witnessed symptoms teach a warning, no Skill or XP |
| `act_read_magic_foundation_evocation` | Study | None | P+C | Independent retained foundation, no Aptitude XP |
| `act_read_magic_foundation_glyphs` | Study | None | P+C | Independent retained foundation, no Aptitude XP |
| `act_read_magic_foundation_magitek` | Study | None | P+C | Independent retained foundation, no Aptitude XP |
| `act_read_magic_foundation_manaControl` | Study | None | P+C | Independent retained foundation, no Aptitude XP |
| `act_read_magic_foundation_life` | Study | None | P+C | Independent retained foundation, no Aptitude XP |
| `act_read_magic_foundation_manaFusion` | Study | None | P+C | Independent retained foundation, no Aptitude XP |
| `act_read_magic_foundation_transmutation` | Study | None | P+C | Independent retained foundation, no Aptitude XP |
| `act_observe_vane_ward` | Study | None | C | Safe observation of response, without a release solution |
| `act_study_vane_ward` | Study | None | P+C | Independent release research outside the protected circle |
| `act_release_vane_ward` | Craft | Light | L | Physical defense only; distinct from rescue/prevention |
| `act_attack_vane` | Combat | Heavy | C | Committed intercepted assault teaches only observed response |

### Slice 8 Health addition — shipped

| Action ID | Readable name | Category | Exertion | L | P | C | M | Gameplay rationale |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| `act_rest_tend_self` | Rest and tend yourself | Rest | None | ✓ | — | — | — | Fixed 1,800-second Hollow recovery action; +20 Health only on completion; zero authored exact/broad Mastery gain. |

### Slice 9 Survival additions — shipped

| Action ID | Readable name | Category | Exertion | L | P | C | M | Gameplay rationale |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| `act_fill_water_at_hollow_spring` | Fill water at the Cold Spring | Gather | Light | ✓ | — | — | ✓ | Existing Spring Knowledge reveals a 300-second physical fill that grants two loop-local water portions. |
| `act_buy_travel_provisions` | Buy travel provisions | Social | None | ✓ | — | — | ✓ | Bellhollow market transaction: 300 seconds + 4 gold for two loop-local rations. |

### Slice 10 community addition — shipped

| Action ID | Readable name | Category | Exertion | L | P | C | M | Gameplay rationale |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| `act_maren_treat_wounds` | Have Maren treat your wounds | Treat | None | ✓ | — | — | — | 600-second community treatment while injured; costs 4 herbs, restores +30 Health, and explicitly awards zero exact/broad Mastery or Skill progress. |

### Prologue-authored actions

| Action ID | Readable name | Category | Exertion | L | P | C | M | Gameplay rationale |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| `act_run_for_help` | Run for help | Travel | Heavy | — | — | — | — | Chase relocation is Travel; running under pressure makes it Heavy. |
| `act_give_up_chase` | Give up | Utility | None | — | — | — | — | Disengagement/control choice rather than a progression activity. |
| `act_read_creek_trail` | Read the creek bank | Search | Light | — | — | ✓ | — | |

### Repository-owned load-time constructed actions

These rows are real shipped `ActionDef`s created in `src/content/index.ts`; they are not JSON-authored, but they still require the explicit classifications below.

| Action ID | Readable name | Category | Exertion | L | P | C | M | Gameplay rationale |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| `act_get_known_sword` | Get sword | Gather | Light | ✓ | — | — | ✓ | The location is already known; this is retrieval, not another Search. |
| `act_search_command_tent` | Search the command tent | Search | Light | — | — | ✓ | — | |
| `act_search_reliquary_tent` | Search the stolen-goods tent | Search | Light | — | — | ✓ | — | |
| `act_search_quartermaster_tent` | Search the quartermaster's tent | Search | Light | ✓ | — | ✓ | — | The search records the weapon location persistently and also yields a loop-local weapon. |
| `act_get_better_sword` | Get the better sword | Gather | Light | ✓ | — | — | ✓ | Known physical retrieval. |
| `act_rare_magic_shelf` | Read with Sema at the cabinet | Study | None | — | — | ✓ | — | |
| `act_stolen_grimoires` | Read the bandits' stolen grimoires | Study | None | — | — | ✓ | — | |
| `act_tower_field_library` | Study Vane's field library | Study | None | — | — | ✓ | — | |
| `act_vane_master_folios` | Read Vane's master folios | Study | None | — | — | ✓ | — | |

### Generated Explore ActionDefs

These rows are real shipped `ActionDef`s generated by `addExplorationActions()`. Classify them at the generation point; do not duplicate them as authored JSON actions.

| Action ID | Readable name | Category | Exertion | L | P | C | M | Gameplay rationale |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| `act_explore_amulet_hollow` | Walk the Hollow | Explore | Light | — | ✓ | ✓ | ✓ | |
| `act_explore_forest_path` | Walk the Forest Path | Explore | Light | — | ✓ | ✓ | ✓ | |
| `act_explore_village_bellhollow` | Walk Bellhollow | Explore | Light | — | ✓ | ✓ | ✓ | |
| `act_explore_wizard_tower_outer` | Walk the tower approach | Explore | Light | — | ✓ | ✓ | ✓ | |

## Method overrides

Only the following shipped methods override their base action's category or exertion. **No shipped method overrides persistence semantics.**

| Action ID | Method ID | Method name | Base category / exertion | Category override | Exertion override | Persistence |
| --- | --- | --- | --- | --- | --- | --- |
| `act_fight_bandit_sentry` | `method_evocation` | Evocation | Combat / Extreme | — | Heavy | inherits L+C+M |
| `act_fight_bandit_sentry` | `method_slip_past` | Slip past him | Combat / Extreme | Stealth | Moderate | inherits L+C+M |
| `act_confront_wizard` | `m_disrupt_by_force` | Disrupt the ritual by force | Social / None | Combat | Heavy | inherits L+M |

### Intentional method inheritance

Every method not listed in the override table inherits the complete base action semantic tuple. This includes every single-method action above.

The multi-method cases most likely to be mistaken for overrides are explicitly inherited:

| Action ID | Method ID | Method name | Inherited semantics |
| --- | --- | --- | --- |
| `act_fight_bandit_sentry` | `method_sword` | Swordplay | Combat / Extreme / L+C+M |
| `act_confront_wizard` | `m_present_proof` | Present the unified proof | Social / None / L+M |
| `act_confront_wizard` | `m_plead` | Just plead with him | Social / None / L+M |

Generated Explore methods `m_explore_amulet_hollow`, `m_explore_forest_path`, `m_explore_village_bellhollow`, and `m_explore_wizard_tower_outer` inherit **Explore / Light / P+C+M**.

All lesson methods generated by `lessonMethod()` for `act_rare_magic_shelf`, `act_stolen_grimoires`, `act_tower_field_library`, and `act_vane_master_folios` inherit **Study / None / C** from their parent action. Their school/tier IDs, labels, requirements, and grants do not change that classification.

## Method Skill relationships

Skill relevance is a separate authored relationship from category/exertion/persistence and Mastery. These are the only shipped Slice-5 Swordsmanship relationships:

| Action ID | Method ID | Skill | Performance | Practice quality | Challenge profile |
| --- | --- | --- | --- | ---: | --- |
| `act_train_swordplay` | `m_drill` | Swordsmanship | time | 1.00 | `adaptive_self_practice` |
| `act_fight_bandit_sentry` | `method_sword` | Swordsmanship | time | 0.75 | `fixed_west_sentry` |

Every other shipped Method has no Swordsmanship relationship unless explicitly authored later. In particular, sentry evocation/slip-past, sword acquisition/retrieval, wizard force/disruption, and unrelated Combat actions do not teach or receive Swordsmanship merely because of category, labels, equipment, animation, or IDs. A future relationship may use `performance: none`, or omit `practice` to make Skill performance-relevant without making the Method a teaching source.

Exact Mastery, broad group Mastery and Skill are independent ledgers: one qualifying action can change all three according to separate rules, and any of the three gains may independently be zero.

The shipped Slice-6 demonstration and lesson methods intentionally have **no** `skillRelationship`, so neither is a Swordsmanship practice source and neither grants competence. The lesson's progression is the separate generic `raiseSkillCeilingAtLeast(swordsmanship, 50)` event effect; its method authors `taskRepGain: 0` and `groupRepGain: 0`.

Slice 7 does not add a formal quiet-footwork Skill. `method_slip_past` still has no Swordsmanship relationship: its exact sentry familiarity is shared with the encounter, its broad Method family is Stealth, and its discovery/availability gates are separate from Skill progression. The quiet-footwork lesson also has no `skillRelationship` and authors zero exact/broad Mastery gain.

Act-1 redesign Slice 2a separately adds `sneaking` / Sneaking through
`act_practice_quiet_footwork / m_practice_quiet_footwork`: time performance,
quality `1.00`, `adaptive_self_practice`. Its per-Skill ceiling/rate/snap are
`30 / 5.0 / 0.05`. The original lesson and all sentry Methods remain unchanged;
the old capability grants access only, never inferred competence or recognition.
The implemented field application is the separate camp infiltration, with
Sneaking time performance, quality `0.75` and `fixed_camp_infiltration` practice.
Its current-loop access does not follow from historical camp success alone.

## Slice 6 teacher-raised ceiling table — shipped

| Step | Gate / state | Base loop time | Persistent effect | Skill gain | Mastery gain |
| --- | --- | ---: | --- | ---: | ---: |
| Source reveal | known Swordsmanship, S≥25, S≥current C, C<50, source unknown | event | `serah_swordsmanship_source_known=true` | 0 | 0 |
| Demonstration | source known, same genuine plateau, demo not done this loop | 300s | none; loop-local demo flag only | 0 | normal permitted presentation/familiarity only |
| Lesson | demo complete this loop, C<50 | 1800s | `C = max(C, 50)` | 0 | 0 exact / 0 broad |
| Later adaptive drill | fresh qualifying practice after lesson | existing drill timing | ordinary persistent competence gain | existing Slice-5 formula | unchanged |

Normal proof case: `S25/C25 → lesson → S25/C50`. One fresh adaptive practice hour at `Q=1`, `I=1` then resolves to approximately `S=26.6901545`. A challenge-irrelevant west sentry remains irrelevant after the ceiling raise.

## Persistence cross-check

### No declared persistence semantics

Exactly these shipped actions have no persistence flags:

- `act_run_for_help`
- `act_give_up_chase`
- `act_camp_guarded_approach`

### Multiple persistence semantics

The following groups are the authoritative combinations for actions that declare two or more persistence semantics:

| Combination | Actions |
| --- | --- |
| L+P+C+M | `act_crack_tower_gate_lock` |
| L+P+M | `act_overchannel`, `act_tend_commons_garden` |
| L+C+M | `act_search_hedgerow`, `act_search_windfall`, `act_scavenge_sword`, `act_fight_bandit_sentry` |
| P+C+M | `act_study_ritual_rings`, `act_read_anchor_bindings`, `act_trace_mana_flows`, `act_run_scale_calculation`, `act_fuse_the_proof`, `act_explore_amulet_hollow`, `act_explore_forest_path`, `act_explore_village_bellhollow`, `act_explore_wizard_tower_outer` |
| L+M | `act_search_hollow_herbs`, `act_search_hollow_wood`, `act_forage_herbs`, `act_gather_wood`, `act_sell_herbs`, `act_gather_hedgerow_herbs`, `act_gather_windfall_wood`, `act_hide_in_hollow`, `act_dawn_raid`, `act_confront_wizard`, `act_get_known_sword`, `act_get_better_sword` |
| P+M | `act_firebolt_drill`, `act_carve_ward` |
| C+M | `act_follow_bandits`, `act_scout_patrols`, `act_eavesdrop_camp`, `act_listen_gossip` |
| L+C | `act_search_quartermaster_tent` |

The redesign adds these combinations to the original groups above:

| Combination | Actions |
| --- | --- |
| L+P+M | `act_infiltrate_bandit_camp`, `act_hunt_boar` |
| P+C | `act_follow_animal_trail`, `act_learn_tracking_from_toren`, `act_learn_mycology_from_maren`, `act_learn_hunting_from_toren`, `act_learn_field_dressing_from_toren`, `act_trace_camp_approach`, `act_identify_sema_inkcap`, the seven `act_read_magic_foundation_*` actions, `act_study_vane_ward` |

Its additional single-semantic actions are intentional: `act_practice_quiet_footwork`,
`act_practice_tracking`, `act_practice_mycology` and `act_practice_hunting` are
**P only**; `act_gather_sema_inkcap`, `act_extract_boar_tusks`,
`act_deliver_sema_materials` and `act_release_vane_ward` are **L only**;
`act_ask_sema_about_archive`, `act_taste_unknown_fungus`, `act_observe_vane_ward`
and `act_attack_vane` are **C only**. Retained warning Knowledge is not a survived
physical completion reward.

For completeness, the single-semantic actions are intentional: `act_rest_tend_self` and `act_maren_treat_wounds` are **L only**; `act_train_swordplay` and `act_walk_with_wren` are **M only**; `act_search_hollow`, `act_wear_amulet`, `act_read_creek_trail`, `act_search_command_tent`, `act_search_reliquary_tent`, `act_rare_magic_shelf`, `act_stolen_grimoires`, `act_tower_field_library`, `act_vane_master_folios`, `act_read_candidate_screening`, `act_read_vane_authorization`, `act_calibrate_terminal_mark`, `act_calibrate_opening_catastrophe`, and `act_calibrate_corrected_catastrophe` are **C only**.

## Generated and system behavior boundaries

Do not create authored action rows merely because another game activity needs category/exertion/persistence semantics.

| Behavior | Accepted semantics | Action-table status |
| --- | --- | --- |
| Region Explore action generated by `addExplorationActions()` | Explore / Light / P+C+M | **Is an `ActionDef`** and is already included in the four generated Explore rows above. Classify once at the generator. |
| Continuous school study task | Study / None / P | **Not an `ActionDef`**. Keep as system study behavior rather than inventing an authored action. |
| Existing `TravelEdge` traversal | Travel / Light / L+M | **Not an `ActionDef`**. Keep travel semantics on the route/travel primitive. |
| Generator operation/boost interactions | governed by the existing generator system | **Not `ActionDef`s**. Do not classify them as actions merely to reuse this table. |

The action table is therefore exhaustive for the current shipped repository without treating non-action system behavior as authored actions.

## Change control

When repository-owned shipped actions or methods are added, removed, or materially redefined, update this table in the same change once Agent 20 has made the Gameplay classification.

Agent 40 must surface a missing or contradictory classification instead of deriving one from implementation details. Agent 50 should treat a mismatch between shipped semantics and this table as a Gameplay acceptance finding.

**Current unresolved classifications: none.**
