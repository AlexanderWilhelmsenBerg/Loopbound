import { describe, expect, it } from "vitest";
import { journalOutcomes } from "../src/content/journalOutcomes";
import { rememberedTaskEvidence, recordCompletedAction } from "../src/content/rememberedTasks";
import { taskRemembered } from "../src/engine/taskMemory";
import { orchardQuest, rescueQuest, sideJournalQuests } from "../src/content/journalQuests";
import { collectJournalChanges } from "../src/engine/journalHistory";
import { D } from "../src/engine/num";
import { journalQuestEntries } from "../src/ui/journalQuestView";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";

type Game = ReturnType<typeof newTestGame>;

function finish(g: Game, id: string, method?: string) {
  expect(g.performAction(id, method), id).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
  skipDialogue(g);
}

function liveGame(regionId: string) {
  const g = veteranTestGame();
  Object.assign(g.state.flags, { bandit_wall_cleared: true, map_known_forest_path: true, map_known_village_bellhollow: true });
  g.state.loop.worldState.path_open = true;
  g.state.loop.currentRegionId = regionId;
  return g;
}

function quest(g: Game, id: string) {
  return journalQuestEntries(g).side.find((entry) => entry.id === id);
}

describe("Quest journal", () => {
  it("gives every unfinished objective a directional hint and follows the witnessed step", () => {
    for (const quest of [orchardQuest, rescueQuest, ...sideJournalQuests]) {
      for (const step of quest.steps) {
        if (step.status === "done" || step.status === "learned") continue;
        expect(step.hint?.trim(), quest.id + " · " + step.text).toBeTruthy();
      }
    }
    const g = liveGame("forest_path");
    expect(quest(g, "charcoal")).toBeUndefined();
    g.state.flags.orm_charcoal_order_known = true;
    expect(quest(g, "charcoal")?.hint).toContain("dust");
    g.state.flags.orm_alder_shelf_known = true;
    expect(quest(g, "charcoal")?.hint).toContain("alders");
    g.state.loop.resources.orm_charcoal_sack = D(1);
    expect(quest(g, "charcoal")?.hint).toContain("slate");
    expect(quest(g, "charcoal")?.detail).toBeUndefined();
    g.state.persistent.journal.topics.push("topic_poll_mill_round");
    expect(quest(g, "charcoal")?.detail).toContain("14:00");
  });

  it("uses the exact method costs and source after a specimen is found and handed over", () => {
    const g = liveGame("village_bellhollow");
    g.state.flags.sema_commission_known = true;
    expect(quest(g, "sema")?.preparing).toEqual([]);
    expect(quest(g, "sema")?.story.some(note => note.title === "Silver-gill inkcap")).toBe(false);
    g.state.flags.silver_gill_inkcap_identified = true;
    expect(quest(g, "sema")?.preparing).toMatchObject([{
      id: "inkcap_sample", amount: 1, ready: false, sources: [{ destination: { id: "amulet_hollow" } }],
    }]);
    g.state.loop.resources.inkcap_sample = D(1);
    expect(quest(g, "sema")?.methods[0]?.supplies).toMatchObject([{
      id: "inkcap_sample", amount: 1, ready: true, consumed: true, paid: false,
    }]);
    expect(g.performAction("act_deliver_sema_materials")).toBe(true);
    expect(g.state.loop.resources.inkcap_sample.eq(0)).toBe(true);
    expect(quest(g, "sema")).toMatchObject({ text: "Bring the fresh specimen to Sema.",
      methods: [{ supplies: [{ id: "inkcap_sample", paid: true }] }],
    });
  });

  it("keeps free and paid approaches distinct and withholds a story clue until it is learned", () => {
    const g = liveGame("village_bellhollow");
    g.state.flags.pike_rope_guide_known = true;
    expect(quest(g, "bell")?.methods).toMatchObject([
      { id: "m_refit_old_guide", supplies: [] },
      { id: "m_cut_new_guide", supplies: [{ id: "wood", amount: 1 }] },
    ]);
    expect(quest(g, "bell")?.story).toHaveLength(1);
    g.state.persistent.journal.topics.push("topic_pike_rope_guide");
    expect(quest(g, "bell")?.story).toHaveLength(2);
    g.state.loop.loopNumber = 1;
    expect(journalQuestEntries(g).main?.story.some(note => note.text.includes("The day ran again"))).toBe(false);
    g.state.loop.loopNumber = 2;
    expect(journalQuestEntries(g).main?.story.some(note => note.text.includes("The day ran again"))).toBe(true);
  });

  it("shows the chosen confrontation after its mana was paid", () => {
    const g = liveGame("wizard_tower_inner");
    g.state.loop.worldState.gate_open = true;
    g.state.persistent.aptitude.evocation.level = 3;
    g.state.persistent.aptitude.manaFusion.level = 2;
    g.state.loop.resources.mana = D(60);
    g.state.persistent.journal.topics.push(
      "topic_ritual_anchor", "evidence_unified_proof", "evidence_candidate_screening",
      "evidence_vane_authorization", "evidence_glyph_grammar", "evidence_living_anchor",
    );
    expect(journalQuestEntries(g).main?.methods.map(method => method.id)).toEqual(["m_present_proof"]);
    expect(g.performAction("act_confront_wizard", "m_disrupt_by_force")).toBe(true);
    expect(journalQuestEntries(g).main).toMatchObject({
      text: "Disrupt the ritual before it locks.",
      methods: [{ id: "m_disrupt_by_force", supplies: [{ id: "mana", amount: 60, paid: true }] }],
    });
  });

  it("keeps Maren’s next conversation among active leads after the first dressing", () => {
    const g = liveGame("village_bellhollow");
    g.state.flags.maren_wild_herbs_requested = true;
    g.state.flags.trail_dressing_recipe_known = true;
    expect(quest(g, "maren")).toMatchObject({ status: "active", actionId: "act_scroll_life_intro" });
    expect(quest(g, "scroll_life")).toBeUndefined();
    finish(g, "act_scroll_life_intro");
    expect(quest(g, "scroll_life")?.status).toBe("active");
  });

  it("files only completed projects and witnessed one-time outcomes under their own task", () => {
    const g = liveGame("forest_path");
    const { content, state } = g;
    for (const [id, evidence] of Object.entries(rememberedTaskEvidence)) {
      expect(content.actions[id], id).toBeDefined();
      for (const fact of evidence) {
        if (fact.type === "flag") expect(content.flagsDefined, id).toContain(fact.flag);
        if (fact.type === "journalTopic") expect(content.journalTopics[fact.topicId], id).toBeDefined();
      }
    }
    for (const id of recordCompletedAction) expect(content.actions[id], id).toBeDefined();
    // Gossip can give the same clue. Only doing the fieldwork completes this task.
    state.persistent.journal.topics.push("topic_bandit_movements");
    const scout = content.actions.act_scout_patrols;
    expect(taskRemembered(state, content, scout)).toBe(false);
    expect(g.performAction(scout.id)).toBe(true);
    g.advanceLoop(12);
    g.cancelTask();
    expect(taskRemembered(state, content, scout)).toBe(false);
    finish(g, scout.id);
    expect(taskRemembered(state, content, scout)).toBe(true);
    expect(taskRemembered(state, content, content.actions.act_eavesdrop_camp)).toBe(false);
    expect(g.visibleActions()).not.toContain(scout);
    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(taskRemembered(g.state, content, scout)).toBe(true);
    g.state.flags.known_old_campsite_sword = true;
    expect(g.visibleActions().map((a) => a.id)).toContain("act_get_known_sword");
  });

  it("authors objectives and witnessed outcomes against actual content", () => {
    const { content } = newTestGame();
    const events = new Set(content.storyEvents.map((event) => event.id));
    for (const def of [orchardQuest, rescueQuest, ...sideJournalQuests]) {
      for (const step of def.steps) {
        if (step.action) expect(content.actions[step.action], step.action).toBeDefined();
        if (step.region) expect(content.regions[step.region], step.region).toBeDefined();
        if (step.witnessed) expect(events.has(step.witnessed), step.witnessed).toBe(true);
        for (const condition of [...(def.introduced ?? []), ...(step.when ?? []), ...(step.unless ? [step.unless] : [])]) {
          if (condition.type === "journalTopic") expect(content.journalTopics[condition.topicId], condition.topicId).toBeDefined();
          if (condition.type === "resourceAtLeast") expect(content.resources[condition.resourceId], condition.resourceId).toBeDefined();
          if (condition.type === "flag") expect(content.flagsDefined, condition.flag).toContain(condition.flag);
          if (condition.type === "skillAtLeast") expect(content.skills[condition.skillId], condition.skillId).toBeDefined();
          if (condition.type === "loopState") expect(content.loopStateMachines[condition.machineId]?.states, condition.machineId).toContain(condition.state);
        }
      }
    }
    for (const outcome of journalOutcomes) {
      for (const id of outcome.events) expect(events.has(id), id).toBe(true);
    }
  });

  it("only starts the rescue after the witnessed raid", () => {
    const g = newTestGame();
    g.selectGender("girl");
    skipDialogue(g);
    expect(journalQuestEntries(g)).toMatchObject({
      main: { id: "orchard", destination: { here: true, name: "Orchard Row" } },
      side: [],
    });
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 2699;
    expect(g.performAction("act_walk_with_wren")).toBe(true);
    g.advanceLoop(1);
    skipDialogue(g);
    g.cancelTask();
    expect(journalQuestEntries(g).main).toMatchObject({ id: "rescue", actionId: "act_follow_bandits" });
    finish(g, "act_follow_bandits");
    expect(journalQuestEntries(g).main?.destination).toMatchObject({ id: "orchard_gate", blocked: false });
  });

  it("shows a known first leg, a blocked route, and a standalone cargo delivery", () => {
    const g = liveGame("wizard_tower_outer");
    g.state.flags.orm_charcoal_order_known = true;
    g.state.loop.resources.orm_charcoal_sack = D(1);
    g.state.loop.worldState.orm_shelf_closed_this_loop = true;
    expect(quest(g, "charcoal")).toMatchObject({
      status: "active",
      text: expect.stringContaining("Poll"),
      destination: { id: "village_bellhollow", firstLeg: "Forest Path", blocked: false },
    });
    g.state.loop.worldState.path_open = false;
    expect(quest(g, "charcoal")?.destination?.blocked).toBe(true);
    expect(journalQuestEntries(g).main?.destination?.id).toBe("amulet_hollow");
    delete g.state.flags.map_known_village_bellhollow;
    expect(quest(g, "charcoal")?.destination?.name).toBe("Bellhollow"); // Bellhollow is on the starting map.
  });

  it("preserves observed loop changes and separates replayable errands after reset", () => {
    const g = liveGame("village_bellhollow");
    finish(g, "act_inspect_pike_storm_bell");
    expect(quest(g, "bell")).toMatchObject({ status: "active", actionId: "act_fix_pike_rope_guide" });
    finish(g, "act_fix_pike_rope_guide", "m_refit_old_guide");
    expect(quest(g, "bell")?.status).toBe("done");
    expect(collectJournalChanges(g.state.loop)).toMatchObject({
      topicIds: expect.arrayContaining(["topic_pike_rope_guide", "topic_pike_storm_bell"]),
      outcomeIds: ["bell"],
    });
    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(collectJournalChanges(g.state.loop)).toEqual({ topicIds: [], loreIds: [], outcomeIds: [] });
    expect(g.state.persistent.loopHistory[0].journalChanges?.outcomeIds).toEqual(["bell"]);
    expect(quest(g, "bell")?.status).toBe("active");
    expect(g.state.persistent.journal.topics).toContain("topic_pike_rope_guide");
  });

  it("reports a late traveler only once the protagonist finds the body", () => {
    const g = liveGame("village_bellhollow");
    g.state.flags.bram_shelter_known = true;
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 6 * 3600 - 1;
    expect(g.performAction("act_listen_gossip")).toBe(true);
    g.advanceLoop(1);
    g.cancelTask();
    expect(g.state.loop.worldState.wounded_traveler).toBe("dead");
    expect(quest(g, "traveler")).toMatchObject({ status: "active", text: expect.stringContaining("split yew") });
    expect(collectJournalChanges(g.state.loop).outcomeIds).not.toContain("late_yew");
    g.state.loop.currentRegionId = "forest_path";
    finish(g, "act_find_bram_shelter", "m_return_to_bram_shelter");
    expect(quest(g, "traveler")?.status).toBe("nextLoop");
    expect(collectJournalChanges(g.state.loop).outcomeIds).toContain("late_yew");
  });

  it("uses the character’s observations rather than the silent terminal-coupling state", () => {
    const g = liveGame("village_bellhollow");
    g.state.loop.worldState.terminal_coupling = "coupled";
    expect(journalQuestEntries(g).main?.status).toBe("active");
    expect(collectJournalChanges(g.state.loop).outcomeIds).not.toContain("friend_late");
    g.state.loop.worldState.terminal_coupling_observed = true;
    expect(journalQuestEntries(g).main?.status).toBe("nextLoop");
    g.state.loop.worldState.terminal_coupling = "prevented";
    expect(journalQuestEntries(g).main?.status).toBe("done");
  });

  it("routes the gate copy through the shrine’s words and a visit to Sema", () => {
    const g = liveGame("wizard_tower_outer");
    Object.assign(g.state.flags, {
      tower_conversion_observed: true,
      magic_glyphs_foundation_known: true,
      school_glyphs_known: true,
    });
    g.state.persistent.aptitude.glyphs.level = 1;
    g.state.persistent.journal.topics.push("topic_wizard_trail", "poi_hollow_shrine");
    expect(journalQuestEntries(g).main?.actionId).toBe("act_copy_tower_lock");
    finish(g, "act_copy_tower_lock");
    expect(journalQuestEntries(g).main?.destination?.id).toBe("amulet_hollow");
    g.state.loop.currentRegionId = "amulet_hollow";
    expect(journalQuestEntries(g).main?.actionId).toBe("act_study_glyph_margin");
    finish(g, "act_study_glyph_margin");
    finish(g, "act_watch_hollow_shrine_glyphs");
    expect(journalQuestEntries(g).main).toMatchObject({ status: "nextLoop", detail: expect.stringContaining("glazed") });
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(journalQuestEntries(g).main?.actionId).toBe("act_test_glyph_release");
    finish(g, "act_test_glyph_release");
    expect(journalQuestEntries(g).main?.status).toBe("nextLoop");
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(journalQuestEntries(g).main?.actionId).toBe("act_read_hollow_shrine_glyphs");
    finish(g, "act_read_hollow_shrine_glyphs");
    expect(journalQuestEntries(g).main?.text).toContain("Schools");
    g.state.persistent.aptitude.glyphs.level = 2;
    g.state.loop.currentRegionId = "village_bellhollow";
    expect(journalQuestEntries(g).main?.actionId).toBe("act_decipher_tower_lock_with_sema");
    finish(g, "act_decipher_tower_lock_with_sema");
    expect(journalQuestEntries(g).main?.text).toContain("counterstroke");
  });

  it("records a repeated infiltration and a witnessed plea, without counting either as a rescue", () => {
    const g = liveGame("bandit_camp");
    g.state.loop.worldState.camp_entry_safe = true;
    finish(g, "act_infiltrate_bandit_camp");
    expect(g.state.loop.firedEvents).not.toContain("evt_camp_reveal");
    expect(collectJournalChanges(g.state.loop).outcomeIds).toContain("camp_entry");
    g.state.loop.currentRegionId = "wizard_tower_inner";
    g.state.loop.worldState.gate_open = true;
    g.state.persistent.journal.topics.push("topic_ritual_anchor");
    finish(g, "act_confront_wizard", "m_plead");
    expect(journalQuestEntries(g).main).toMatchObject({ status: "active", actionId: "act_read_candidate_screening" });
    expect(g.performAction("act_confront_wizard", "m_plead")).toBe(false);
    expect(collectJournalChanges(g.state.loop).outcomeIds).toContain("friend_plea");
    expect(collectJournalChanges(g.state.loop).outcomeIds).not.toContain("friend_safe");
  });

  it("shows the field lead without revealing what the player will find there", () => {
    const g = liveGame("forest_path");
    Object.assign(g.state.flags, { trail_dressing_recipe_known: true, scroll_life_lead: true, map_known_witch_clearing: true });
    expect(quest(g, "scroll_life")).toMatchObject({
      title: "Witch's Clearing",
      text: expect.stringContaining("green thread"),
      destination: { id: "witch_clearing" },
    });
    expect(quest(g, "scroll_life")?.text).not.toContain("hare");
    g.state.loop.currentRegionId = "witch_clearing";
    finish(g, "act_scroll_life_observe");
    expect(quest(g, "scroll_life")).toMatchObject({
      status: "active",
      text: expect.stringContaining("pulse-root"),
    });
  });

  it("keeps older loop records without guessing which changes they had", () => {
    const g = liveGame("forest_path");
    g.state.persistent.loopHistory = [
      { loopNumber: 1, cause: "death", inLoopDurationSec: 1200, muscleMemoryGained: "5", notable: ["A remembered attempt."], endedAtReal: 1 },
    ];
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.persistent.loopHistory[0].notable).toEqual(["A remembered attempt."]);
    expect(g.state.persistent.loopHistory[0].journalChanges).toBeUndefined();
  });
});
