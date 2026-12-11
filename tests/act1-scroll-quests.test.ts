import { describe, expect, it } from "vitest";
import { D } from "../src/engine/num";
import { scrollQuests } from "../src/content/scrollQuests";
import { appointmentReminder } from "../src/content/scrollQuestTypes";
import { availableFieldLeads, pausedScrollWork } from "../src/ui/fieldLeads";
import { journalQuestEntries } from "../src/ui/journalQuestView";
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

    const reminder = appointmentReminder(appointment!);
    expect(g.visibleActions().some(action => action.description?.includes(reminder))).toBe(false);
    expect(g.state.persistent.journal.topics).not.toContain(observationTopic);
    expect(g.visibleActions().some(action => action.id === trial)).toBe(false);

    finish(g, `act_${prefix}_observe`);
    expect(g.state.persistent.journal.topics).toContain(observationTopic);
    const boundary = g.content.storyEvents.find(event => event.id === `evt_${prefix}_working_window_${school === "magitek" ? "finished" : "closed"}`);
    if (boundary?.trigger.type !== "inLoopBoundary") throw new Error("Working window needs a strict boundary");
    expect(g.content.journalTopics[observationTopic].entryText).toContain(reminder);
    expect(g.content.journalTopics[observationTopic].entryText).toContain(appointment!.routine);
    expect(g.visibleActions().find(action => action.id === trial)?.description).toContain(reminder);
    expect(boundary.hideActivity).toBe(true);

    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = boundary.trigger.sec;
    g.state.loop.resources[`${prefix}_supply`] = D(1);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(locationRoutine(g.state)).toBe(appointment!.close!.scene);
    for (const method of g.content.actions[trial].methods) {
      expect(g.methodBlockedReason(method)).toContain(appointment!.close!.scene);
      expect(g.performAction(trial, method.id)).toBe(false);
    }
    expect(g.state.loop.resources[`${prefix}_supply`].eq(1)).toBe(true);
  });

  it.each(scrollQuests.filter(q => !q.appointment))("allows old saves to work on $school during the working day", ({ school, trial }) => {
    const g = veteranTestGame();
    const prefix = `scroll_${school}`;
    g.state.loop.currentRegionId = trial.regionId;
    g.state.flags[`${prefix}_lead`] = g.state.flags[`${prefix}_observed`] = true;
    g.state.loop.worldState[`${prefix}_closed_this_loop`] = true;
    g.state.loop.resolvedBoundaries.push(`evt_${prefix}_working_window_closed`);
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 6 * 3600;
    g.state.loop.resources[`${prefix}_supply`] = D(1);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(pausedScrollWork(g, true)).toEqual([]);
    if (school === "transmutation") finish(g, "act_scroll_transmutation_inspect_fracture", "m_scroll_transmutation_cut_across");
    expect(availableFieldLeads(g, []).map(lead => lead.actionId)).toContain(`act_${prefix}_trial`);
    finish(g, `act_${prefix}_trial`);
    expect(g.state.flags[`magic_${school}_foundation_known`]).toBe(true);
  });

  it("resumes beacon work in the same loop when the watchkeeper returns", () => {
    const g = veteranTestGame();
    const loopNumber = g.state.loop.loopNumber;
    const trial = "act_scroll_evocation_trial";
    const quest = () => journalQuestEntries(g).side.find(q => q.id === "scroll_evocation");
    g.state.loop.currentRegionId = "ridge_beacon";
    Object.assign(g.state.flags, { scroll_evocation_lead: true, scroll_evocation_observed: true });
    g.state.loop.resources.scroll_evocation_supply = D(1);
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 3 * 3600 - 1;
    expect(g.performAction(trial)).toBe(true);
    g.advanceLoop(1);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.flags.magic_evocation_foundation_known).toBeUndefined();
    expect(quest()).toMatchObject({ status: "waiting", detail: expect.stringContaining("06:00 this loop") });
    expect(pausedScrollWork(g, true)[0]?.preparation.join(" ")).toContain("Collect the watchkeeper's spare fireglass");
    g.state.loop.resources.scroll_evocation_supply = D(1);
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 6 * 3600 - 1;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.performAction(trial)).toBe(false);
    expect(g.state.loop.resources.scroll_evocation_supply.eq(1)).toBe(true);
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 6 * 3600;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(quest()?.status).toBe("active");
    expect(locationRoutine(g.state)).toContain("hangs his road lantern");
    expect(availableFieldLeads(g, []).map(lead => lead.actionId)).toContain(trial);
    finish(g, trial);
    expect(g.state.flags.magic_evocation_foundation_known).toBe(true);
    expect(g.state.loop.loopNumber).toBe(loopNumber);
  });

  it("permits ferry preparation before the landing clears and stops live work at the return crossings", () => {
    const g = veteranTestGame();
    const trial = "act_scroll_magitek_trial";
    const quest = () => journalQuestEntries(g).side.find(q => q.id === "scroll_magitek");
    g.state.loop.currentRegionId = "bell_relay";
    g.state.flags.scroll_magitek_lead = true;
    finish(g, "act_scroll_magitek_observe");
    expect(quest()).toMatchObject({ status: "waiting", detail: expect.stringContaining("07:00 this loop"), destination: { id: "village_bellhollow" } });
    g.state.loop.currentRegionId = "village_bellhollow";
    finish(g, "act_scroll_magitek_gather");
    g.state.loop.currentRegionId = "bell_relay";
    // A save from the former schedule can already have the early boundary resolved.
    g.state.loop.worldState.scroll_magitek_closed_this_loop = true;
    g.state.loop.resolvedBoundaries.push("evt_scroll_magitek_working_window_closed");
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 7 * 3600 - 1;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.performAction(trial)).toBe(false);
    expect(g.state.loop.resources.scroll_magitek_supply.eq(1)).toBe(true);
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 7 * 3600;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(quest()?.status).toBe("active");
    expect(locationRoutine(g.state)).toContain("market boat is tied off");
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 10 * 3600 - 1;
    expect(g.performAction(trial)).toBe(true);
    g.advanceLoop(1);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.flags.magic_magitek_foundation_known).toBeUndefined();
    expect(quest()).toMatchObject({ status: "nextLoop", detail: expect.stringContaining("07:00 next loop") });
    expect(locationRoutine(g.state)).toContain("return crossings");
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(g.state.flags.scroll_magitek_observed).toBe(true);
    expect(g.state.persistent.journal.topics).toContain("topic_scroll_magitek_observe");
    expect(quest()?.status).toBe("waiting");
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
    if (school === "magitek") {
      g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = 7 * 3600;
      expect(g.importSave(g.exportSave())).toBe(true);
    }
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
