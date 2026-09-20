import { describe, expect, it } from "vitest";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";
import type { LoopboundGame } from "../src/engine/LoopboundGame";
import { createLoopState } from "../src/engine/LoopManager";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import {
  canSweepAgain,
  depositDiscoveredBySearch,
  effectiveActionTimeSec,
  explorationActionId,
  explorationKey,
  explorationMilestoneKey,
  explorationProgress,
  explorationVisible,
  sweepsThisLoop,
} from "../src/engine/modifiers";

const HOLLOW = "amulet_hollow";
const EXPLORE_HOLLOW = explorationActionId(HOLLOW);

/** A veteran in the Hollow with the bandit sweep out of the way, so a test
 *  about exploring is not secretly a test about surviving the night. */
function explorer(): LoopboundGame {
  const g = veteranTestGame();
  g.state.flags["bandit_wall_cleared"] = true;
  return g;
}

function sweep(g: LoopboundGame): boolean {
  if (!g.performAction(EXPLORE_HOLLOW)) return false;
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec + 1);
  skipDialogue(g);
  return true;
}

/** Sweep for as many loops as it takes to reach `percent`. */
function sweepTo(g: LoopboundGame, percent: number): void {
  let guard = 0;
  while (explorationProgress(g.state, HOLLOW) < percent && guard++ < 40) {
    if (!sweep(g)) {
      g.state.loop = createLoopState(g.state, g.content, g.state.loop.loopNumber + 1);
    }
  }
  expect(explorationProgress(g.state, HOLLOW)).toBeGreaterThanOrEqual(percent);
}

/** Lived time, without an action to spend it on: the tick loop only runs while
 *  something is in progress. */
function keepTimeMoving(g: LoopboundGame): void {
  g.state.loop.activeTask = {
    kind: "study",
    id: "__test_active_time__",
    label: "Test activity",
    totalLoopSec: -1,
    remainingLoopSec: -1,
    animationCategory: "study_solo",
  };
}

/** End the loop and start the next one the way the player does, so loop-start
 *  work — including the standing-milestone backfill — actually runs. */
function nextLoop(g: LoopboundGame): void {
  g.endLoop("voluntary_reset");
  g.beginNextLoop();
  skipDialogue(g);
}

describe("the permanent progress ledger", () => {
  it("keeps exploration progress across loops while the sweep counter resets", () => {
    const g = veteranTestGame();
    g.state.persistent.progress[explorationKey(HOLLOW)] = 40;
    g.state.loop.sweepsThisLoop[HOLLOW] = 3;

    g.state.loop = createLoopState(g.state, g.content, 3);

    expect(g.state.persistent.progress[explorationKey(HOLLOW)]).toBe(40);
    expect(g.state.loop.sweepsThisLoop).toEqual({});
  });

  // repair() spreads emptyPersistent(), so the generic ledger needs no
  // SAVE_VERSION bump — but a save written before the field existed has to
  // prove that, not be assumed to.
  it("repairs a save written before the ledger existed, mid-loop and all", () => {
    const g = veteranTestGame();
    g.state.persistent.progress[explorationKey(HOLLOW)] = 20;
    g.state.loop.sweepsThisLoop[HOLLOW] = 1;

    const parsed = JSON.parse(serializeGameState(g.state)) as Record<string, unknown>;
    delete (parsed.persistent as Record<string, unknown>).progress;
    delete (parsed.loop as Record<string, unknown>).sweepsThisLoop;

    const restored = deserializeGameState(JSON.stringify(parsed));

    expect(restored.persistent.progress).toEqual({});
    expect(restored.loop.sweepsThisLoop).toEqual({});

    // And that repaired state still runs: a sweep completing in the tick loop
    // must not throw for want of a ledger to write into.
    const g2 = explorer();
    g2.state = restored;
    g2.state.flags["bandit_wall_cleared"] = true;
    expect(sweep(g2)).toBe(true);
    expect(explorationProgress(g2.state, HOLLOW)).toBeGreaterThan(0);
  });

  // Spreading emptyPersistent() only fills a *missing* key, so a hand-edited
  // import with `progress: null` survived repair and reached the tick loop,
  // where the first sweep threw into onInterval's fail-soft catch: Explore
  // completes and silently never banks, for the rest of that save.
  it("repairs a ledger imported as null, not merely absent", () => {
    const g = veteranTestGame();
    const parsed = JSON.parse(serializeGameState(g.state)) as Record<string, unknown>;
    (parsed.persistent as Record<string, unknown>).progress = null;

    const restored = deserializeGameState(JSON.stringify(parsed));
    expect(restored.persistent.progress).toEqual({});

    const g2 = explorer();
    g2.state = restored;
    g2.state.flags["bandit_wall_cleared"] = true;
    expect(sweep(g2)).toBe(true);
    expect(explorationProgress(g2.state, HOLLOW)).toBeGreaterThan(0);
  });
});

describe("the knowledge the card is allowed to show", () => {
  // The card used to gate on the region merely *having* a track, so the
  // prologue Hollow announced "0% surveyed" and its 0% tier hint about the
  // clearing you woke in — before the character had woken in it, and while the
  // Explore action itself was still withheld.
  it("stays hidden exactly as long as the Explore action does", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    g.state.loop = createLoopState(g.state, g.content, 1);
    // The prologue reaches the Hollow long before the amulet is worn — that is
    // the whole point of it — so standing here without the flag is real play.
    g.state.loop.currentRegionId = HOLLOW;

    expect(g.state.flags["wore_amulet_once"]).toBeUndefined();
    expect(g.visibleActions().map((a) => a.id)).not.toContain(EXPLORE_HOLLOW);
    expect(explorationVisible(g.state, g.content, HOLLOW)).toBe(false);

    g.state.flags["wore_amulet_once"] = true;
    g.state.flags["bandit_wall_cleared"] = true;
    expect(g.visibleActions().map((a) => a.id)).toContain(EXPLORE_HOLLOW);
    expect(explorationVisible(g.state, g.content, HOLLOW)).toBe(true);
  });
});

describe("sweeping a region", () => {
  it("charges more for each sweep within a loop, and more again in later loops", () => {
    const g = explorer();
    const action = g.content.actions[EXPLORE_HOLLOW];
    const method = action.methods[0];

    const first = effectiveActionTimeSec(g.state, g.content, action, method);
    sweep(g);
    const second = effectiveActionTimeSec(g.state, g.content, action, method);
    expect(second).toBeGreaterThan(first);

    // A fresh loop clears the per-loop growth, but the ground already walked
    // is still between the player and the ground that is left.
    g.state.loop = createLoopState(g.state, g.content, 3);
    expect(sweepsThisLoop(g.state, HOLLOW)).toBe(0);
    const nextLoopFirst = effectiveActionTimeSec(g.state, g.content, action, method);
    expect(nextLoopFirst).toBeGreaterThan(first);
    expect(nextLoopFirst).toBeLessThan(second);
  });

  it("refuses to survey the same place forever in one day", () => {
    const g = explorer();
    const max = g.content.balance.exploration.maxSweepsPerLoop;

    for (let i = 0; i < max; i++) expect(sweep(g)).toBe(true);

    expect(canSweepAgain(g.state, g.content, HOLLOW)).toBe(false);
    expect(g.actionReady(g.content.actions[EXPLORE_HOLLOW])).toBe(false);
    expect(g.performAction(EXPLORE_HOLLOW)).toBe(false);

    g.state.loop = createLoopState(g.state, g.content, 3);
    expect(canSweepAgain(g.state, g.content, HOLLOW)).toBe(true);
  });

  it("stops offering the walk once every part of the region is surveyed", () => {
    const g = explorer();
    sweepTo(g, 100);

    expect(explorationProgress(g.state, HOLLOW)).toBe(100);
    expect(g.actionBlockedReason(g.content.actions[EXPLORE_HOLLOW])).toMatch(/nothing left/i);

    g.state.loop = createLoopState(g.state, g.content, 40);
    expect(g.performAction(EXPLORE_HOLLOW)).toBe(false);
  });

  // explorationAtLeast is a tick trigger, so it answers about the state of the
  // world rather than about the sweep that caused it — which is why the
  // achievement still arrives in a later loop, long after the last sweep.
  it("lets authored events trigger on exploration reaching a mark", () => {
    const g = explorer();
    sweepTo(g, 100);
    expect(g.state.persistent.achievements).toContain("knows_every_root");

    const fresh = explorer();
    fresh.state.persistent.progress[explorationKey(HOLLOW)] = 100;
    fresh.state.loop = createLoopState(fresh.state, fresh.content, 12);
    expect(fresh.state.persistent.achievements).not.toContain("knows_every_root");
    keepTimeMoving(fresh); // any lived time will do
    fresh.advanceLoop(1000);
    skipDialogue(fresh);
    expect(fresh.state.persistent.achievements).toContain("knows_every_root");
  });

  // explorationAtLeast asks about the state of the world, and the world stays
  // surveyed forever. firedEvents is per-loop, so without a latch of its own
  // the event re-announces a decades-old discovery at the top of every loop.
  it("announces the finished survey once, not again in every later loop", () => {
    const g = explorer();
    const announcements = () =>
      g.state.loop.log.filter((entry) => entry.title === "The Hollow, end to end").length;

    sweepTo(g, 100);
    expect(announcements()).toBe(1);
    expect(g.state.persistent.achievements).toContain("knows_every_root");

    for (let loop = 0; loop < 8; loop++) {
      g.state.loop = createLoopState(g.state, g.content, 20 + loop);
      keepTimeMoving(g); // any lived time will do
      g.advanceLoop(1000);
      skipDialogue(g);
      expect(announcements(), `loop ${20 + loop}`).toBe(0);
    }
  });

  // Exploration should never become a familiarity treadmill: the same walk
  // must not get faster just because you have done it a hundred times.
  it("learns the broad craft of exploring, never the exact walk", () => {
    const g = explorer();
    const action = g.content.actions[EXPLORE_HOLLOW];

    expect(action.taskRepGain).toBe(0);
    sweep(g);
    expect(g.state.loop.repsThisLoop["rep_task_" + EXPLORE_HOLLOW]).toBeUndefined();
    expect(g.state.loop.repsThisLoop["rep_group_exploration"]).toBeGreaterThan(0);
  });
});

describe("milestones", () => {
  it("reveals a point of interest exactly once, on the sweep that crosses it", () => {
    const g = explorer();

    sweepTo(g, 25);
    expect(g.state.flags["found_hollow_wood"]).toBe(true);
    const firstNotable = g.state.loop.notable.filter((n) => n.includes("storm deadfall")).length;
    expect(firstNotable).toBe(1);

    // Later sweeps in the same loop must not re-grant it...
    sweep(g);
    expect(g.state.loop.notable.filter((n) => n.includes("storm deadfall")).length).toBe(1);

    // ...and neither must any number of later loops.
    const topicsAfter = [...g.state.persistent.journal.topics];
    sweepTo(g, 100);
    for (let loop = 0; loop < 3; loop++) {
      g.state.loop = createLoopState(g.state, g.content, 20 + loop);
      expect(g.state.loop.notable.filter((n) => n.includes("storm deadfall")).length).toBe(0);
    }
    expect(new Set(g.state.persistent.journal.topics).size).toBe(
      g.state.persistent.journal.topics.length
    );
    expect(g.state.persistent.journal.topics).toEqual(
      expect.arrayContaining(topicsAfter)
    );
  });

  // The ledger, not the crossing, is what makes a milestone once-per-save: a
  // crossed one must stay resolved however many loops start afterwards.
  it("leaves a crossed milestone alone when later loops start", () => {
    const g = explorer();
    const deadfalls = () => g.state.loop.notable.filter((n) => n.includes("storm deadfall")).length;

    sweepTo(g, 25);
    expect(deadfalls()).toBe(1);
    expect(g.state.persistent.progress[explorationMilestoneKey("poi_hollow_deadfall")]).toBe(1);

    for (let loop = 0; loop < 4; loop++) {
      nextLoop(g);
      expect(deadfalls(), `loop ${loop}`).toBe(0);
    }
  });

  // A milestone authored at or below where a save already stands can never be
  // crossed — progress does not rise past 100, and canSweepAgain() is false
  // there — so a playtester who finished the region before the POIs were
  // written would otherwise never receive them, flags and all.
  it("resolves a milestone the save already stands past, exactly once", () => {
    const g = explorer();
    sweepTo(g, 100);
    expect(canSweepAgain(g.state, g.content, HOLLOW)).toBe(false);

    g.content.regions[HOLLOW].exploration!.milestones.push({
      percent: 100,
      id: "poi_hollow_late_addition",
      title: "A late addition",
      hint: "Authored after this save had already walked every inch of it.",
      effects: [
        { type: "setFlag", flag: "brand_new", value: true },
        { type: "notable", text: "The late addition was here the whole time." },
      ],
    });
    const additions = () =>
      g.state.loop.notable.filter((n) => n.includes("late addition")).length;

    expect(g.state.flags["brand_new"]).toBeUndefined();

    nextLoop(g);
    expect(g.state.flags["brand_new"]).toBe(true);
    expect(additions()).toBe(1);
    expect(g.state.persistent.progress[explorationMilestoneKey("poi_hollow_late_addition")]).toBe(1);

    for (let loop = 0; loop < 5; loop++) {
      nextLoop(g);
      expect(additions(), `loop ${loop}`).toBe(0);
      expect(g.state.flags["brand_new"]).toBe(true);
    }
  });

  it("earns the stealth answer to the sentry by looking rather than fighting", () => {
    const g = explorer();
    expect(g.state.persistent.journal.topics).not.toContain("topic_bandit_movements");

    sweepTo(g, 90);

    expect(g.state.persistent.journal.topics).toContain("topic_bandit_movements");
    expect(g.state.persistent.journal.topics).toContain("poi_hollow_west_watch");
    expect(g.state.flags["skill_shadowstep_known"] ?? false).toBe(false);

    // Observation comes first: the survey times the beat without teaching the
    // movement capability. The legitimately known route is therefore named
    // and unavailable until quiet footwork is learned independently.
    const sentry = g.content.actions.act_fight_bandit_sentry;
    const slip = sentry.methods.find((m) => m.id === "method_slip_past")!;
    expect(g.methodAvailable(slip)).toBe(false);
    expect(g.shownLockedMethods(sentry)).toContain(slip);
  });
});

describe("the discovery handoff", () => {
  it("makes a Hollow deposit undiscoverable by searching and discoverable by exploring", () => {
    const g = explorer();
    expect(depositDiscoveredBySearch(g.content, "dep_hollow_herbs")).toBe(false);

    const search = g.content.actions["act_search_hollow_herbs"];
    expect(search.visibleIf).toContainEqual({
      type: "flag",
      flag: "found_hollow_herbs",
      equals: true,
    });
    expect(g.visibleActions().map((a) => a.id)).not.toContain("act_search_hollow_herbs");

    // Lifting the visibility gate is not enough either: a completed search
    // raises this loop's cap and says nothing about what is there.
    const gate = search.visibleIf;
    try {
      search.visibleIf = undefined;
      expect(g.performAction("act_search_hollow_herbs")).toBe(true);
      g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec + 1);
      skipDialogue(g);
    } finally {
      search.visibleIf = gate;
    }
    expect(sweepsThisLoop(g.state, HOLLOW)).toBe(0);
    expect(g.state.loop.searchesThisLoop["dep_hollow_herbs"]).toBe(1);
    expect(g.state.flags["found_hollow_herbs"]).toBeFalsy();

    sweepTo(g, 35);
    expect(g.state.flags["found_hollow_herbs"]).toBe(true);
    expect(g.visibleActions().map((a) => a.id)).toContain("act_search_hollow_herbs");
  });

  it("leaves the orchard — which has no exploration track — discovering by search", () => {
    const g = veteranTestGame();

    expect(g.content.regions.orchard_row.exploration).toBeUndefined();
    expect(depositDiscoveredBySearch(g.content, "dep_orchard_herbs")).toBe(true);
    expect(depositDiscoveredBySearch(g.content, "dep_orchard_wood")).toBe(true);
  });
});
