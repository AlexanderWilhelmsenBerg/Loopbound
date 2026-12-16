import { describe, expect, it } from "vitest";
import type { PacingPreset, SchoolId } from "../src/model/types";
import { scrollQuests } from "../src/content/scrollQuests";
import { explorationActionId, explorationProgress } from "../src/engine/modifiers";
import { getSkillCompetence } from "../src/engine/skills";
import { newTestGame, skipDialogue } from "./helpers";

/** Drive the production game exclusively through player commands. In particular,
 * this route never assigns clocks, resources, Skills, Aptitudes or Knowledge. */
function noviceJourney(preset: PacingPreset) {
  const g = newTestGame();
  const completed: Record<string, number> = {};
  const worldHours = preset === "shortClock" ? 12 : 48;
  function complete(allowDeath = false) {
    const label = g.state.loop.activeTask?.label;
    skipDialogue(g);
    for (let i = 0; g.state.loop.activeTask && !g.state.loop.ended && i < 5; i++) {
      const remaining = g.state.loop.activeTask.remainingLoopSec;
      expect(remaining, `${label}: finite activity`).toBeGreaterThanOrEqual(0);
      g.advanceLoop(Math.max(remaining, 0.001));
      skipDialogue(g);
    }
    if (!allowDeath) expect(g.state.loop.ended, `${label}: survived loop ${g.state.loop.loopNumber} at ${Math.round(g.state.loop.inLoopClockSec)}s`).toBeNull();
    expect(g.state.loop.activeTask, `${label}: settled`).toBeNull();
  }
  function finish(action: string, method?: string, allowDeath = false) {
    expect(g.performAction(action, method), `${action}/${method ?? "default"} in ${g.state.loop.currentRegionId}`).toBe(true);
    complete(allowDeath);
    if (!g.state.loop.ended) completed[action] = (completed[action] ?? 0) + 1;
  }
  function travel(region: string) {
    expect(g.travelTo(region), `${g.state.loop.currentRegionId} -> ${region}`).toBe(true);
    complete();
    expect(g.state.loop.currentRegionId).toBe(region);
  }
  function reset() {
    if (!g.state.loop.ended) g.voluntaryReset();
    expect(g.state.loop.ended).not.toBeNull();
    g.beginNextLoop(); skipDialogue(g);
    expect(g.state.loop.currentRegionId).toBe("amulet_hollow");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(worldHours * 3600);
    for (const resource of ["inkcap_sample", "boar_carcass", "intact_boar_tusk_pair", "sema_archive_key"]) {
      expect(g.state.loop.resources[resource].toNumber(), `${resource} resets`).toBe(0);
    }
    expect(g.state.loop.worldState.camp_infiltrated).not.toBe(true);
    expect(g.state.loop.worldState.ward_released).not.toBe(true);
  }
  function heal() {
    for (let i = 0; g.state.loop.health < 100 && i < 10; i++) finish("act_rest_tend_self");
    expect(g.state.loop.health).toBe(100);
  }
  function winHollow() {
    for (let attempt = 0; attempt < 12; attempt++) {
      if (!g.state.flags.known_old_campsite_sword) {
        finish("act_hide_in_hollow", "m_hide");
        finish("act_scavenge_sword", "m_scavenge");
      } else {
        finish("act_get_known_sword");
      }
      finish("act_fight_bandit_sentry", "method_sword", true);
      if (g.state.loop.ended) { reset(); continue; }
      expect(g.state.loop.worldState.path_open).toBe(true);
      heal(); return;
    }
    throw new Error("The unchanged sentry must be beatable through earned practice.");
  }
  function practise(skill: string, action: string) {
    for (let i = 0; getSkillCompetence(g.state, skill) < 5 && i < 50; i++) finish(action);
    expect(getSkillCompetence(g.state, skill), `${skill} earned through practice`).toBeGreaterThanOrEqual(5);
  }
  function goHollow() {
    if (g.state.loop.currentRegionId === "wizard_tower_inner") travel("wizard_tower_outer");
    if (g.state.loop.currentRegionId === "wizard_tower_outer" || g.state.loop.currentRegionId === "bandit_camp") travel("forest_path");
    if (g.state.loop.currentRegionId !== "amulet_hollow") travel("amulet_hollow");
  }
  function goBellhollow() {
    if (g.state.loop.currentRegionId === "wizard_tower_inner") travel("wizard_tower_outer");
    if (g.state.loop.currentRegionId === "wizard_tower_outer" || g.state.loop.currentRegionId === "bandit_camp") travel("forest_path");
    if (g.state.loop.currentRegionId !== "village_bellhollow") travel("village_bellhollow");
  }
  function goForest() {
    if (g.state.loop.currentRegionId === "wizard_tower_inner") travel("wizard_tower_outer");
    if (g.state.loop.currentRegionId !== "forest_path") travel("forest_path");
  }
  function goCamp() {
    goForest(); travel("bandit_camp");
    if (!g.state.loop.worldState.camp_infiltrated) finish("act_infiltrate_bandit_camp");
  }
  function gatherCommission() {
    goHollow(); heal();
    finish("act_gather_sema_inkcap");

  }
  function openCabinet() {
    goBellhollow();
    finish("act_deliver_sema_materials");
    expect(g.state.loop.resources.sema_archive_key.toNumber()).toBe(1);
    finish("act_rare_magic_shelf", "m_open_magic_cabinet");
  }
  function stockLongLoop() {
    goHollow();
    finish("act_search_hollow_herbs");
    for (let i = 0; i < 4; i++) finish("act_forage_herbs");
    for (let i = 0; i < 5; i++) finish("act_fill_water_at_hollow_spring");
    goBellhollow();
    finish("act_sell_herbs"); finish("act_sell_herbs");
    for (let i = 0; i < 3; i++) finish("act_buy_travel_provisions");
  }
  function freshCabinetLoop() {
    reset();
    // Camp success retains a known route out; it does not grant a new sword,
    // key, carcass or permission to search this loop's guarded camp.
    expect(g.state.flags.bandit_wall_cleared).toBe(true);
    finish("act_get_known_sword");
    gatherCommission();
    for (let i = 0; i < 3; i++) finish("act_fill_water_at_hollow_spring");
    openCabinet();
  }
  function studyTo(school: SchoolId, level: number) {
    const restartPractice = school === "glyphs" ? reset : freshCabinetLoop;
    for (let i = 0; g.state.persistent.aptitude[school].level < level && i < 160; i++) {
      if (g.state.loop.inLoopClockSec > (preset === "shortClock" ? 10.5 : 30) * 3600) { g.stopStudy(); restartPractice(); }
      if (!g.state.loop.activeTask) expect(g.startStudy(school), `${school} has a genuine first source`).toBe(true);
      g.advanceLoop(900); skipDialogue(g);
      if (g.state.loop.ended) {
        expect(g.state.loop.ended.cause, `${school} exercise backfired`).toBe("death");
        restartPractice();
        continue;
      }
      if (g.state.persistent.aptitude[school].level < level) {
        expect(g.state.loop.activeTask, `${school} requires the next formula before its tier cap`).not.toBeNull();
      }
    }
    g.stopStudy();
    expect(g.state.persistent.aptitude[school].level, `${school} earned level`).toBeGreaterThanOrEqual(level);
  }
  function waitForCatastrophe(hours: number) {
    for (let i = 0; !g.state.loop.ended && i < 1500; i++) finish("act_practice_quiet_footwork", undefined, true);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.state.loop.inLoopClockSec).toBeCloseTo(hours * 3600, 4);
  }
  return { g, completed, worldHours, finish, travel, reset, winHollow, practise, goHollow, goBellhollow,
    goForest, goCamp, gatherCommission, openCabinet, stockLongLoop, freshCabinetLoop, studyTo, waitForCatastrophe };
}

describe("Act-1 redesign integrated player journey", () => {
  it.each([
    ["standard", false],
    ["shortClock", false],
    ["shortClock", true],
  ] as const)("%s (false leads and wrong trials: %s) earns both endings and rescues from a new character", (preset, mistakes) => {
    const route = noviceJourney(preset);
    const short = preset === "shortClock";
    const { g, completed, worldHours, finish, travel, reset, winHollow, practise, goHollow, goBellhollow,
      goForest, goCamp, gatherCommission, openCabinet, stockLongLoop, freshCabinetLoop, studyTo, waitForCatastrophe } = route;
    g.selectGender(mistakes ? "girl" : "boy", preset); skipDialogue(g);
    while (2700 - g.state.loop.inLoopClockSec > 420) finish("act_walk_with_wren", "m_walk");
    expect(g.performAction("act_search_hedgerow", "m_search_hedge")).toBe(true);
    g.advanceLoop(2700 - g.state.loop.inLoopClockSec); skipDialogue(g);
    expect(g.state.loop.worldState.raid_happened).toBe(true);
    finish("act_follow_bandits", "m_follow");
    for (const region of ["orchard_gate", "briar_lane", "creek_ford"]) travel(region);
    finish("act_read_creek_trail", "m_read_creek");
    travel("fallen_oak"); travel("amulet_hollow");
    finish("act_search_hollow", "m_search"); finish("act_wear_amulet", "m_wear");
    expect(g.state.flags.wore_amulet_once).toBe(true);
    expect(g.travelTo("forest_path")).toBe(false);
    expect(g.state.persistent.aptitude.glyphs.level).toBe(0);
    expect(getSkillCompetence(g.state, "sneaking")).toBe(0);
    winHollow();

    // The new field sources are discovered on actual ground, over several
    // loops. Surveying does not grant any of the competence they require.
    for (let loop = 0; explorationProgress(g.state, "amulet_hollow") < 60 && loop < 5; loop++) {
      for (let sweep = 0; sweep < 2; sweep++) finish(explorationActionId("amulet_hollow"));
      if (explorationProgress(g.state, "amulet_hollow") < 60) { reset(); winHollow(); }
    }
    expect(g.state.persistent.journal.topics).toContain("poi_hollow_game_trail");
    for (const skill of ["tracking", "mycology", "hunting"]) expect(getSkillCompetence(g.state, skill)).toBe(0);
    for (let i = 0; i < 2; i++) finish("act_forage_herbs");
    finish("act_fill_water_at_hollow_spring");
    goBellhollow();
    finish("act_learn_tracking_from_toren"); finish("act_learn_mycology_from_maren");
    finish("act_learn_quiet_footwork_from_serah"); finish("act_ask_sema_about_archive");
    practise("sneaking", "act_practice_quiet_footwork");
    goHollow();
    practise("mycology", "act_practice_mycology");
    finish("act_track_compare_hollow_prints");
    goForest(); finish("act_track_check_forest_crossing");
    goHollow();
    finish("act_follow_animal_trail");
    expect(getSkillCompetence(g.state, "tracking")).toBeGreaterThanOrEqual(5);
    if (short) { reset(); winHollow(); }
    goBellhollow(); finish("act_learn_hunting_from_toren");
    goHollow(); practise("hunting", "act_practice_hunting");
    goBellhollow(); finish("act_learn_field_dressing_from_toren");
    if (short) { reset(); winHollow(); }
    goHollow();
    finish("act_hunt_boar", "m_hunt_boar_prepared");
    finish("act_extract_boar_tusks", "m_extract_boar_tusks_carefully");
    finish("act_taste_hollow_lanterncap");
    finish("act_taste_unknown_fungus", undefined, true);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.persistent.journal.topics).toContain("topic_hollow_dark_ring");
    reset(); winHollow();
    finish("act_identify_sema_inkcap");
    for (let i = 0; i < 2; i++) finish("act_forage_herbs");
    gatherCommission();
    for (let i = 0; i < 2; i++) finish("act_fill_water_at_hollow_spring");
    goBellhollow(); finish("act_sell_herbs");
    expect(g.state.loop.resources.gold.gte(5)).toBe(true);
    for (const [action, school] of [
      ["act_lecture_glyphs", "glyphs"], ["act_lecture_life", "life"], ["act_visit_tinker", "magitek"],
    ] as const) {
      expect(g.performAction(action)).toBe(false);
      expect(g.startStudy(school)).toBe(false);
    }
    openCabinet();
    finish("act_read_magic_foundation_glyphs");
    expect(g.startStudy("glyphs")).toBe(false);
    finish("act_find_sema_reference_scrolls");

    if (short) { reset(); winHollow(); }
    goForest();
    for (let i = 0; i < 4; i++) finish("act_trace_camp_approach");
    goCamp();
    expect(g.state.loop.worldState.camp_infiltrated).toBe(true);
    finish("act_search_command_tent");
    expect(g.state.flags.bandit_wall_cleared).toBe(true);
    goBellhollow(); finish("act_listen_gossip");
    expect(g.state.persistent.lore).toContain("lore_vane_kindness");

    // Learn different marks from the same stone as its edge is restored.
    goHollow(); finish("act_practice_first_shrine_glyph");
    expect(g.performAction("act_study_glyph_margin")).toBe(false);
    studyTo("glyphs", 1);
    finish("act_study_glyph_margin");
    goBellhollow(); finish("act_ask_sema_about_first_working");
    reset(); winHollow();
    goHollow(); finish("act_watch_hollow_shrine_glyphs");
    expect(g.performAction("act_test_glyph_release")).toBe(false);
    expect(g.performAction("act_clean_hollow_shrine_glyphs")).toBe(false);
    reset(); winHollow(); finish("act_test_glyph_release");
    expect(g.performAction("act_read_hollow_shrine_glyphs")).toBe(false);
    reset(); winHollow();
    finish("act_read_hollow_shrine_glyphs"); studyTo("glyphs", 2);
    goBellhollow(); finish("act_show_sema_shrine_words");
    expect(g.performAction("act_decipher_tower_lock_with_sema")).toBe(false);
    reset(); goForest(); travel("wizard_tower_outer");
    expect(g.performAction("act_crack_tower_gate_lock")).toBe(false);
    finish("act_copy_tower_lock");
    goBellhollow(); finish("act_decipher_tower_lock_with_sema");
    expect(g.state.flags.puzzle_tower_lock_solved).not.toBe(true);
    reset();
    goBellhollow();
    expect(g.performAction("act_scroll_life_intro")).toBe(false);
    finish("act_maren_request_wild_herbs");
    goHollow(); finish("act_identify_glassleaf"); finish("act_gather_glassleaf");
    goForest(); finish("act_identify_silverstitch"); finish("act_gather_silverstitch");
    goBellhollow(); finish("act_maren_lay_out_wild_herbs");
    expect(g.performAction("act_scroll_life_intro")).toBe(false);
    finish("act_brew_trail_dressing");
    expect(g.startStudy("life")).toBe(false);
    function questTravel(target: string) {
      if (g.state.loop.currentRegionId === target) return;
      const currentSite = scrollQuests.find(q => q.site?.id === g.state.loop.currentRegionId)?.site;
      if (currentSite) travel(currentSite.parent);
      if (target === "amulet_hollow") return goHollow();
      if (target === "village_bellhollow") return goBellhollow();
      if (target === "forest_path") return goForest();
      if (target === "bandit_camp") return goCamp();
      const site = scrollQuests.find(q => q.site?.id === target)?.site;
      if (!site) throw new Error(`Unknown scroll quest site: ${target}`);
      questTravel(site.parent);
      travel(site.id);
    }
    function readyAtBellRelay() {
      // Use the ferry's morning crossings to practise at the watch yard.
      questTravel("village_bellhollow");
      while (g.state.loop.inLoopClockSec < 7 * 3600) finish("act_practice_quiet_footwork");
      questTravel("bell_relay");
    }
    for (const school of ["evocation", "manaControl", "life", "magitek", "transmutation", "manaFusion"] as const) {
      const quest = scrollQuests.find(q => q.school === school)!;
      const id = `act_scroll_${school}`;
      reset();
      questTravel(quest.intro.regionId); finish(`${id}_intro`);
      questTravel(quest.observe.regionId);
      if (mistakes) {
        finish(`${id}_false_lead`);
        expect(g.state.persistent.journal.topics).toContain(`topic_scroll_${school}_false_lead`);
        expect(g.performAction(`${id}_observe`)).toBe(true);
        g.cancelTask();
        expect(g.performAction(`${id}_false_lead`)).toBe(false);
      }
      finish(`${id}_observe`);
      questTravel(quest.gather.regionId);
      finish(`${id}_gather`);
      expect(g.state.loop.resources[`scroll_${school}_supply`].eq(1)).toBe(true);
      reset();
      questTravel(quest.trial.regionId);
      expect(g.performAction(`${id}_trial`)).toBe(false); // No current sample.
      questTravel(quest.gather.regionId); finish(`${id}_gather`);
      questTravel(quest.trial.regionId);
      if (school === "magitek") {
        expect(g.performAction(`${id}_trial`)).toBe(false);
        readyAtBellRelay();
      }
      if (mistakes) {
        if (school === "transmutation") finish("act_scroll_transmutation_inspect_fracture", "m_scroll_transmutation_cut_face");
        else finish(`${id}_trial`, `m_scroll_${school}_try_alternative`);
        expect(g.state.persistent.journal.topics).toContain(`topic_scroll_${school}_wrong_approach`);
        expect(g.state.flags[`magic_${school}_foundation_known`]).not.toBe(true);
        reset(); questTravel(quest.gather.regionId); finish(`${id}_gather`);
        questTravel(quest.trial.regionId);
        if (school === "magitek") readyAtBellRelay();
      }
      if (school === "transmutation") finish("act_scroll_transmutation_inspect_fracture", "m_scroll_transmutation_cut_across");
      finish(`${id}_trial`);
      expect(g.state.flags[`magic_${school}_foundation_known`]).toBe(true);
      studyTo(school, 1);
      expect(g.performAction(`${id}_reward`)).toBe(false); // A working uses up its real material.
      reset();
      expect(g.state.loop.resources[`scroll_${school}_supply`].eq(0)).toBe(true);
      questTravel(quest.gather.regionId); finish(`${id}_gather`);
      questTravel(quest.reward.regionId);
      if (school === "magitek") readyAtBellRelay();
      if (school === "transmutation") finish("act_scroll_transmutation_inspect_fracture", "m_scroll_transmutation_cut_across");
      finish(`${id}_reward`);
      expect(g.state.persistent.journal.topics).toContain(`topic_scroll_${school}_reward`);
      studyTo(school, 2);
    }
    expect(g.state.flags.magic_reference_sources_legacy).not.toBe(true);
    questTravel("bandit_camp");
    finish("act_stolen_grimoires", "m_learn_transmutation_tier_3");
    studyTo("transmutation", 3);

    // A researched rescue is obtained through actual evidence and actual mana.
    freshCabinetLoop();
    // A practiced researcher can now make it in time. Spend twenty minutes
    // on another errand to exercise the missed-rescue branch on Short Clock.
    if (short) {
      finish("act_practice_quiet_footwork");
      finish("act_practice_quiet_footwork");
    }
    goHollow(); finish("act_overchannel");
    expect(g.state.loop.resources.mana.toNumber()).toBeGreaterThanOrEqual(30);
    goForest(); travel("wizard_tower_outer");
    for (let i = 0; i < 4; i++) finish("act_study_vane_ward");
    finish("act_crack_tower_gate_lock"); travel("wizard_tower_inner");
    finish("act_release_vane_ward");
    expect(g.state.loop.worldState.ward_released).toBe(true);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(worldHours * 3600);
    for (const action of ["act_study_ritual_rings", "act_read_anchor_bindings", "act_trace_mana_flows",
      "act_run_scale_calculation", "act_fuse_the_proof", "act_read_candidate_screening", "act_read_vane_authorization"]) finish(action);
    expect(g.state.persistent.journal.topics).toContain("evidence_unified_proof");
    expect(g.state.flags.act1_complete).not.toBe(true);
    let researchedRescue = g.state.loop.inLoopClockSec;
    if (short) {
      // The detour plus ward-and-proof research crosses the rescue boundary.
      // The proof and the actual apocalypse still teach a faster second trip.
      expect(researchedRescue).toBeGreaterThan(5 * 3600);
      expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
      expect(g.state.persistent.journal.topics).toContain("knowledge_terminal_coupling_observed");
      expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(false);
      goBellhollow(); waitForCatastrophe(worldHours);
    } else {
      finish("act_confront_wizard", "m_present_proof");
      researchedRescue = g.state.loop.inLoopClockSec;
      expect(researchedRescue).toBeLessThan(36 * 3600);
      expect(g.state.loop.doomClock.totalDurationSec).toBe(120 * 3600);
      // Witness the unchanged ending in a loop without an intervention.
      reset(); stockLongLoop(); waitForCatastrophe(worldHours);
    }
    expect(completed.act_deliver_sema_materials).toBeGreaterThanOrEqual(2);
    expect(g.state.persistent.journal.topics).toContain("knowledge_catastrophe_uncorrected_observed");
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.meta.pacingPreset).toBe(preset);
    reset();
    travel("forest_path"); travel("wizard_tower_outer");
    finish("act_crack_tower_gate_lock"); travel("wizard_tower_inner");
    finish("act_confront_wizard", "m_present_proof");
    const optimizedRescue = g.state.loop.inLoopClockSec;
    expect(g.state.loop.worldState.terminal_coupling).toBe("prevented");
    expect(optimizedRescue).toBeLessThan(researchedRescue);
    expect(optimizedRescue).toBeLessThanOrEqual(4815);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(120 * 3600);
    expect(g.state.loop.resources.sema_archive_key.toNumber()).toBe(0);
    expect(g.state.loop.worldState.ward_released).not.toBe(true);
    stockLongLoop(); waitForCatastrophe(120);
    for (const topic of ["knowledge_old_forecast_invalidated", "knowledge_catastrophe_corrected_observed",
      "knowledge_vane_acceleration_proven"]) expect(g.state.persistent.journal.topics).toContain(topic);
    expect(g.state.flags.act1_complete).toBe(true);
    reset();
    expect(g.state.flags.act1_complete).toBe(true);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(worldHours * 3600);
    // An idle player still does not advance the world's clock.
    g.advanceLoop(120 * 3600);
    expect(g.state.loop.inLoopClockSec).toBe(0);
  }, 20_000);
});
