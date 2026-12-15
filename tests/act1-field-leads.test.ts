import { describe, expect, it } from "vitest";
import { activeCatastropheDeadlineProjection } from "../src/engine/deadlines";
import { D } from "../src/engine/num";
import { availableFieldLeads, pausedScrollWork } from "../src/ui/fieldLeads";
import { skipDialogue, veteranTestGame } from "./helpers";

function atWitch() {
  const g = veteranTestGame();
  g.state.loop.currentRegionId = "witch_clearing";
  g.state.flags.scroll_life_lead = true;
  g.state.flags.trail_dressing_recipe_known = true;
  g.state.flags.map_known_forest_path = true;
  g.state.loop.worldState.path_open = true;
  return g;
}

describe("field leads after a lost window", () => {
  it("waits for Maren’s referral before guiding an old save back to the hare", () => {
    const g = atWitch();
    delete g.state.flags.trail_dressing_recipe_known;
    g.state.flags.scroll_life_observed = true;
    expect(availableFieldLeads(g, []).some(lead => lead.actionId.startsWith("act_scroll_life_"))).toBe(false);
    g.state.loop.worldState.scroll_life_closed_this_loop = true;
    expect(pausedScrollWork(g, true)).toEqual([]);
  });

  it("shows a remembered correction and only known, reachable work, without moving or spending time", () => {
    const g = atWitch();
    expect(pausedScrollWork(g, true)).toEqual([]);
    expect(g.performAction("act_scroll_life_false_lead")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    expect(pausedScrollWork(g, true)).toEqual([{
      school: "life", place: "Witch's Clearing", next: "Examine the hare’s binding with the witch", preparation: [], paused: undefined,
      clue: expect.stringContaining("riverweed"),
    }]);
    g.state.flags.map_known_forest_path = false;
    g.state.persistent.journal.topics.push("topic_amulet_lore");
    g.state.persistent.lore.push("lore_bellhollow_bells");
    const before = g.exportSave();
    expect(availableFieldLeads(g, ["life"])).toEqual([]); // Required route is not mapped.
    g.state.flags.map_known_forest_path = true;
    const knownBefore = g.exportSave();
    const options = availableFieldLeads(g, ["life"]);
    expect(options).toContainEqual(expect.objectContaining({
      actionId: "act_learn_tracking_from_toren", place: "Bellhollow", firstLeg: "Forest Path",
    }));
    expect(options.map(o => o.actionId)).not.toContain("act_listen_gossip");
    expect(g.exportSave()).toBe(knownBefore);
    expect(knownBefore).not.toBe(before);
    g.state.loop.worldState.path_open = false;
    expect(availableFieldLeads(g, ["life"])).toEqual([]); // Seeing a place doesn't open a route.
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(pausedScrollWork(g)).toEqual([]);
    expect(g.state.persistent.journal.topics).toContain("topic_scroll_life_false_lead");
  });

  it("counts travel and the action against a known physical working window; sends you for missing supplies first", () => {
    const g = atWitch();
    Object.assign(g.state.flags, {
      scroll_evocation_lead: true, scroll_evocation_observed: true, map_known_ridge_beacon: true,
    });
    g.state.persistent.lore.push("lore_vane_kindness");
    expect(availableFieldLeads(g, ["life"])[0]?.actionId).toBe("act_scroll_evocation_gather");
    g.state.loop.resources.scroll_evocation_supply = D(1);
    const [lead] = availableFieldLeads(g, ["life"]);
    expect(lead?.actionId).toBe("act_scroll_evocation_trial");
    expect(lead?.seconds).toBeGreaterThan(2700);
    const deadline = g.content.storyEvents.find(e => e.id === "evt_scroll_evocation_working_window_closed")?.trigger;
    if (deadline?.type !== "inLoopBoundary") throw new Error("Missing known beacon window");
    g.state.loop.inLoopClockSec = deadline.sec - lead.seconds;
    expect(availableFieldLeads(g, ["life"]).map(o => o.actionId)).not.toContain(lead.actionId); // Exact tie loses.
    g.state.loop.inLoopClockSec -= 1;
    expect(availableFieldLeads(g, ["life"])[0]?.actionId).toBe(lead.actionId);
  });

  it("recommends inspecting the fresh quarry sample, not attempting a locked scroll", () => {
    const g = atWitch();
    Object.assign(g.state.flags, {
      scroll_transmutation_lead: true, scroll_transmutation_observed: true, map_known_slate_quarry: true,
    });
    g.state.loop.currentRegionId = "slate_quarry";
    g.state.loop.resources.scroll_transmutation_supply = D(1);
    expect(availableFieldLeads(g, ["life"])[0]?.actionId).toBe("act_scroll_transmutation_inspect_fracture");
    g.state.loop.worldState.scroll_transmutation_wrong_this_loop = true;
    expect(pausedScrollWork(g, true)[0]?.preparation).toContain("At the quarry, inspect a cross-cut before attempting the scroll.");
  });

  it("does not disclose hidden catastrophe timing by suppressing a lead", () => {
    const g = atWitch();
    g.state.flags.map_known_village_bellhollow = true;
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.totalDurationSec - 60;
    expect(activeCatastropheDeadlineProjection(g.state, g.content)?.stage).toBe("unknown");
    expect(availableFieldLeads(g, ["life"]).length).toBeGreaterThan(0);
    g.state.flags.deadline_uncorrected_exact_known = true;
    expect(activeCatastropheDeadlineProjection(g.state, g.content)?.stage).toBe("exact");
    expect(availableFieldLeads(g, ["life"])).toEqual([]);
  });
});
