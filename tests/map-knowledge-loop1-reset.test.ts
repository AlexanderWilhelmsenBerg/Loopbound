import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { mapKnowledgeFlag, regionKnown, regionUnlocked } from "../src/engine/LoopManager";
import { newTestGame } from "./helpers";

const content = loadContent();

describe("knowledge-driven Routes map", () => {
  it("keeps unknown places off the map without confusing knowledge with access", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";

    expect(regionKnown(g.state, g.content, "orchard_row")).toBe(true);
    expect(regionKnown(g.state, g.content, "village_bellhollow")).toBe(true);
    expect(regionKnown(g.state, g.content, "amulet_hollow")).toBe(false);
    expect(regionKnown(g.state, g.content, "forest_path")).toBe(false);

    g.state.flags[mapKnowledgeFlag("forest_path")] = true;
    expect(regionKnown(g.state, g.content, "forest_path")).toBe(true);
    expect(regionUnlocked(g.state, g.content, "forest_path")).toBe(false);
  });

  it("reveals the prologue route one learned location at a time", () => {
    const reveals = [
      ["evt_chase_started", "orchard_gate"],
      ["evt_old_stile", "briar_lane"],
      ["evt_briar_lane", "creek_ford"],
      ["evt_creek_trail_found", "fallen_oak"],
      ["evt_fallen_oak", "amulet_hollow"],
    ] as const;

    for (const [eventId, regionId] of reveals) {
      const event = content.storyEvents.find((candidate) => candidate.id === eventId);
      expect(event?.effects).toContainEqual({
        type: "setFlag",
        flag: mapKnowledgeFlag(regionId),
        value: true,
      });
    }
  });

  it("reveals later Act 1 locations only when the protagonist actually learns them", () => {
    const sentry = content.storyEvents.find((event) => event.id === "evt_sentry_down");
    expect(sentry?.effects).toContainEqual({
      type: "setFlag",
      flag: mapKnowledgeFlag("forest_path"),
      value: true,
    });

    const camp = content.storyEvents.find((event) => event.id === "evt_map_spot_bandit_camp");
    expect(camp?.effects).toContainEqual({
      type: "setFlag",
      flag: mapKnowledgeFlag("bandit_camp"),
      value: true,
    });

    // Camp arrival/eavesdropping no longer reveals where the friend went. The
    // actual delivery order in the command tent is what puts the tower on the
    // protagonist's map.
    const eavesdrop = content.storyEvents.find((event) => event.id === "evt_eavesdropped");
    expect(eavesdrop?.effects).not.toContainEqual({
      type: "setFlag",
      flag: mapKnowledgeFlag("wizard_tower_outer"),
      value: true,
    });

    const towerClue = content.storyEvents.find((event) => event.id === "evt_command_tent_clue");
    expect(towerClue?.effects).toContainEqual({
      type: "setFlag",
      flag: mapKnowledgeFlag("wizard_tower_outer"),
      value: true,
    });
  });
});

describe("the amulet binds persistence but death creates Loop 2", () => {
  it("turns any pre-amulet failure into a clean Loop 1 retry with no gains", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";

    g.state.loop.repsThisLoop.rep_stealth = 9;
    g.state.persistent.muscleMemory.points = g.state.persistent.muscleMemory.points.add(99);
    g.state.persistent.journal.topics.push("topic_reading_ground");
    g.state.flags.found_orchard_herbs = true;
    g.state.flags[mapKnowledgeFlag("orchard_gate")] = true;

    g.endLoop("death", "The prologue failed.");

    expect(g.summary?.loopNumber).toBe(1);
    expect(g.summary?.nextLoopNumber).toBe(1);
    expect(g.summary?.muscleMemory.total.toNumber()).toBe(0);
    expect(g.summary?.aptitude).toEqual([]);
    expect(g.summary?.journal).toEqual([]);
    expect(g.state.meta.totalLoops).toBe(0);
    expect(g.state.persistent.muscleMemory.points.toNumber()).toBe(0);
    expect(g.state.persistent.journal.topics).toEqual([]);
    expect(g.state.flags.found_orchard_herbs).toBeUndefined();
    expect(g.state.flags[mapKnowledgeFlag("orchard_gate")]).toBeUndefined();

    g.beginNextLoop();
    expect(g.state.loop.loopNumber).toBe(1);
    expect(g.state.loop.currentRegionId).toBe("orchard_row");
  });

  it("keeps the first bound life on Loop 1 until a real death", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    g.state.flags.wore_amulet_once = true;

    g.voluntaryReset();
    expect(g.state.loop.loopNumber).toBe(1);
    expect(g.state.loop.ended).toBeNull();
    expect(g.summary).toBeNull();

    g.endLoop("death", "The amulet pulls you back.");
    expect(g.summary?.nextLoopNumber).toBe(2);

    g.beginNextLoop();
    expect(g.state.loop.loopNumber).toBe(2);
    expect(g.state.loop.currentRegionId).toBe("amulet_hollow");
  });
});
