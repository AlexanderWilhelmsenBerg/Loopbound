import { describe, expect, it } from "vitest";
import type { SchoolId } from "../src/model/types";
import { scrollQuests } from "../src/content/scrollQuests";
import { cloneContent } from "../src/content/runtimeOverrides";
import { LoopboundGame } from "../src/engine/LoopboundGame";
import { explorationActionId, explorationProgress } from "../src/engine/modifiers";
import { getSkillCompetence } from "../src/engine/skills";
import { newTestGame, skipDialogue } from "./helpers";

/** Drive the production game exclusively through player commands. In particular,
 * this route never assigns clocks, resources, Skills, Aptitudes or Knowledge. */
function noviceJourney() {
  const g = newTestGame();
  const completed: Record<string, number> = {};
  function complete(allowDeath = false) {
    const label = g.state.loop.activeTask?.label;
    skipDialogue(g);
    for (let i = 0; g.state.loop.activeTask && !g.state.loop.ended && i < 5; i++) {
      const remaining = g.state.loop.activeTask.remainingLoopSec;
      expect(remaining, `${label}: finite activity`).toBeGreaterThanOrEqual(0);
      g.advanceLoop(Math.max(remaining, 0.001));
      skipDialogue(g);
    }
    if (!allowDeath) expect(g.state.loop.ended, `${label}: survived`).toBeNull();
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
    expect(g.state.loop.doomClock.totalDurationSec).toBe(48 * 3600);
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
    for (let i = 0; g.state.persistent.aptitude[school].level < level && i < 160; i++) {
      if (g.state.loop.inLoopClockSec > 30 * 3600) { g.stopStudy(); freshCabinetLoop(); }
      if (!g.state.loop.activeTask) expect(g.startStudy(school), `${school} has a genuine first source`).toBe(true);
      g.advanceLoop(600); skipDialogue(g);
      expect(g.state.loop.ended, `${school} practice survived`).toBeNull();
      expect(g.state.loop.activeTask, `${school} requires the next formula before its tier cap`).not.toBeNull();
    }
    g.stopStudy();
    expect(g.state.persistent.aptitude[school].level, `${school} earned level`).toBeGreaterThanOrEqual(level);
  }
  function waitForCatastrophe(hours: number) {
    for (let i = 0; !g.state.loop.ended && i < 1500; i++) finish("act_practice_quiet_footwork", undefined, true);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.state.loop.inLoopClockSec).toBeCloseTo(hours * 3600, 4);
  }
  return { g, completed, finish, travel, reset, winHollow, practise, goHollow, goBellhollow,
    goForest, goCamp, gatherCommission, openCabinet, stockLongLoop, freshCabinetLoop, studyTo, waitForCatastrophe };
}

/** Hypothesis test only: these thresholds are not the shipping balance. */
function tryShorterClocks(prepared: LoopboundGame) {
  const content = cloneContent(prepared.content);
  const coupling = content.storyEvents.find(e => e.id === "evt_terminal_coupling_deadline");
  expect(coupling?.trigger.type).toBe("inLoopBoundary");
  if (coupling?.trigger.type !== "inLoopBoundary") throw new Error("Missing coupling boundary");
  coupling.trigger.sec = 5 * 3600;
  content.balance.doomClockTotalSec = 12 * 3600;
  content.catastropheProfiles.catastrophe_uncorrected.absoluteDeadlineSec = 12 * 3600;
  const oldForecast = content.storyEvents.find(e => e.id === "evt_old_catastrophe_window_passed");
  if (oldForecast?.trigger.type === "inLoopBoundary") oldForecast.trigger.sec = 12 * 3600;
  const g = new LoopboundGame(content);
  g.state = g.freshState();
  expect(g.importSave(prepared.exportSave())).toBe(true);
  const settle = () => {
    for (let i = 0; g.state.loop.activeTask && !g.state.loop.ended && i < 6; i++) {
      g.advanceLoop(Math.max(0.001, g.state.loop.activeTask.remainingLoopSec));
      skipDialogue(g);
    }
    expect(g.state.loop.activeTask).toBeNull();
  };
  const act = (id: string, method?: string) => {
    expect(g.performAction(id, method), id).toBe(true);
    settle();
  };
  const go = (region: string) => {
    expect(g.travelTo(region), region).toBe(true);
    settle();
  };
  const rewind = () => {
    if (!g.state.loop.ended) g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
  };
  rewind();
  expect(g.state.loop.doomClock.totalDurationSec).toBe(12 * 3600);
  act("act_overchannel");
  go("forest_path"); go("wizard_tower_outer");
  for (let i = 0; i < 4; i++) act("act_study_vane_ward");
  act("act_crack_tower_gate_lock"); go("wizard_tower_inner");
  act("act_release_vane_ward");
  for (const id of ["act_study_ritual_rings", "act_read_anchor_bindings", "act_trace_mana_flows",
    "act_run_scale_calculation", "act_fuse_the_proof", "act_read_candidate_screening", "act_read_vane_authorization"]) act(id);
  // The ward-investigation route misses the rescue, but its evidence carries.
  expect(g.state.loop.inLoopClockSec).toBeGreaterThan(5 * 3600);
  expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
  expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(false);
  const researchSec = g.state.loop.inLoopClockSec;
  go("wizard_tower_outer"); go("forest_path"); go("village_bellhollow");
  for (let i = 0; !g.state.loop.ended && i < 250; i++) act("act_practice_quiet_footwork");
  expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
  expect(g.state.loop.inLoopClockSec).toBeCloseTo(12 * 3600, 4);
  expect(g.state.persistent.journal.topics).toContain("knowledge_catastrophe_uncorrected_observed");
  expect(g.state.loop.worldState.terminal_coupling).toBe("coupled");
  rewind();
  go("forest_path"); go("wizard_tower_outer");
  act("act_crack_tower_gate_lock"); go("wizard_tower_inner");
  act("act_confront_wizard", "m_present_proof");
  const rescueSec = g.state.loop.inLoopClockSec;
  expect(rescueSec).toBeLessThan(5 * 3600);
  expect(g.state.loop.worldState.terminal_coupling).toBe("prevented");
  expect(g.state.loop.doomClock.totalDurationSec).toBe(120 * 3600);
  expect(g.state.loop.resources.sema_archive_key.eq(0)).toBe(true);
  expect(g.state.loop.worldState.ward_released).not.toBe(true);
  return { researchSec, rescueSec };
}

describe("Act-1 redesign integrated player journey", () => {
  it("earns the novice route, observes both endings, and repeats a faster remembered rescue without synthetic progression", () => {
    const route = noviceJourney();
    const { g, completed, finish, travel, reset, winHollow, practise, goHollow, goBellhollow,
      goForest, goCamp, gatherCommission, openCabinet, stockLongLoop, freshCabinetLoop, studyTo, waitForCatastrophe } = route;
    g.selectGender("boy"); skipDialogue(g);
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
    practise("tracking", "act_practice_tracking"); practise("mycology", "act_practice_mycology");
    for (let i = 0; i < 2; i++) finish("act_follow_animal_trail");
    goBellhollow(); finish("act_learn_hunting_from_toren");
    goHollow(); practise("hunting", "act_practice_hunting");
    goBellhollow(); finish("act_learn_field_dressing_from_toren");
    goHollow();
    finish("act_hunt_boar", "m_hunt_boar_prepared");
    finish("act_extract_boar_tusks", "m_extract_boar_tusks_carefully");
    finish("act_taste_hollow_lanterncap");
    finish("act_taste_unknown_fungus", undefined, true);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.persistent.journal.topics).toContain("topic_hollow_dark_ring");
    reset(); winHollow();
    finish("act_identify_sema_inkcap");
    while (explorationProgress(g.state, "amulet_hollow") < 75) finish(explorationActionId("amulet_hollow"));
    for (let i = 0; i < 2; i++) finish("act_forage_herbs");
    gatherCommission();
    for (let i = 0; i < 2; i++) finish("act_fill_water_at_hollow_spring");
    goBellhollow(); finish("act_sell_herbs"); openCabinet();
    finish("act_lecture_glyphs"); finish("act_lecture_life");
    for (let i = 0; i < 4; i++) finish("act_read_magic_foundation_glyphs");
    finish("act_find_sema_reference_scrolls");

    goForest();
    for (let i = 0; i < 4; i++) finish("act_trace_camp_approach");
    goCamp();
    expect(g.state.loop.worldState.camp_infiltrated).toBe(true);
    finish("act_search_command_tent");
    expect(g.state.flags.bandit_wall_cleared).toBe(true);
    goBellhollow(); finish("act_listen_gossip");
    expect(g.state.persistent.lore).toContain("lore_vane_kindness");

    // Scrolls are earned by separate physical windows across actual resets.
    studyTo("glyphs", 1);
    goHollow(); finish("act_watch_hollow_shrine_glyphs");
    expect(g.performAction("act_read_hollow_shrine_glyphs")).toBe(false);
    reset();
    finish("act_read_hollow_shrine_glyphs"); studyTo("glyphs", 2);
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
    for (const school of ["evocation", "manaControl", "life", "magitek", "transmutation", "manaFusion"] as const) {
      const quest = scrollQuests.find(q => q.school === school)!;
      const id = `act_scroll_${school}`;
      reset();
      questTravel(quest.intro.regionId); finish(`${id}_intro`);
      questTravel(quest.observe.regionId); finish(`${id}_observe`);
      questTravel(quest.gather.regionId);
      expect(g.performAction(`${id}_gather`)).toBe(false);
      reset();
      questTravel(quest.trial.regionId);
      expect(g.performAction(`${id}_trial`)).toBe(false); // No current sample.
      questTravel(quest.gather.regionId); finish(`${id}_gather`);
      questTravel(quest.trial.regionId); finish(`${id}_trial`);
      expect(g.state.flags[`magic_${school}_foundation_known`]).toBe(true);
      studyTo(school, 1);
      expect(g.performAction(`${id}_reward`)).toBe(false); // Cannot reuse a spent experiment.
      reset();
      expect(g.state.loop.resources[`scroll_${school}_supply`].eq(0)).toBe(true);
      questTravel(quest.gather.regionId); finish(`${id}_gather`);
      questTravel(quest.reward.regionId); finish(`${id}_reward`);
      expect(g.state.persistent.journal.topics).toContain(`topic_scroll_${school}_reward`);
      studyTo(school, 2);
    }
    expect(g.state.flags.magic_reference_sources_legacy).not.toBe(true);
    questTravel("bandit_camp");
    finish("act_stolen_grimoires", "m_learn_transmutation_tier_3");
    studyTo("transmutation", 3);
    const pacing = tryShorterClocks(g);
    expect(pacing.rescueSec).toBeLessThan(pacing.researchSec);

    // A researched rescue is obtained through actual evidence and actual mana.
    freshCabinetLoop(); goHollow(); finish("act_overchannel");
    expect(g.state.loop.resources.mana.toNumber()).toBeGreaterThanOrEqual(30);
    goForest(); travel("wizard_tower_outer");
    for (let i = 0; i < 4; i++) finish("act_study_vane_ward");
    finish("act_crack_tower_gate_lock"); travel("wizard_tower_inner");
    finish("act_release_vane_ward");
    expect(g.state.loop.worldState.ward_released).toBe(true);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(48 * 3600);
    for (const action of ["act_study_ritual_rings", "act_read_anchor_bindings", "act_trace_mana_flows",
      "act_run_scale_calculation", "act_fuse_the_proof", "act_read_candidate_screening", "act_read_vane_authorization"]) finish(action);
    expect(g.state.persistent.journal.topics).toContain("evidence_unified_proof");
    expect(g.state.flags.act1_complete).not.toBe(true);
    finish("act_confront_wizard", "m_present_proof");
    const researchedRescue = g.state.loop.inLoopClockSec;
    expect(g.state.loop.inLoopClockSec).toBeLessThan(36 * 3600);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(120 * 3600);
    expect(completed.act_deliver_sema_materials).toBeGreaterThanOrEqual(2);

    // First observe the uncorrected ending, then use the legitimately earned
    // save for a direct rescue and the comparison against that old forecast.
    reset(); stockLongLoop(); waitForCatastrophe(48);
    expect(g.state.persistent.journal.topics).toContain("knowledge_catastrophe_uncorrected_observed");
    expect(g.importSave(g.exportSave())).toBe(true);
    reset();
    travel("forest_path"); travel("wizard_tower_outer");
    finish("act_crack_tower_gate_lock"); travel("wizard_tower_inner");
    finish("act_confront_wizard", "m_present_proof");
    const optimizedRescue = g.state.loop.inLoopClockSec;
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
    expect(g.state.loop.doomClock.totalDurationSec).toBe(48 * 3600);
    // An idle player still does not advance the world's clock.
    g.advanceLoop(120 * 3600);
    expect(g.state.loop.inLoopClockSec).toBe(0);
  }, 20_000);
});
