import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import {
  ACTION_CATEGORIES,
  ACTION_EXERTIONS,
  ACTION_PERSISTENCE_SEMANTICS,
  resolveActionSemantics,
  type ActionCategory,
  type ActionExertion,
  type ActionPersistenceSemantic,
} from "../src/model/content";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import { actionMasteryBreakdown, effectiveActionTimeSec, effectiveTravelTimeSec } from "../src/engine/modifiers";
import { veteranTestGame } from "./helpers";

type ExpectedSemantics = readonly [
  ActionCategory,
  ActionExertion,
  readonly ActionPersistenceSemantic[],
];

const expectedActions: Record<string, ExpectedSemantics> = {
  act_show_serah_current_form: ["Train", "Light", ["loopLocalPhysicalOutcome"]],
  act_continue_sword_training_with_serah: ["Train", "Light", ["persistentProgress", "persistentCompletion"]],
  act_notice_brandon: ["Social", "None", ["persistentCompletion"]],
  act_follow_brandon: ["Stealth", "Light", ["loopLocalPhysicalOutcome", "persistentProgress"]],
  act_ask_brandon_about_timing: ["Social", "None", ["persistentCompletion"]],
  act_ask_witch_about_tower_pull: ["Social", "None", ["persistentCompletion"]],
  act_detect_shrine_residue: ["Study", "None", ["persistentCompletion"]],
  act_detect_tower_residue: ["Study", "None", ["persistentCompletion"]],
  act_practice_witch_basin_sense: ["Train", "None", ["persistentProgress"]],
  act_practice_dressing_fold: ["Train", "None", ["persistentProgress"]],
  act_practice_sorting_leaf_cuts: ["Train", "None", ["persistentProgress"]],
  act_practice_tracks_with_toren: ["Train", "None", ["persistentProgress"]],
  act_ask_poll_about_charcoal: ["Social", "None", ["persistentCompletion"]],
  act_read_poll_mill_slate: ["Search", "None", ["persistentCompletion"]],
  act_follow_orm_cart: ["Search", "Light", ["persistentCompletion"]],
  act_fetch_orm_charcoal: ["Gather", "Moderate", ["loopLocalPhysicalOutcome"]],
  act_deliver_orm_charcoal: ["Social", "None", ["loopLocalPhysicalOutcome"]],
  act_inspect_pike_storm_bell: ["Search", "Light", ["persistentCompletion"]],
  act_fix_pike_rope_guide: ["Craft", "Light", ["loopLocalPhysicalOutcome", "persistentCompletion"]],
  act_find_bram_shelter: ["Search", "Light", ["loopLocalPhysicalOutcome", "persistentCompletion"]],
  act_bind_bram_wound: ["Treat", "Light", ["loopLocalPhysicalOutcome"]],
  act_help_bram_to_handcart: ["Utility", "Moderate", ["loopLocalPhysicalOutcome"]],
  act_visit_bram_at_maren: ["Social", "None", ["loopLocalPhysicalOutcome"]],
  act_speak_with_bram_after_rest: ["Social", "None", ["persistentCompletion"]],
  act_ask_bram_about_nella: ["Social", "None", ["persistentCompletion"]],
  act_maren_request_wild_herbs: ["Social", "None", ["persistentCompletion"]],
  act_identify_glassleaf: ["Search", "Light", ["persistentProgress", "persistentCompletion"]],
  act_gather_glassleaf: ["Gather", "Light", ["loopLocalPhysicalOutcome"]],
  act_identify_silverstitch: ["Search", "Light", ["persistentProgress", "persistentCompletion"]],
  act_gather_silverstitch: ["Gather", "Light", ["loopLocalPhysicalOutcome"]],
  act_maren_lay_out_wild_herbs: ["Craft", "None", ["loopLocalPhysicalOutcome"]],
  act_brew_trail_dressing: ["Craft", "None", ["persistentProgress", "persistentCompletion", "loopLocalPhysicalOutcome"]],
  act_brew_known_trail_dressing: ["Craft", "None", ["loopLocalPhysicalOutcome"]],
  act_use_trail_dressing: ["Treat", "None", ["loopLocalPhysicalOutcome"]],
  act_use_trail_dressing_forest: ["Treat", "None", ["loopLocalPhysicalOutcome"]],
  act_use_trail_dressing_bellhollow: ["Treat", "None", ["loopLocalPhysicalOutcome"]],
  act_observe_vane_ward: ["Study","None",["persistentCompletion"]],
  act_study_vane_ward: ["Study","None",["persistentProgress","persistentCompletion"]],
  act_release_vane_ward: ["Craft","Light",["loopLocalPhysicalOutcome"]],
  act_attack_vane: ["Combat","Heavy",["persistentCompletion"]],
  act_read_magic_foundation_evocation: ["Study","None",["persistentProgress","persistentCompletion"]],
  act_read_magic_foundation_glyphs: ["Study","None",["persistentProgress","persistentCompletion"]],
  act_read_magic_foundation_magitek: ["Study","None",["persistentProgress","persistentCompletion"]],
  act_read_magic_foundation_manaControl: ["Study","None",["persistentProgress","persistentCompletion"]],
  act_read_magic_foundation_life: ["Study","None",["persistentProgress","persistentCompletion"]],
  act_read_magic_foundation_manaFusion: ["Study","None",["persistentProgress","persistentCompletion"]],
  act_read_magic_foundation_transmutation: ["Study","None",["persistentProgress","persistentCompletion"]],
  act_taste_hollow_lanterncap: ["Consume", "None", ["persistentCompletion"]],
  act_gather_hollow_lanterncap: ["Gather", "None", ["loopLocalPhysicalOutcome"]],
  act_find_sema_reference_scrolls: ["Social", "None", ["persistentCompletion"]],
  act_sema_reference_scrolls: ["Study", "None", ["persistentCompletion"]],
  act_study_glyph_margin: ["Study", "Light", ["persistentProgress", "persistentCompletion"]],
  act_watch_hollow_shrine_glyphs: ["Study", "Light", ["loopLocalPhysicalOutcome", "persistentCompletion"]],
  act_test_glyph_release: ["Study", "Light", ["loopLocalPhysicalOutcome", "persistentCompletion"]],
  act_practice_first_shrine_glyph: ["Study", "Light", ["persistentProgress", "persistentCompletion"]],
  act_follow_maren_to_fallen_birch: ["Search", "Light", ["persistentProgress", "persistentCompletion"]],
  act_clean_hollow_shrine_glyphs: ["Utility", "Light", ["loopLocalPhysicalOutcome"]],
  act_show_sema_lanterncap: ["Social", "None", ["loopLocalPhysicalOutcome", "persistentCompletion"]],
  act_dress_ferryman_knuckles: ["Treat", "None", ["loopLocalPhysicalOutcome", "persistentCompletion", "persistentProgress"]],
  act_read_hollow_shrine_glyphs: ["Study", "Light", ["loopLocalPhysicalOutcome", "persistentCompletion"]],
  act_taste_unknown_fungus: ["Consume", "None", ["persistentCompletion"]],
  act_ask_sema_about_archive: ["Social","None",["persistentCompletion"]],
  act_ask_sema_about_first_working: ["Social", "None", ["persistentCompletion"]],
  act_show_sema_shrine_words: ["Social", "None", ["persistentCompletion"]],
  act_decipher_tower_lock_alone: ["Study", "None", ["persistentCompletion"]],
  act_decipher_tower_lock_with_sema: ["Social", "None", ["persistentCompletion"]],
  act_deliver_sema_materials: ["Social","None",["loopLocalPhysicalOutcome"]],
  act_identify_sema_inkcap: ["Consume","Light",["persistentProgress","persistentCompletion"]],
  act_gather_sema_inkcap: ["Gather","Light",["loopLocalPhysicalOutcome"]],
  act_hunt_boar: ["Hunt","Heavy",["loopLocalPhysicalOutcome","persistentMastery","persistentProgress"]],
  act_trade_toren_boar_tusks: ["Social", "None", ["loopLocalPhysicalOutcome"]],
  act_extract_boar_tusks: ["Craft","Light",["loopLocalPhysicalOutcome"]],
  act_trace_camp_approach: ["Study","Light",["persistentProgress","persistentCompletion"]],
  act_infiltrate_bandit_camp: ["Stealth","Moderate",["loopLocalPhysicalOutcome","persistentMastery","persistentProgress"]],
  act_camp_guarded_approach: ["Combat","Heavy",[]],
  act_practice_tracking: ["Train","Moderate",["persistentProgress"]],
  act_practice_mycology: ["Train","Moderate",["persistentProgress"]],
  act_practice_hunting: ["Train","Moderate",["persistentProgress"]],
  act_track_compare_hollow_prints: ["Search", "Light", ["persistentProgress", "persistentCompletion"]],
  act_track_check_forest_crossing: ["Search", "Light", ["persistentProgress", "persistentCompletion"]],
  act_scroll_transmutation_inspect_fracture: ["Craft", "Light", ["loopLocalPhysicalOutcome", "persistentCompletion"]],
  act_follow_animal_trail: ["Study","Light",["persistentProgress","persistentCompletion"]],
  act_learn_tracking_from_toren: ["Study","Light",["persistentProgress","persistentCompletion"]],
  act_learn_mycology_from_maren: ["Study","Light",["persistentProgress","persistentCompletion"]],
  act_learn_hunting_from_toren: ["Study","Light",["persistentProgress","persistentCompletion"]],
  act_learn_field_dressing_from_toren: ["Study","Light",["persistentProgress","persistentCompletion"]],
  act_search_hollow_herbs: ["Search", "Light", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_search_hollow_wood: ["Search", "Light", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_forage_herbs: ["Gather", "Light", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_gather_wood: ["Gather", "Moderate", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_train_swordplay: ["Train", "Moderate", ["persistentMastery"]],
  act_firebolt_drill: ["Train", "Light", ["persistentProgress", "persistentMastery"]],
  act_ask_witch_about_strain: ["Social", "None", ["persistentCompletion"]],
  act_witch_basin_lesson: ["Study", "None", ["loopLocalPhysicalOutcome", "persistentCompletion"]],
  act_ground_strain_at_spring: ["Utility", "Light", ["loopLocalPhysicalOutcome"]],
  act_ground_strain_at_tower: ["Utility", "Light", ["loopLocalPhysicalOutcome"]],
  act_read_tower_spill: ["Explore", "Light", ["persistentCompletion"]],
  act_overchannel: ["Train", "Heavy", ["loopLocalPhysicalOutcome", "persistentProgress", "persistentMastery"]],
  act_carve_ward: ["Craft", "Light", ["persistentProgress", "persistentMastery"]],
  act_sell_herbs: ["Social", "None", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_tend_commons_garden: ["Gather", "Light", ["loopLocalPhysicalOutcome", "persistentProgress", "persistentMastery"]],
  act_search_hedgerow: ["Search", "Light", ["loopLocalPhysicalOutcome", "persistentCompletion", "persistentMastery"]],
  act_gather_hedgerow_herbs: ["Gather", "Light", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_search_windfall: ["Search", "Light", ["loopLocalPhysicalOutcome", "persistentCompletion", "persistentMastery"]],
  act_gather_windfall_wood: ["Gather", "Moderate", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_walk_with_wren: ["Social", "Light", ["persistentMastery"]],
  act_follow_bandits: ["Stealth", "Moderate", ["persistentCompletion", "persistentMastery"]],
  act_search_hollow: ["Search", "Light", ["persistentCompletion"]],
  act_wear_amulet: ["Utility", "None", ["persistentCompletion"]],
  act_hide_in_hollow: ["Stealth", "None", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_scavenge_sword: ["Search", "Light", ["loopLocalPhysicalOutcome", "persistentCompletion", "persistentMastery"]],
  act_fight_bandit_sentry: ["Combat", "Extreme", ["loopLocalPhysicalOutcome", "persistentCompletion", "persistentMastery"]],
  act_rest_tend_self: ["Rest", "None", ["loopLocalPhysicalOutcome"]],
  act_fill_water_at_hollow_spring: ["Gather", "Light", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_scout_patrols: ["Stealth", "Light", ["persistentCompletion", "persistentMastery"]],
  act_eavesdrop_camp: ["Stealth", "None", ["persistentCompletion", "persistentMastery"]],
  act_watch_camp_relief: ["Stealth", "None", ["persistentCompletion"]],
  act_dawn_raid: ["Stealth", "Moderate", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_listen_gossip: ["Social", "None", ["persistentCompletion", "persistentMastery"]],
  act_buy_travel_provisions: ["Social", "None", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_maren_treat_wounds: ["Treat", "None", ["loopLocalPhysicalOutcome"]],
  act_demonstrate_swordsmanship_to_serah: ["Train", "Moderate", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_learn_measure_and_recovery_from_serah: ["Train", "Moderate", ["persistentProgress"]],
  act_learn_quiet_footwork_from_serah: ["Train", "Moderate", ["persistentProgress"]],
  act_practice_quiet_footwork: ["Train", "Moderate", ["persistentProgress"]],
  act_practice_watch_swordplay: ["Train", "Moderate", ["persistentProgress"]],
  act_learn_listening_step_from_serah: ["Train", "Light", ["persistentCompletion"]],
  act_compare_leaf_cuts_with_maren: ["Study", "None", ["persistentCompletion"]],
  act_copy_tower_lock: ["Study", "None", ["persistentCompletion"]],
  act_crack_tower_gate_lock: ["Craft", "Light", ["loopLocalPhysicalOutcome", "persistentProgress", "persistentCompletion", "persistentMastery"]],
  act_study_ritual_rings: ["Study", "None", ["persistentProgress", "persistentCompletion", "persistentMastery"]],
  act_read_anchor_bindings: ["Study", "None", ["persistentProgress", "persistentCompletion", "persistentMastery"]],
  act_trace_mana_flows: ["Study", "None", ["persistentProgress", "persistentCompletion", "persistentMastery"]],
  act_run_scale_calculation: ["Study", "None", ["persistentProgress", "persistentCompletion", "persistentMastery"]],
  act_fuse_the_proof: ["Study", "None", ["persistentProgress", "persistentCompletion", "persistentMastery"]],
  act_shape_soulscape_slate: ["Craft", "None", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_fit_soulscape_witness: ["Craft", "None", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_compare_soulscape_returns: ["Study", "None", ["persistentCompletion", "persistentMastery"]],
  act_braid_soulscape_theory: ["Study", "None", ["persistentCompletion", "persistentMastery"]],
  act_rebuild_soulscape: ["Craft", "None", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_confront_wizard: ["Social", "None", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_read_candidate_screening: ["Study", "None", ["persistentCompletion"]],
  act_read_soulscape_authorization: ["Study", "None", ["persistentCompletion"]],
  act_calibrate_soulscape_terminal: ["Study", "None", ["persistentCompletion"]],
  act_read_vane_authorization: ["Study", "None", ["persistentCompletion"]],
  act_calibrate_terminal_mark: ["Study", "None", ["persistentCompletion"]],
  act_calibrate_opening_catastrophe: ["Study", "None", ["persistentCompletion"]],
  act_calibrate_corrected_catastrophe: ["Study", "None", ["persistentCompletion"]],
  act_run_for_help: ["Travel", "Heavy", []],
  act_give_up_chase: ["Utility", "None", []],
  act_read_creek_trail: ["Search", "Light", ["persistentCompletion"]],
  act_get_known_sword: ["Gather", "Light", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_search_command_tent: ["Search", "Light", ["persistentCompletion"]],
  act_search_reliquary_tent: ["Search", "Light", ["persistentCompletion"]],
  act_search_quartermaster_tent: ["Search", "Light", ["loopLocalPhysicalOutcome", "persistentCompletion"]],
  act_get_better_sword: ["Gather", "Light", ["loopLocalPhysicalOutcome", "persistentMastery"]],
  act_rare_magic_shelf: ["Study", "None", ["persistentCompletion"]],
  act_stolen_grimoires: ["Study", "None", ["persistentCompletion"]],
  act_tower_field_library: ["Study", "None", ["persistentCompletion"]],
  act_vane_master_folios: ["Study", "None", ["persistentCompletion"]],
  act_explore_amulet_hollow: ["Explore", "Light", ["persistentProgress", "persistentCompletion", "persistentMastery"]],
  act_explore_forest_path: ["Explore", "Light", ["persistentProgress", "persistentCompletion", "persistentMastery"]],
  act_explore_village_bellhollow: ["Explore", "Light", ["persistentProgress", "persistentCompletion", "persistentMastery"]],
  act_explore_wizard_tower_outer: ["Explore", "Light", ["persistentProgress", "persistentCompletion", "persistentMastery"]],
};

for (const skill of ["swordsmanship", "sneaking", "tracking", "hunting", "mycology", "herbology", "alchemy", "magic_sense"]) {
  expectedActions[`act_learn_technique_${skill}`] = ["Social", "None", ["persistentCompletion"]];
}

for (const school of ["life", "evocation", "manaControl", "magitek", "transmutation", "manaFusion"]) {
  expectedActions[`act_scroll_${school}_false_lead`] = ["Search", "Light", ["persistentProgress", "persistentCompletion"]];
  expectedActions[`act_scroll_${school}_intro`] = ["Social", "None", ["persistentCompletion"]];
  expectedActions[`act_scroll_${school}_observe`] = ["Explore", "Light", ["persistentProgress", "persistentCompletion"]];
  expectedActions[`act_scroll_${school}_gather`] = ["Gather", "Light", ["loopLocalPhysicalOutcome"]];
  expectedActions[`act_scroll_${school}_trial`] = ["Study", "None", ["persistentCompletion"]];
  expectedActions[`act_scroll_${school}_reward`] = ["Study", "None", ["persistentCompletion"]];
}

describe("Slice 2 action semantics", () => {
  it("supports exactly the canonical category, exertion and persistence vocabularies", () => {
    expect(ACTION_CATEGORIES).toEqual([
      "Explore", "Search", "Gather", "Hunt", "Combat", "Craft", "Study", "Train",
      "Social", "Stealth", "Travel", "Rest", "Consume", "Treat", "Utility",
    ]);
    expect(ACTION_EXERTIONS).toEqual(["None", "Light", "Moderate", "Heavy", "Extreme"]);
    expect(ACTION_PERSISTENCE_SEMANTICS).toEqual([
      "loopLocalPhysicalOutcome", "persistentProgress", "persistentCompletion", "persistentMastery",
    ]);
  });

  it("accepts every canonical category and exertion value", () => {
    for (const category of ACTION_CATEGORIES) {
      const content = cloneContent(loadContent());
      content.actions.act_gather_wood.category = category;
      expect(() => validateEditableContent(content), category).not.toThrow();
    }
    for (const exertion of ACTION_EXERTIONS) {
      const content = cloneContent(loadContent());
      content.actions.act_gather_wood.exertion = exertion;
      expect(() => validateEditableContent(content), exertion).not.toThrow();
    }
  });

  it("accepts independent persistence combinations, including an explicit empty set", () => {
    const combinations = 1 << ACTION_PERSISTENCE_SEMANTICS.length;
    for (let mask = 0; mask < combinations; mask += 1) {
      const persistence = ACTION_PERSISTENCE_SEMANTICS.filter((_, index) => (mask & (1 << index)) !== 0);
      const content = cloneContent(loadContent());
      content.actions.act_gather_wood.persistence = [...persistence];
      expect(() => validateEditableContent(content), persistence.join("+") || "empty").not.toThrow();
    }
  });

  it("resolves legacy content through compatibility defaults without inference", () => {
    const incidental = {
      id: "act_fight_bandit_sentry",
      displayName: "Obviously dangerous combat",
      actionKind: "gather",
      animationCategory: "combat_melee",
      category: undefined,
      exertion: undefined,
      persistence: undefined,
    };
    expect(resolveActionSemantics(incidental)).toEqual({
      category: "Utility",
      exertion: "None",
      persistence: [],
    });
  });

  it("keeps category, exertion and persistence orthogonal", () => {
    const base = {
      category: "Study" as const,
      exertion: "Light" as const,
      persistence: ["persistentProgress", "persistentCompletion"] as ActionPersistenceSemantic[],
    };
    expect(resolveActionSemantics(base, { category: "Combat" })).toEqual({
      category: "Combat",
      exertion: "Light",
      persistence: ["persistentProgress", "persistentCompletion"],
    });
    expect(resolveActionSemantics(base, { exertion: "Extreme" })).toEqual({
      category: "Study",
      exertion: "Extreme",
      persistence: ["persistentProgress", "persistentCompletion"],
    });
    expect(resolveActionSemantics({ ...base, persistence: [] })).toEqual({
      category: "Study",
      exertion: "Light",
      persistence: [],
    });
  });

  it("classifies the complete action inventory exactly", () => {
    const content = loadContent();
    expect(Object.keys(expectedActions)).toHaveLength(208);
    expect(Object.keys(content.actions).sort()).toEqual(Object.keys(expectedActions).sort());

    for (const [id, [category, exertion, persistence]] of Object.entries(expectedActions)) {
      const action = content.actions[id];
      expect(action.category, `${id} category`).toBe(category);
      expect(action.exertion, `${id} exertion`).toBe(exertion);
      expect(action.persistence, `${id} persistence`).toEqual(persistence);
      expect(resolveActionSemantics(action), `${id} resolved semantics`).toEqual({
        category,
        exertion,
        persistence,
      });
    }
  });

  it("inherits ordinary method semantics and applies only the shipped overrides", () => {
    const content = loadContent();
    const ordinary = content.actions.act_gather_wood;
    expect(resolveActionSemantics(ordinary, ordinary.methods[0])).toEqual(resolveActionSemantics(ordinary));

    const sentry = content.actions.act_fight_bandit_sentry;
    const sword = sentry.methods.find((method) => method.id === "method_sword")!;
    const evocation = sentry.methods.find((method) => method.id === "method_evocation")!;
    const slip = sentry.methods.find((method) => method.id === "method_slip_past")!;
    expect(resolveActionSemantics(sentry, sword)).toEqual({
      category: "Combat", exertion: "Extreme",
      persistence: ["loopLocalPhysicalOutcome", "persistentCompletion", "persistentMastery"],
    });
    expect(resolveActionSemantics(sentry, evocation)).toEqual({
      category: "Combat", exertion: "Heavy",
      persistence: ["loopLocalPhysicalOutcome", "persistentCompletion", "persistentMastery"],
    });
    expect(resolveActionSemantics(sentry, slip)).toEqual({
      category: "Stealth", exertion: "Moderate",
      persistence: ["loopLocalPhysicalOutcome", "persistentCompletion", "persistentMastery"],
    });

    const vane = content.actions.act_confront_wizard;
    const force = vane.methods.find((method) => method.id === "m_disrupt_by_force")!;
    expect(resolveActionSemantics(vane, force)).toEqual({
      category: "Combat", exertion: "Heavy",
      persistence: ["loopLocalPhysicalOutcome", "persistentMastery"],
    });

    const overrideMethods = Object.values(content.actions).flatMap((action) =>
      action.methods
        .filter((method) => method.category !== undefined || method.exertion !== undefined)
        .map((method) => `${action.id}/${method.id}`),
    );
    expect(overrideMethods.sort()).toEqual([
      "act_confront_wizard/m_disrupt_by_force",
      "act_fight_bandit_sentry/method_evocation",
      "act_fight_bandit_sentry/method_slip_past",
      "act_identify_sema_inkcap/m_compare_sema_inkcap",
    ]);
  });

  it("keeps generated Explore, system study and TravelEdge semantics on their existing primitives", () => {
    const content = loadContent();
    const explores = Object.values(content.actions).filter((action) => action.actionKind === "explore");
    expect(explores.map((action) => action.id).sort()).toEqual([
      "act_explore_amulet_hollow",
      "act_explore_forest_path",
      "act_explore_village_bellhollow",
      "act_explore_wizard_tower_outer",
    ]);
    for (const action of explores) {
      expect(resolveActionSemantics(action)).toEqual({
        category: "Explore", exertion: "Light",
        persistence: ["persistentProgress", "persistentCompletion", "persistentMastery"],
      });
    }

    for (const school of Object.values(content.schools)) {
      expect(resolveActionSemantics(school.studySemantics ?? {}), school.id).toEqual({
        category: "Study", exertion: "None", persistence: ["persistentProgress"],
      });
    }
    for (const region of Object.values(content.regions)) {
      for (const edge of region.travelEdges) {
        expect(resolveActionSemantics(edge), `${region.id} -> ${edge.toRegionId}`).toEqual({
          category: "Travel", exertion: "Light",
          persistence: ["loopLocalPhysicalOutcome", "persistentMastery"],
        });
      }
    }
    expect(Object.keys(content.actions).some((id) => id.includes("generator"))).toBe(false);
  });

  it("accepts legacy resolved overrides with missing semantics and rejects invalid declared values", () => {
    const legacy = cloneContent(loadContent());
    const action = legacy.actions.act_gather_wood;
    delete action.category;
    delete action.exertion;
    delete action.persistence;
    expect(validateEditableContent(legacy)).toBe(legacy);
    expect(resolveActionSemantics(action)).toEqual({ category: "Utility", exertion: "None", persistence: [] });

    const badCategory = cloneContent(loadContent()) as any;
    badCategory.actions.act_gather_wood.category = "Danger";
    expect(() => validateEditableContent(badCategory)).toThrow(/invalid category/i);

    const badExertion = cloneContent(loadContent()) as any;
    badExertion.actions.act_gather_wood.exertion = "Risky";
    expect(() => validateEditableContent(badExertion)).toThrow(/invalid exertion/i);

    const badPersistence = cloneContent(loadContent()) as any;
    badPersistence.actions.act_gather_wood.persistence = ["persistentProgress", "forever"];
    expect(() => validateEditableContent(badPersistence)).toThrow(/invalid persistence/i);
  });

  it("does not feed semantics into timing, costs, grants, Mastery or availability", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_fight_bandit_sentry;
    const method = action.methods.find((candidate) => candidate.id === "method_sword")!;
    g.state.loop.worldState.has_sword = true;
    g.state.loop.worldState.sentry_down = false;

    const beforeTime = effectiveActionTimeSec(g.state, g.content, action, method);
    const beforeMastery = actionMasteryBreakdown(g.state, g.content, action, method);
    const beforeCosts = method.costs;
    const beforeGrants = method.grants;
    const beforeReady = g.actionReady(action);

    action.category = "Social";
    action.exertion = "None";
    action.persistence = [];
    method.category = "Utility";
    method.exertion = "Extreme";

    expect(effectiveActionTimeSec(g.state, g.content, action, method)).toBe(beforeTime);
    expect(actionMasteryBreakdown(g.state, g.content, action, method)).toEqual(beforeMastery);
    expect(method.costs).toBe(beforeCosts);
    expect(method.grants).toBe(beforeGrants);
    expect(g.actionReady(action)).toBe(beforeReady);
    expect(g.performAction(action.id, method.id)).toBe(true);
    expect(g.state.loop.activeTask?.kind).toBe("action");
    expect(g.state.loop.activeTask?.methodId).toBe(method.id);
  });

  it("does not feed TravelEdge semantics into existing travel behavior", () => {
    const g = veteranTestGame();
    const edge = g.content.regions.amulet_hollow.travelEdges.find(
      (candidate) => candidate.toRegionId === "village_bellhollow",
    )!;
    const before = effectiveTravelTimeSec(g.state, g.content, edge.baseTimeCostSec, "amulet_hollow");
    g.state.flags["map_known_village_bellhollow"] = true;
    edge.category = "Combat";
    edge.exertion = "Extreme";
    edge.persistence = [];
    expect(effectiveTravelTimeSec(g.state, g.content, edge.baseTimeCostSec, "amulet_hollow")).toBe(before);
    expect(g.travelTo(edge.toRegionId)).toBe(true);
    expect(g.state.loop.activeTask).toMatchObject({
      kind: "travel",
      id: edge.toRegionId,
      totalLoopSec: before,
    });
  });
});
