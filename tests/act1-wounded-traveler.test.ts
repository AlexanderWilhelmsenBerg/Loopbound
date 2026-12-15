import { describe, expect, it } from "vitest";
import { loopStateValue } from "../src/engine/deadlines";
import { createLoopState } from "../src/engine/LoopManager";
import { D } from "../src/engine/num";
import { setSkillCompetence } from "../src/engine/skills";
import type { PacingPreset } from "../src/model/types";
import { journalQuestEntries } from "../src/ui/journalQuestView";
import { locationRoutine } from "../src/ui/locationRoutine";
import { skipDialogue, veteranTestGame } from "./helpers";

const bellhollow = "village_bellhollow";
const forest = "forest_path";
const find = "act_find_bram_shelter";
const bind = "act_bind_bram_wound";
const carry = "act_help_bram_to_handcart";
const visit = "act_visit_bram_at_maren";
const speak = "act_speak_with_bram_after_rest";
const cutoff = 6 * 3600;
const dayTwo = 24 * 3600;

function fixture(pacing: PacingPreset = "standard") {
  const g = veteranTestGame();
  g.state.meta.pacingPreset = pacing;
  g.state.flags.bandit_wall_cleared = true;
  g.state.loop = createLoopState(g.state, g.content, 2);
  g.state.loop.worldState.path_open = true;
  return g;
}

type Game = ReturnType<typeof fixture>;

function settle(g: Game) {
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
}

function finish(g: Game, id: string, method?: string) {
  expect(g.performAction(id, method), id).toBe(true);
  settle(g);
}

function walk(g: Game, region: string) {
  expect(g.travelTo(region), region).toBe(true);
  settle(g);
  expect(g.state.loop.currentRegionId).toBe(region);
  skipDialogue(g);
}

function setClock(g: Game, sec: number) {
  g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = sec;
}

function stageTowerProof(g: Game) {
  g.state.loop.currentRegionId = "wizard_tower_inner";
  g.state.persistent.journal.topics.push(
    "topic_ritual_anchor", "evidence_glyph_grammar", "evidence_living_anchor",
    "evidence_flow_imbalance", "evidence_scale_error", "evidence_unified_proof",
    "evidence_candidate_screening", "evidence_vane_authorization",
  );
}

function sendSoloCart(g: Game) {
  walk(g, forest);
  finish(g, find, "m_follow_bram_drag");
  expect(g.activeDialogue?.def.lines.every(line => line.speaker !== "bram")).toBe(true);
  skipDialogue(g);
  finish(g, bind, "m_bind_bram_with_sash");
  expect(g.performAction(carry, "m_lift_bram_in_bess_sack")).toBe(false);
  finish(g, carry, "m_help_bram_to_handcart");
  expect(g.activeDialogue?.def.id).toBe("dlg_bram_handcart");
  expect(g.activeDialogue?.def.lines.every(line => line.speaker !== "bram")).toBe(true);
  skipDialogue(g);
}

const bram = (g: Game) => loopStateValue(g.state, g.content, "wounded_traveler");
const rescue = (g: Game) => loopStateValue(g.state, g.content, "terminal_coupling");

describe("Bram on Forest Path", () => {
  it("keeps a distant death quiet and lets the player use the witnessed route next loop", () => {
    const g = fixture();
    walk(g, bellhollow);
    expect(g.performAction(find)).toBe(false);
    expect(g.performAction(visit)).toBe(false);
    setClock(g, cutoff - 1);
    expect(g.performAction("act_listen_gossip")).toBe(true);
    g.advanceLoop(1);
    expect(bram(g)).toBe("dead");
    expect(g.activeDialogue).toBeNull();
    expect(g.state.loop.log.some(entry => /bram|traveler/i.test(JSON.stringify(entry)))).toBe(false);
    expect(g.state.persistent.journal.topics).not.toContain("topic_bram_aftermath");
    g.cancelTask();

    walk(g, forest);
    expect(g.performAction(bind)).toBe(false);
    expect(g.performAction(find, "m_follow_bess_below_the_bend")).toBe(false);
    finish(g, find, "m_follow_bram_drag");
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_aftermath");
    expect(g.state.persistent.journal.topics).toEqual(expect.arrayContaining(["topic_bram_shelter", "topic_bram_aftermath"]));
    expect(g.state.persistent.journal.topics).not.toContain("topic_bram_wound");
    skipDialogue(g);

    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    expect(bram(g)).toBe("bleeding");
    walk(g, forest);
    expect(g.performAction(find, "m_follow_bram_drag")).toBe(false);
    expect(g.performAction(find, "m_return_to_bram_shelter")).toBe(true);
    expect(g.state.loop.activeTask?.remainingLoopSec).toBe(120);
    settle(g);
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_found");
    expect(g.state.persistent.journal.topics).toContain("topic_bram_wound");
  });

  it("uses the real errands to shorten search, lifting and travel, then changes Maren’s bench", () => {
    const g = fixture();
    walk(g, bellhollow);
    finish(g, "act_ask_poll_about_charcoal");
    skipDialogue(g);
    finish(g, "act_inspect_pike_storm_bell");
    skipDialogue(g);
    walk(g, forest);
    finish(g, "act_follow_orm_cart", "m_follow_charcoal_flecks");
    finish(g, "act_fetch_orm_charcoal");
    expect(g.activeDialogue?.def.lines.some(line => line.text.includes("spare sack"))).toBe(true);
    skipDialogue(g);
    expect(g.performAction(find, "m_follow_bess_below_the_bend")).toBe(true);
    expect(g.state.loop.activeTask?.remainingLoopSec).toBe(300);
    settle(g);
    skipDialogue(g);
    walk(g, bellhollow);
    finish(g, "act_deliver_orm_charcoal");
    skipDialogue(g);
    finish(g, "act_fix_pike_rope_guide", "m_fit_poll_offcut");
    skipDialogue(g);
    expect(locationRoutine(g.state)).not.toContain("curtained bed");
    walk(g, forest);
    finish(g, bind, "m_bind_bram_with_sash");
    expect(g.performAction(carry, "m_lift_bram_in_bess_sack")).toBe(true);
    expect(g.state.loop.activeTask?.remainingLoopSec).toBe(300);
    settle(g);
    expect(bram(g)).toBe("on_handcart");
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_handcart_with_bell");
    skipDialogue(g);
    expect(locationRoutine(g.state)).toContain("Toren’s cart");
    expect(g.state.loop.worldState.toren_transporting_bram_this_loop).toBe(true);

    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.performAction("act_explore_forest_path")).toBe(true);
    g.advanceLoop(599);
    expect(bram(g)).toBe("on_handcart");
    g.advanceLoop(1);
    expect(bram(g)).toBe("in_bed");
    expect(g.state.loop.worldState.toren_transporting_bram_this_loop).toBe(false);
    g.cancelTask();
    walk(g, bellhollow);
    expect(locationRoutine(g.state)).toContain("Bess’s charcoal is heating the wash water");
    expect(locationRoutine(g.state)).toContain("Orren has kept a gap");
    finish(g, visit);
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_in_bed");
    expect(g.activeDialogue?.def.lines.every(line => line.speaker !== "bram")).toBe(true);
    skipDialogue(g);
    expect(g.performAction(speak)).toBe(false);

    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    expect(bram(g)).toBe("bleeding");
    expect(g.state.loop.worldState.bram_bess_help_this_loop).toBeUndefined();
    expect(g.state.loop.worldState.bram_bell_passage_this_loop).toBeUndefined();
    expect(g.state.persistent.journal.topics).toContain("topic_bram_shelter");
  });

  it("keeps Toren out of the market until the cart arrives, including on an old mid-trip save", () => {
    const g = fixture();
    g.state.flags.tracked_first_animal = true;
    setSkillCompetence(g.state, "tracking", 5);
    setSkillCompetence(g.state, "hunting", 5);
    sendSoloCart(g);
    g.state.persistent.journal.topics.push("poi_bellhollow_back_lanes");
    walk(g, bellhollow);
    expect(bram(g)).toBe("on_handcart");
    expect(locationRoutine(g.state)).toContain("He’ll be back at his stall");

    delete g.state.loop.worldState.toren_transporting_bram_this_loop;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(locationRoutine(g.state)).toContain("He’ll be back at his stall");
    const lessons = [
      "act_learn_tracking_from_toren",
      "act_learn_hunting_from_toren",
      "act_learn_field_dressing_from_toren",
    ];
    const visible = () => g.visibleActions().map(action => action.id);
    for (const lesson of lessons) {
      expect(visible()).not.toContain(lesson);
      expect(g.performAction(lesson)).toBe(false);
    }
    const trade = "act_trade_toren_boar_tusks";
    g.state.flags.field_dressing_known = true;
    g.state.loop.resources.intact_boar_tusk_pair = D(1);
    expect(visible()).not.toContain(trade);
    expect(g.performAction(trade)).toBe(false);
    expect(g.state.loop.resources.intact_boar_tusk_pair.eq(1)).toBe(true);

    expect(g.performAction("act_listen_gossip")).toBe(true);
    const arrival = g.state.loop.worldState["engine:scheduledBoundary:bram_handcart_arrival"];
    expect(typeof arrival).toBe("number");
    g.advanceLoop(Number(arrival) - g.state.loop.inLoopClockSec - 1);
    expect(visible()).not.toContain(trade);
    g.advanceLoop(1);
    g.cancelTask();
    expect(bram(g)).toBe("in_bed");
    expect(locationRoutine(g.state)).toContain("curtained bed");
    expect(visible()).toContain(trade);
    finish(g, trade);
    expect(g.state.loop.resources.intact_boar_tusk_pair.eq(0)).toBe(true);
    g.state.flags.field_dressing_known = false;
    expect(visible()).toEqual(expect.arrayContaining(lessons));
    for (const lesson of lessons) {
      finish(g, lesson);
      skipDialogue(g);
    }
  });

  it("gives the rescue Journal a waiting step only while Toren is in transit", () => {
    const g = fixture();
    g.state.persistent.journal.topics.push("topic_bandit_movements", "poi_bellhollow_back_lanes");
    sendSoloCart(g);
    walk(g, bellhollow);
    const rescueStep = () => journalQuestEntries(g).main;
    expect(rescueStep()).toMatchObject({
      status: "waiting", text: "Toren is bringing Bram to Maren.",
      detail: expect.stringContaining("when he returns to his market stall"),
      destination: { id: bellhollow, here: true },
    });
    expect(rescueStep()?.actionId).toBeUndefined();
    finish(g, "act_listen_gossip");
    expect(bram(g)).toBe("in_bed");
    expect(rescueStep()).toMatchObject({ status: "active", actionId: "act_learn_tracking_from_toren" });
  });

  it("honours an already paid trade on import without starting a new one during transport", () => {
    const g = fixture();
    sendSoloCart(g);
    g.state.persistent.journal.topics.push("poi_bellhollow_back_lanes");
    walk(g, bellhollow);
    g.state.flags.field_dressing_known = true;
    const trade = g.content.actions.act_trade_toren_boar_tusks;
    const method = trade.methods[0];
    // An earlier build reserved the tusks before starting this task.
    g.state.loop.resources.intact_boar_tusk_pair = D(0);
    const rationsBeforeTrade = g.state.loop.resources.food_ration;
    g.state.loop.activeTask = {
      kind: "action", id: trade.id, methodId: method.id, label: trade.displayName,
      totalLoopSec: method.baseTimeCostSec, remainingLoopSec: 100, animationCategory: method.animationCategory,
    };
    delete g.state.loop.worldState.toren_transporting_bram_this_loop;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.activeTask?.remainingLoopSec).toBe(100);
    settle(g);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.resources.intact_boar_tusk_pair.eq(0)).toBe(true);
    expect(g.state.loop.resources.food_ration.eq(rationsBeforeTrade.add(2))).toBe(true);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.loop.resources.food_ration.eq(rationsBeforeTrade.add(2))).toBe(true);
    expect(g.performAction(trade.id)).toBe(false);
  });

  it("returns Toren to his ordinary stall when a loop ends during transport", () => {
    const g = fixture();
    sendSoloCart(g);
    expect(bram(g)).toBe("on_handcart");
    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    walk(g, bellhollow);
    expect(bram(g)).toBe("bleeding");
    expect(locationRoutine(g.state)).not.toContain("Toren’s place at the market is empty");
    expect(g.performAction("act_learn_tracking_from_toren")).toBe(true);
  });

  it("spends the real dressing and treats a load finishing exactly at 06:00 as too late", () => {
    const g = fixture();
    g.state.flags.trail_dressing_recipe_known = true;
    walk(g, forest);
    finish(g, find, "m_follow_bram_drag");
    skipDialogue(g);
    expect(g.performAction(bind, "m_bind_bram_with_dressing")).toBe(false);
    g.state.loop.resources.trail_dressing = D(1);
    finish(g, bind, "m_bind_bram_with_dressing");
    expect(g.state.loop.resources.trail_dressing.eq(0)).toBe(true);
    expect(bram(g)).toBe("bandaged");

    expect(g.performAction(carry, "m_help_bram_to_handcart")).toBe(true);
    setClock(g, cutoff - g.state.loop.activeTask!.remainingLoopSec);
    settle(g);
    expect(bram(g)).toBe("dead");
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.log.some(entry => entry.text.includes("Toren puts his cap down"))).toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain("topic_bram_aftermath");
    expect(g.state.loop.worldState.bram_bell_passage_this_loop).toBeUndefined();
    finish(g, find, "m_return_to_bram_shelter");
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_aftermath");
  });

  it("waits through day one despite a successful Short Clock rescue, then lets Bram speak", () => {
    const g = fixture("shortClock");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(12 * 3600);
    sendSoloCart(g);
    expect(bram(g)).toBe("on_handcart");
    expect(g.performAction("act_explore_forest_path")).toBe(true);
    g.advanceLoop(1199);
    expect(bram(g)).toBe("on_handcart");
    g.advanceLoop(1);
    expect(bram(g)).toBe("in_bed");
    g.cancelTask();
    stageTowerProof(g);
    finish(g, "act_confront_wizard", "m_present_proof");
    expect(g.state.loop.inLoopClockSec).toBeLessThan(5 * 3600);
    expect(rescue(g)).toBe("prevented");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(120 * 3600);
    expect(bram(g)).toBe("in_bed");
    skipDialogue(g);

    g.state.loop.currentRegionId = bellhollow;
    setClock(g, dayTwo - 1);
    expect(g.performAction(speak)).toBe(false);
    expect(g.performAction("act_ask_bram_about_nella")).toBe(false);
    expect(g.performAction("act_listen_gossip")).toBe(true);
    g.advanceLoop(1);
    g.cancelTask();
    expect(bram(g)).toBe("awake");
    finish(g, speak);
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_ashcourt_courier");
    expect(g.state.persistent.journal.topics).toContain("topic_bram_courier");
    skipDialogue(g);
    finish(g, "act_ask_bram_about_nella");
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_nella_followup");
    expect(g.state.persistent.journal.topics).toContain("topic_bram_nella_intro");
    skipDialogue(g);

    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    walk(g, forest);
    finish(g, find, "m_return_to_bram_shelter");
    skipDialogue(g);
    finish(g, bind, "m_bind_bram_with_sash");
    finish(g, carry, "m_help_bram_to_handcart");
    skipDialogue(g);
    walk(g, bellhollow);
    finish(g, "act_listen_gossip");
    expect(bram(g)).toBe("in_bed");
    expect(rescue(g)).toBe("unresolved");
    finish(g, visit);
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_in_bed");
    skipDialogue(g);
    expect(g.state.loop.log).toContainEqual(expect.objectContaining({
      speaker: "You", text: expect.stringContaining("Can we set his satchel somewhere dry?"),
    }));
    expect(g.state.loop.log.some(entry => entry.speaker === "Bram")).toBe(false);
    expect(g.performAction(speak)).toBe(false);
    expect(g.performAction("act_ask_bram_about_nella")).toBe(false);
  });

  it("stays asleep into day two in Standard until the rescue actually succeeds that loop", () => {
    const g = fixture();
    sendSoloCart(g);
    walk(g, bellhollow);
    setClock(g, dayTwo - 1);
    expect(g.performAction("act_listen_gossip")).toBe(true);
    g.advanceLoop(1);
    g.cancelTask();
    expect(bram(g)).toBe("in_bed");
    expect(g.performAction(speak)).toBe(false);
    expect(g.state.persistent.journal.topics).not.toContain("topic_bram_courier");
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(bram(g)).toBe("in_bed");
    stageTowerProof(g);
    finish(g, "act_confront_wizard", "m_present_proof");
    expect(rescue(g)).toBe("prevented");
    expect(bram(g)).toBe("awake");
  });

  it("reconciles a pre-feature save after the cutoff without inventing observations", () => {
    const g = fixture();
    delete g.state.loop.worldState.wounded_traveler;
    setClock(g, cutoff + 30);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(bram(g)).toBe("dead");
    expect(g.state.flags.bram_shelter_known).toBeUndefined();
    expect(g.state.persistent.journal.topics).not.toContain("topic_bram_aftermath");
    expect(g.activeDialogue).toBeNull();
  });

  it("keeps a traveler from the earlier draft asleep on restore without a same-loop rescue", () => {
    const g = fixture();
    g.state.loop.currentRegionId = bellhollow;
    g.state.loop.worldState.wounded_traveler = "awake";
    g.state.loop.pendingDialogue = { id: "dlg_bram_after_rest", lineIndex: 0, queue: [] };
    setClock(g, dayTwo + 30);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(bram(g)).toBe("in_bed");
    expect(g.activeDialogue).toBeNull();
    expect(g.performAction(speak)).toBe(false);
  });

  it("discards an in-progress legacy conversation without using up the later visit", () => {
    const g = fixture();
    g.state.loop.currentRegionId = bellhollow;
    g.state.loop.worldState.wounded_traveler = "awake";
    g.state.loop.activeTask = {
      kind: "action",
      id: speak,
      methodId: "m_speak_to_bram",
      label: "Ask where he was headed",
      totalLoopSec: 300,
      remainingLoopSec: 100,
      animationCategory: "study_solo",
    };
    setClock(g, dayTwo + 30);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(bram(g)).toBe("in_bed");
    expect(g.state.loop.activeTask).toBeNull();
    stageTowerProof(g);
    finish(g, "act_confront_wizard", "m_present_proof");
    skipDialogue(g);
    g.state.loop.currentRegionId = bellhollow;
    finish(g, speak);
    expect(g.state.persistent.journal.topics).toContain("topic_bram_courier");
  });
});
