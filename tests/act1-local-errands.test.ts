import { describe, expect, it } from "vitest";
import { D } from "../src/engine/num";
import { composeAct1SourcePack } from "../src/content/story";
import { locationRoutine } from "../src/ui/locationRoutine";
import { skipDialogue, veteranTestGame } from "./helpers";

const village = "village_bellhollow";
const forest = "forest_path";
const order = "act_ask_poll_about_charcoal";
const find = "act_follow_orm_cart";
const fetchLoad = "act_fetch_orm_charcoal";
const deliver = "act_deliver_orm_charcoal";
const inspect = "act_inspect_pike_storm_bell";
const repair = "act_fix_pike_rope_guide";

const departure = composeAct1SourcePack().storyEvents!.find(event => event.id === "evt_orm_takes_load")!;
if (departure.trigger.type !== "inLoopBoundary") throw new Error("Bess needs an exact departure boundary");
const cutoff = departure.trigger.sec;

function fixture() {
  const g = veteranTestGame();
  // Stage the already-earned route out of the Hollow. All errand progress
  // below goes through the normal action, travel and reset entry points.
  g.state.flags.bandit_wall_cleared = true;
  g.state.loop.worldState.path_open = true;
  return g;
}

type ErrandGame = ReturnType<typeof fixture>;

function settle(g: ErrandGame) {
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
  skipDialogue(g);
}

function finish(g: ErrandGame, action: string, method?: string) {
  expect(g.performAction(action, method), action).toBe(true);
  settle(g);
}

function travel(g: ErrandGame, region: string) {
  expect(g.travelTo(region), region).toBe(true);
  settle(g);
  expect(g.state.loop.currentRegionId).toBe(region);
}

function reset(g: ErrandGame) {
  g.voluntaryReset();
  g.beginNextLoop();
  skipDialogue(g);
}

function setClock(g: ErrandGame, seconds: number) {
  g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = seconds;
}

describe("Bellhollow’s local errands", () => {
  it("learns Poll’s mill round on site, resets the cart, and uses the remembered handoff", () => {
    const g = fixture();
    const slate = "act_read_poll_mill_slate";
    const quick = "m_deliver_orm_sack_on_mill_round";
    const topic = "topic_poll_mill_round";

    travel(g, village);
    expect(g.state.loop.worldState.poll_at_mill).not.toBe(true);
    expect(g.state.loop.worldState.mill_cart_repaired).not.toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain(topic);
    setClock(g, 7199);
    expect(g.performAction(slate)).toBe(true);
    g.advanceLoop(1);
    expect(g.state.loop.worldState.poll_at_mill).toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain(topic);
    settle(g);
    expect(g.state.persistent.journal.topics).toContain(topic);
    expect(g.state.loop.journalGainedThisLoop).toContain(topic);
    expect(g.visibleActions().some(action => action.id === slate)).toBe(false);
    g.state.loop.resources.orm_charcoal_sack = D(1);
    expect(g.performAction(deliver, quick)).toBe(false);

    setClock(g, 10800);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.worldState.poll_at_mill).toBe(false);
    expect(g.state.loop.worldState.mill_cart_repaired).toBe(true);
    reset(g);
    travel(g, village);
    expect(g.state.persistent.journal.topics).toContain(topic);
    expect(g.state.loop.journalGainedThisLoop).not.toContain(topic);
    expect(g.state.loop.worldState.mill_cart_repaired).not.toBe(true);
    expect(g.visibleActions().some(action => action.id === slate)).toBe(false);
    g.state.loop.resources.orm_charcoal_sack = D(1);
    expect(g.performAction(deliver, quick)).toBe(false);

    // An older-style save with no Poll flags catches up on import. Handing
    // the sack over just before Poll leaves still settles the committed task.
    setClock(g, 10770);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.worldState.poll_at_mill).toBe(true);
    expect(g.performAction(deliver, quick)).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBe(60);
    settle(g);
    expect(g.state.loop.worldState.poll_at_mill).toBe(false);
    expect(g.state.loop.worldState.mill_cart_repaired).toBe(true);
    expect(g.state.loop.resources.orm_charcoal_sack.eq(0)).toBe(true);
    expect(g.state.loop.resources.food_ration.eq(1)).toBe(true);
    expect(g.state.loop.worldState.orm_sack_delivered_this_loop).toBe(true);
  });

  it("settles Poll’s repair in an older save without teaching someone away from town", () => {
    const g = fixture();
    travel(g, forest);
    setClock(g, 10800);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.worldState.poll_at_mill).toBe(false);
    expect(g.state.loop.worldState.mill_cart_repaired).toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain("topic_poll_mill_round");
    expect(g.state.loop.log.some(entry => entry.text.includes("grain cart"))).toBe(false);
  });

  it("turns a wrong lead after the handoff window into a usable shortcut on the next loop", () => {
    const g = fixture();
    travel(g, village);
    expect(g.visibleActions().map(action => action.id)).toContain(order);
    finish(g, order);
    travel(g, forest);
    expect(g.performAction(fetchLoad)).toBe(false);
    setClock(g, cutoff - 600);
    expect(g.performAction(find, "m_follow_cart_rut")).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBe(1080);
    settle(g);
    expect(g.state.loop.inLoopClockSec).toBeGreaterThan(cutoff);
    expect(g.state.persistent.journal.topics).toContain("topic_orm_alder_shelf");
    expect(g.state.loop.log.some(entry => entry.text.includes("snapped cart pin"))).toBe(true);
    expect(g.state.loop.resources.orm_charcoal_sack.eq(0)).toBe(true);
    expect(g.performAction(fetchLoad)).toBe(false);
    reset(g);

    travel(g, forest);
    expect(g.performAction(find)).toBe(false);
    expect(g.performAction(fetchLoad)).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBe(180);
    settle(g);
    expect(g.state.loop.resources.orm_charcoal_sack.eq(1)).toBe(true);
    expect(g.performAction(fetchLoad)).toBe(false);
  });

  it("settles Bess’s departure before a pickup that finishes at exactly the same time", () => {
    const g = fixture();
    travel(g, village);
    finish(g, order);
    travel(g, forest);
    finish(g, find, "m_follow_charcoal_flecks");
    setClock(g, cutoff - 180);
    expect(g.performAction(fetchLoad)).toBe(true);
    settle(g);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.resources.orm_charcoal_sack.eq(0)).toBe(true);
    expect(g.state.persistent.journal.topics).toContain("topic_orm_alder_shelf");
    expect(g.state.loop.log.some(entry => entry.text.includes("Bess shoulders the sack"))).toBe(true);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.performAction(fetchLoad)).toBe(false);
  });

  it("lets a first visit after departure teach the lead without promising a current load", () => {
    const g = fixture();
    travel(g, village);
    setClock(g, cutoff - 300);
    expect(g.performAction(order)).toBe(true);
    g.advanceLoop(300);
    expect(g.activeDialogue?.def.id).toBe("dlg_poll_charcoal_order_late");
    expect(g.state.persistent.journal.topics).toContain("topic_orm_charcoal_order");
    skipDialogue(g);
    travel(g, forest);
    finish(g, find, "m_follow_charcoal_flecks");
    expect(g.performAction(fetchLoad)).toBe(false);
  });

  it("requires physical freight, makes Poll’s offcut useful, and resets all current-loop rewards", () => {
    const g = fixture();
    travel(g, village);
    expect(g.performAction(deliver)).toBe(false);
    expect(g.performAction(repair)).toBe(false);
    finish(g, inspect);
    expect(g.state.persistent.journal.topics).toContain("poi_bellhollow_bell_loft");
    expect(g.state.persistent.progress.explore_village_bellhollow ?? 0).toBe(0);
    expect(g.performAction(repair, "m_fit_poll_offcut")).toBe(false);
    finish(g, order);
    travel(g, forest);
    finish(g, find, "m_follow_charcoal_flecks");
    finish(g, fetchLoad);
    expect(g.state.loop.log).toContainEqual(expect.objectContaining({ speaker: "You", text: "Is this Poll's mark on the sack?" }));
    setClock(g, cutoff);
    travel(g, village);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.resources.orm_charcoal_sack.eq(1)).toBe(true);
    finish(g, deliver);
    expect(g.state.loop.resources.orm_charcoal_sack.eq(0)).toBe(true);
    expect(g.state.loop.resources.food_ration.eq(1)).toBe(true);
    expect(g.state.loop.log).toContainEqual(expect.objectContaining({ speaker: "You", text: "Does Bess get her mark crossed out now?" }));
    expect(locationRoutine(g.state)).toContain("Poll’s coals");
    expect(g.performAction(deliver)).toBe(false);
    expect(g.performAction(repair, "m_fit_poll_offcut")).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBe(300);
    settle(g);
    expect(g.state.loop.resources.water_portion.eq(1)).toBe(true);
    expect(g.state.loop.log).toContainEqual(expect.objectContaining({ speaker: "You", text: "Did he hear it all the way out there?" }));
    expect(g.state.persistent.journal.topics).toContain("topic_pike_storm_bell");
    expect(locationRoutine(g.state)).toContain("Orren’s warning");
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.performAction(repair)).toBe(false);
    reset(g);

    travel(g, village);
    expect(g.state.loop.resources.food_ration.eq(0)).toBe(true);
    expect(g.state.loop.resources.water_portion.eq(0)).toBe(true);
    expect(g.state.loop.resources.orm_charcoal_sack.eq(0)).toBe(true);
    expect(locationRoutine(g.state)).not.toContain("Orren’s warning");
    expect(g.performAction(inspect)).toBe(false);
    expect(g.performAction(repair, "m_fit_poll_offcut")).toBe(false);
    travel(g, forest);
    finish(g, fetchLoad);
    expect(g.state.loop.log).toContainEqual(expect.objectContaining({ speaker: "You", text: expect.stringContaining("I've got the chalked sack") }));
    travel(g, village);
    finish(g, deliver);
    expect(g.state.loop.log).toContainEqual(expect.objectContaining({ speaker: "You", text: expect.stringContaining("Want me to strike Bess off") }));
    expect(g.performAction(repair, "m_refit_old_guide")).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBe(960);
    settle(g);
    expect(g.state.loop.resources.water_portion.eq(1)).toBe(true);
    expect(g.state.loop.log).toContainEqual(expect.objectContaining({ speaker: "You", text: expect.stringContaining("Does his raised hand mean") }));
  });

  it("lets an old save do the bell errand without the charcoal job and consumes real wood for the faster method", () => {
    const g = fixture();
    delete g.state.loop.resources.orm_charcoal_sack;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.resources.orm_charcoal_sack.eq(0)).toBe(true);
    travel(g, village);
    expect(g.performAction(repair)).toBe(false);
    finish(g, inspect);
    expect(g.performAction(repair, "m_cut_new_guide")).toBe(false);
    g.state.loop.resources.wood = D(1);
    expect(g.performAction(repair, "m_cut_new_guide")).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBe(600);
    expect(g.state.loop.resources.wood.eq(0)).toBe(true);
    settle(g);
    expect(g.state.loop.resources.water_portion.eq(1)).toBe(true);
    expect(g.state.flags.orm_charcoal_order_known).toBeUndefined();
  });

  it("remembers the bell's diagnosis but restarts physical repair from the beginning", () => {
    const g = fixture();
    travel(g, village);
    finish(g, inspect);
    expect(g.performAction(repair, "m_refit_old_guide")).toBe(true);
    const fullDuration = g.state.loop.activeTask!.remainingLoopSec;
    g.advanceLoop(fullDuration / 2);
    reset(g);
    travel(g, village);
    expect(g.state.flags.pike_rope_guide_known).toBe(true);
    expect(g.state.loop.worldState.pike_storm_bell_fixed_this_loop).toBeUndefined();
    expect(g.performAction(repair, "m_refit_old_guide")).toBe(true);
    expect(g.state.loop.activeTask?.remainingLoopSec).toBe(fullDuration);
  });
});
