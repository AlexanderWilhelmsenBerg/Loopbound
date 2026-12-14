import { describe, expect, it } from "vitest";
import { D } from "../src/engine/num";
import { scrollQuests } from "../src/content/scrollQuests";
import { availableFieldLeads, pausedScrollWork } from "../src/ui/fieldLeads";
import { locationRoutine } from "../src/ui/locationRoutine";
import { skipDialogue, veteranTestGame } from "./helpers";

function finish(g: ReturnType<typeof veteranTestGame>, action: string, method?: string) {
  expect(g.performAction(action, method)).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
  skipDialogue(g);
}

describe("field scrolls", () => {
  it.each(scrollQuests.filter(q => q.appointment))("records a readable $school appointment only after observation", ({ school, observe, appointment }) => {
    const g = veteranTestGame();
    const prefix = `scroll_${school}`;
    const observationTopic = `topic_${prefix}_observe`;
    const trial = `act_${prefix}_trial`;
    g.state.loop.currentRegionId = observe.regionId;
    g.state.flags[`${prefix}_lead`] = true;
    if (school === "life") g.state.flags.trail_dressing_recipe_known = true;

    expect(g.visibleActions().some(action => action.description?.includes("Finish before Day 1"))).toBe(false);
    expect(g.state.persistent.journal.topics).not.toContain(observationTopic);
    expect(g.visibleActions().some(action => action.id === trial)).toBe(false);

    finish(g, `act_${prefix}_observe`);
    expect(g.state.persistent.journal.topics).toContain(observationTopic);
    const boundary = g.content.storyEvents.find(event => event.id === `evt_${prefix}_working_window_closed`);
    if (boundary?.trigger.type !== "inLoopBoundary") throw new Error("Working window needs a strict boundary");
    const clock = new Date(boundary.trigger.sec * 1000).toISOString().slice(11, 16);
    const cutoff = `Finish before Day 1 · ${clock}.`;
    expect(g.content.journalTopics[observationTopic].entryText).toContain(cutoff);
    expect(g.content.journalTopics[observationTopic].entryText).toContain(appointment!.routine);
    expect(g.visibleActions().find(action => action.id === trial)?.description).toContain(cutoff);
    expect(boundary.hideActivity).toBe(true);

    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = boundary.trigger.sec;
    g.state.loop.resources[`${prefix}_supply`] = D(1);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(locationRoutine(g.state)).toBe(appointment!.after);
    for (const method of g.content.actions[trial].methods) {
      expect(g.methodBlockedReason(method)).toContain(appointment!.after);
      expect(g.performAction(trial, method.id)).toBe(false);
    }
    expect(g.state.loop.resources[`${prefix}_supply`].eq(1)).toBe(true);
  });

  it("allows an old save to use the unattended Charcoal Ring after the former cutoff", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "charcoal_ring";
    Object.assign(g.state.flags, { scroll_manaFusion_lead: true, scroll_manaFusion_observed: true });
    g.state.loop.worldState.scroll_manaFusion_closed_this_loop = true;
    g.state.loop.resolvedBoundaries.push("evt_scroll_manaFusion_working_window_closed");
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 6 * 3600;
    g.state.loop.resources.scroll_manaFusion_supply = D(1);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(pausedScrollWork(g, true)).toEqual([]);
    expect(availableFieldLeads(g, []).map(lead => lead.actionId)).toContain("act_scroll_manaFusion_trial");
    finish(g, "act_scroll_manaFusion_trial");
    expect(g.state.flags.magic_manaFusion_foundation_known).toBe(true);
  });

  it.each(scrollQuests)("remembers the $school detour without blocking a different lead", ({ school, observe }) => {
    const g = veteranTestGame();
    const prefix = `scroll_${school}`;
    const id = `act_${prefix}_false_lead`;
    g.state.loop.currentRegionId = observe.regionId;
    g.state.flags[`${prefix}_lead`] = true;
    const before = g.state.loop.inLoopClockSec;
    finish(g, id);
    expect(g.state.loop.inLoopClockSec - before).toBeGreaterThanOrEqual(2 * 3600);
    expect(g.state.persistent.journal.topics).toContain(`topic_${prefix}_false_lead`);
    expect(g.state.flags[`magic_${school}_foundation_known`]).not.toBe(true);
    expect(g.state.persistent.aptitude[school].xp.eq(0)).toBe(true);
    expect(g.state.loop.resources[`${prefix}_supply`].eq(0)).toBe(true);
    expect(g.performAction(`act_${prefix}_observe`)).toBe(true);
    g.cancelTask();
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(g.importSave(g.exportSave())).toBe(true);
    g.state.loop.currentRegionId = observe.regionId;
    expect(g.state.persistent.journal.topics).toContain(`topic_${prefix}_false_lead`);
    expect(g.performAction(id)).toBe(false);
    expect(g.performAction(`act_${prefix}_observe`)).toBe(true);
  });

  it.each([65, 95])("remembers %i minutes actually searched before the catastrophe", (room) => {
    const g = veteranTestGame();
    g.state.flags.scroll_life_lead = true;
    g.state.loop.currentRegionId = "witch_clearing";
    const limit = g.state.loop.doomClock.totalDurationSec;
    g.state.loop.inLoopClockSec = limit - room * 60;
    g.state.loop.doomClock.elapsedSec = g.state.loop.inLoopClockSec;
    expect(g.performAction("act_scroll_life_false_lead")).toBe(true);
    g.advanceLoop(room * 60);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.state.loop.inLoopClockSec).toBeCloseTo(limit);
    expect(g.state.persistent.journal.topics).not.toContain("topic_scroll_life_false_lead");
    g.beginNextLoop(); skipDialogue(g);
    g.state.loop.currentRegionId = "witch_clearing";
    expect(g.performAction("act_scroll_life_false_lead")).toBe(true);
    expect(g.state.loop.activeTask?.remainingLoopSec).toBeCloseTo((120 - room) * 60);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.persistent.journal.topics).toContain("topic_scroll_life_false_lead");
  });

  it("does not write off a lead just for cancelling or tapping restart", () => {
    const g = veteranTestGame();
    g.state.flags.scroll_life_lead = true;
    g.state.loop.currentRegionId = "witch_clearing";
    expect(g.performAction("act_scroll_life_false_lead")).toBe(true);
    g.advanceLoop(60 * 60);
    g.cancelTask();
    expect(g.state.persistent.journal.topics).not.toContain("topic_scroll_life_false_lead");
    expect(g.state.persistent.progress.work_scroll_life_false_lead).toBeCloseTo(50);
    expect(g.performAction("act_scroll_life_false_lead")).toBe(true);
    g.advanceLoop(15 * 60);
    expect(g.state.persistent.progress.work_scroll_life_false_lead).toBeCloseTo(62.5);
    g.cancelTask();
    expect(g.performAction("act_scroll_life_observe")).toBe(true);
  });

  it("spends a wrong attempt and teaches which current to follow without awarding a scroll", () => {
    const g = veteranTestGame();
    g.state.flags.trail_dressing_recipe_known = true;
    g.state.loop.currentRegionId = "witch_clearing";
    g.state.flags.scroll_life_lead = true;
    g.state.flags.scroll_life_observed = true;
    g.state.loop.resources.scroll_life_supply = D(1);
    finish(g, "act_scroll_life_trial", "m_scroll_life_try_alternative");
    expect(g.state.persistent.journal.topics).toContain("topic_scroll_life_wrong_approach");
    expect(g.state.persistent.journal.topics).not.toContain("topic_scroll_life_trial");
    expect(g.state.flags.magic_life_foundation_known).not.toBe(true);
    expect(g.state.loop.resources.scroll_life_supply.eq(0)).toBe(true);
    expect(g.performAction("act_scroll_life_trial")).toBe(false);
    g.state.loop.currentRegionId = "amulet_hollow";
    finish(g, "act_scroll_life_gather");
    g.state.loop.currentRegionId = "witch_clearing";
    finish(g, "act_scroll_life_trial", "m_scroll_life_trial");
    expect(g.state.flags.magic_life_foundation_known).toBe(true);
    expect(g.state.persistent.journal.topics).toContain("topic_scroll_life_trial");
    expect(g.state.loop.resources.scroll_life_supply.eq(0)).toBe(true);
  });

  it.each(scrollQuests)("allows $school work on the same day as observation with real materials", ({ school, observe, gather, trial }) => {
    const g = veteranTestGame();
    if (school === "life") g.state.flags.trail_dressing_recipe_known = true;
    const prefix = `scroll_${school}`;
    g.state.flags[`${prefix}_lead`] = true;
    if (gather.regionId === "bandit_camp") g.state.loop.worldState.camp_infiltrated = true;
    g.state.loop.currentRegionId = observe.regionId;
    finish(g, `act_${prefix}_observe`);
    g.state.loop.currentRegionId = gather.regionId;
    finish(g, `act_${prefix}_gather`);
    g.state.loop.currentRegionId = trial.regionId;
    if (school === "transmutation") finish(g, "act_scroll_transmutation_inspect_fracture", "m_scroll_transmutation_cut_across");
    finish(g, `act_${prefix}_trial`, `m_${prefix}_trial`);
    expect(g.state.flags[`magic_${school}_foundation_known`]).toBe(true);
    expect(g.state.loop.resources[`${prefix}_supply`].eq(0)).toBe(true);
    expect(g.state.loop.worldState["engine:magicInstability"]).toBeGreaterThan(0);
  });

  it("kills a strained practitioner before a field working can teach its formula", () => {
    const g = veteranTestGame();
    g.state.flags.trail_dressing_recipe_known = true;
    g.state.loop.currentRegionId = "witch_clearing";
    g.state.flags.scroll_life_observed = true;
    g.state.loop.resources.scroll_life_supply = D(1);
    g.state.loop.worldState["engine:magicInstability"] = 70;
    finish(g, "act_scroll_life_trial", "m_scroll_life_trial");
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.flags.school_life_known).toBeUndefined();
    expect(g.state.persistent.journal.topics).toContain("knowledge_magic_recoil");
    expect(g.state.persistent.journal.topics).not.toContain("topic_scroll_life_trial");
  });

  it("closes the witch's working window during an attempt without awarding the formula", () => {
    const g = veteranTestGame();
    g.state.flags.trail_dressing_recipe_known = true;
    g.state.loop.currentRegionId = "witch_clearing";
    g.state.flags.scroll_life_lead = true;
    g.state.flags.scroll_life_observed = true;
    g.state.loop.resources.scroll_life_supply = D(1);
    g.state.loop.inLoopClockSec = 2.5 * 3600;
    g.state.loop.doomClock.elapsedSec = 2.5 * 3600;
    expect(g.performAction("act_scroll_life_trial", "m_scroll_life_trial")).toBe(true);
    g.advanceLoop(2700);
    expect(g.state.loop.worldState.scroll_life_closed_this_loop).toBe(true);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.flags.magic_life_foundation_known).not.toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain("topic_scroll_life_trial");
  });

  it("settles a previously unobserved physical cutoff in an older imported save", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "witch_clearing";
    g.state.loop.resolvedBoundaries.push("evt_scroll_life_window_closed");
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 3 * 3600 + 1;
    expect(g.importSave(g.exportSave())).toBe(true);
    g.state.flags.scroll_life_lead = true;
    expect(g.state.loop.worldState.scroll_life_closed_this_loop).toBe(true);
    finish(g, "act_scroll_life_observe");
    g.state.loop.resources.scroll_life_supply = D(1);
    const method = g.content.actions.act_scroll_life_trial.methods[0];
    g.state.flags.trail_dressing_recipe_known = true;
    expect(g.methodBlockedReason(method)).toContain("Hare prints");
    expect(locationRoutine(g.state)).toContain("Hare prints");
    expect(g.performAction("act_scroll_life_trial")).toBe(false);
    expect(g.state.loop.resources.scroll_life_supply.eq(1)).toBe(true);
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    g.state.loop.currentRegionId = "witch_clearing";
    expect(locationRoutine(g.state)).not.toContain("Hare prints");
    expect(g.methodBlockedReason(method)).toContain("pulse-root");
    g.state.loop.currentRegionId = "amulet_hollow";
    finish(g, "act_scroll_life_gather");
    g.state.loop.currentRegionId = "witch_clearing";
    finish(g, "act_scroll_life_trial");
    expect(g.state.flags.magic_life_foundation_known).toBe(true);
  });
});
