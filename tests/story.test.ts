import { describe, expect, it } from "vitest";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";
import { effectiveMethodTimeSec } from "../src/engine/modifiers";

describe("Act 1 story flow through the generic event engine (spec §9/§10)", () => {
  it("plays the prologue: an evening with the friend → kidnapping → chase → amulet → death → loop 2", () => {
    const g = newTestGame();
    g.selectGender("girl");

    // Loop 1 begins in the orchard, with the friend still alive and present.
    expect(g.state.loop.currentRegionId).toBe("orchard_row");
    expect(g.activeDialogue?.def.id).toBe("dlg_orchard_evening");
    expect(g.friendName()).toBe("Kestrel");
    skipDialogue(g);

    // The friend teaches search-before-gather: nothing is gatherable until
    // you have looked for it.
    const before = g.visibleActions().map((a) => a.id);
    expect(before).toContain("act_search_hedgerow");
    expect(before).not.toContain("act_gather_hedgerow_herbs");

    expect(g.performAction("act_search_hedgerow")).toBe(true);
    g.advanceLoop(500);
    expect(g.activeDialogue?.def.id).toBe("dlg_wren_teaches");
    skipDialogue(g);

    expect(g.state.flags["found_orchard_herbs"]).toBe(true);
    expect(g.visibleActions().map((a) => a.id)).toContain("act_gather_hedgerow_herbs");
    expect(g.performAction("act_gather_hedgerow_herbs")).toBe(true);
    g.advanceLoop(200);
    expect(g.state.loop.resources["herbs"].gt(0)).toBe(true);

    // The raid takes the friend and reduces the orchard to the three chase choices.
    g.advanceLoop(2700);
    expect(g.activeDialogue?.def.id).toBe("dlg_opening");
    skipDialogue(g);

    expect(g.visibleActions().map((a) => a.id)).toContain("act_follow_bandits");
    expect(g.performAction("act_follow_bandits")).toBe(true);
    g.advanceLoop(2000);
    expect(g.activeDialogue?.def.id).toBe("dlg_routes_handoff");
    skipDialogue(g);

    // Follow the discovered route one location at a time.
    expect(g.travelTo("orchard_gate")).toBe(true);
    g.advanceLoop(400);
    expect(g.state.loop.currentRegionId).toBe("orchard_gate");
    expect(g.activeDialogue?.def.id).toBe("dlg_old_stile");
    skipDialogue(g);

    expect(g.travelTo("briar_lane")).toBe(true);
    g.advanceLoop(500);
    expect(g.state.loop.currentRegionId).toBe("briar_lane");
    expect(g.activeDialogue?.def.id).toBe("dlg_briar_lane");
    skipDialogue(g);

    expect(g.travelTo("creek_ford")).toBe(true);
    g.advanceLoop(600);
    expect(g.state.loop.currentRegionId).toBe("creek_ford");
    expect(g.activeDialogue?.def.id).toBe("dlg_creek_ford");
    skipDialogue(g);

    expect(g.performAction("act_read_creek_trail")).toBe(true);
    g.advanceLoop(500);
    expect(g.activeDialogue?.def.id).toBe("dlg_creek_trail_found");
    skipDialogue(g);

    expect(g.travelTo("fallen_oak")).toBe(true);
    g.advanceLoop(500);
    expect(g.state.loop.currentRegionId).toBe("fallen_oak");
    expect(g.activeDialogue?.def.id).toBe("dlg_bandit_drops_amulet");
    skipDialogue(g);

    // Arriving in the Hollow reveals the object that fell from the bandit.
    expect(g.travelTo("amulet_hollow")).toBe(true);
    g.advanceLoop(500);
    expect(g.state.loop.currentRegionId).toBe("amulet_hollow");
    expect(g.activeDialogue?.def.id).toBe("dlg_shadowing");
    skipDialogue(g);

    // Search the hollow, find the amulet.
    expect(g.performAction("act_search_hollow")).toBe(true);
    g.advanceLoop(700);
    expect(g.activeDialogue?.def.id).toBe("dlg_find_amulet");
    skipDialogue(g); // takes "Put it on."

    // Wear it — and die for the first time.
    expect(g.performAction("act_wear_amulet")).toBe(true);
    g.advanceLoop(200);
    expect(g.activeDialogue?.def.id).toBe("dlg_first_death");
    skipDialogue(g); // final choice ends the loop

    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.state.flags["wore_amulet_once"]).toBe(true);
    expect(g.summary).not.toBeNull();
    expect(g.summary!.muscleMemory.total.gt(0)).toBe(true); // first real loop settlement pays

    g.beginNextLoop();
    expect(g.state.loop.loopNumber).toBe(2);
    // Loop 2 resets to the amulet moment in the Hollow — never back to the
    // orchard, which only ever existed before the loop began.
    expect(g.state.loop.currentRegionId).toBe("amulet_hollow");
    expect(g.activeDialogue?.def.id).toBe("dlg_wake"); // loop 2 wake variant
  });

  it("kills the player via the nested bandit deadline unless hidden or sentry down", () => {
    const g = veteranTestGame();
    g.advanceLoop(10801);
    expect(g.activeDialogue?.def.id).toBe("dlg_ambush");
    skipDialogue(g);
    expect(g.state.loop.ended?.cause).toBe("death");
  });

  it("spares the player who hid before the sweep", () => {
    const g = veteranTestGame();
    g.state.loop.loopNumber = 2;
    expect(g.performAction("act_hide_in_hollow")).toBe(true);
    g.advanceLoop(1300); // completes hide (~20 min compressed none)
    expect(g.state.loop.worldState["hidden"]).toBe(true);
    g.advanceLoop(20000);
    expect(g.state.loop.ended).toBeNull();
  });

  it("clears the bandit wall after enough remembered sentry fights, then reveals the wizard", () => {
    const g = veteranTestGame();
    g.state.loop.loopNumber = 6;

    // Four previous deaths have taught the player the sentry's pattern. The
    // fifth attempt is the first one the progression model permits to succeed.
    g.state.persistent.muscleMemory.lifetimeReps["rep_swordplay"] = 4;
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      g.state.flags[`sentry_attempt_${attempt}`] = true;
    }

    expect(g.performAction("act_scavenge_sword")).toBe(true);
    g.advanceLoop(1000);
    expect(g.state.loop.worldState["has_sword"]).toBe(true);

    expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    g.advanceLoop(700);
    skipDialogue(g); // first-victory dialogue and any queued beat
    expect(g.state.loop.worldState["sentry_down"]).toBe(true);
    expect(g.state.loop.worldState["path_open"]).toBe(true);

    // Travel the opened route to the camp.
    expect(g.travelTo("forest_path")).toBe(true);
    g.advanceLoop(2000);
    expect(g.state.loop.currentRegionId).toBe("forest_path");
    expect(g.travelTo("bandit_camp")).toBe(true);
    g.advanceLoop(2000);

    // Arrival fires the reveal: wall cleared + journal topic, permanently.
    expect(g.state.flags["bandit_wall_cleared"]).toBe(true);
    expect(g.state.persistent.journal.topics).toContain("topic_wizard_trail");
    skipDialogue(g);

    // Next loop the path is open from the start (evt_path_known).
    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.state.loop.worldState["path_open"]).toBe(true);
  });

  it("journal topics are route-independent: gossip teaches what scouting also teaches", () => {
    const g = veteranTestGame();
    g.state.flags["bandit_wall_cleared"] = true;

    // Route A: village gossip.
    g.state.loop.currentRegionId = "village_bellhollow";
    expect(g.performAction("act_listen_gossip")).toBe(true);
    g.advanceLoop(1000);
    expect(g.state.persistent.journal.topics).toContain("topic_bandit_movements");
    const via = g.state.persistent.journal.discoveredVia["topic_bandit_movements"];
    expect(via).toBe("evt_gossip");

    // Later, route B fires too — topic stays attributed to first discovery.
    g.state.loop.currentRegionId = "forest_path";
    expect(g.performAction("act_scout_patrols")).toBe(true);
    g.advanceLoop(1000);
    expect(g.state.persistent.journal.discoveredVia["topic_bandit_movements"]).toBe("evt_gossip");
  });

  it("solved puzzles become near-instant forever (spec §7.7)", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    const action = g.content.actions["act_crack_tower_gate_lock"];
    const method = action.methods[0];

    const before = effectiveMethodTimeSec(g.state, g.content, method);
    expect(before).toBeGreaterThan(1000);

    g.state.flags["puzzle_tower_lock_solved"] = true;
    const after = effectiveMethodTimeSec(g.state, g.content, method);
    expect(after).toBeLessThanOrEqual(15);
  });

  it("the climax argue ending requires the evidence case and completes the campaign", () => {
    const g = veteranTestGame("girl");
    g.state.flags["bandit_wall_cleared"] = true;
    g.state.flags["ritual_seen"] = true;
    g.state.loop.currentRegionId = "wizard_tower_inner";

    // Without evidence, only pleading is available — and it kills you.
    const confront = g.content.actions["act_confront_wizard"];
    const available = confront.methods.filter((m) => g.methodAvailable(m));
    expect(available.map((m) => m.id)).toEqual(["m_plead"]);

    // Build the full evidence case.
    for (const t of [
      "evidence_glyph_grammar",
      "evidence_living_anchor",
      "evidence_flow_imbalance",
      "evidence_scale_error",
      "evidence_unified_proof",
    ]) {
      g.state.persistent.journal.topics.push(t);
    }
    const withEvidence = confront.methods.filter((m) => g.methodAvailable(m));
    expect(withEvidence.map((m) => m.id)).toContain("m_present_proof");

    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(true);
    g.advanceLoop(2000);
    expect(g.activeDialogue?.def.id).toBe("dlg_ending_argue");
    skipDialogue(g);
    expect(g.state.flags["campaignComplete"]).toBe(true);
    expect(g.state.loop.ended?.cause).toBe("objective_complete");
  });

  it("magical backfire is a real death vector without Mana Control", () => {
    const g = veteranTestGame();
    g.state.flags["bandit_wall_cleared"] = true;
    g.state.persistent.aptitude.evocation.level = 1;

    expect(g.performAction("act_overchannel")).toBe(true);
    g.advanceLoop(1000);
    expect(g.activeDialogue?.def.id).toBe("dlg_backfire");
    skipDialogue(g);
    expect(g.state.loop.ended?.cause).toBe("death");

    // With Mana Control tier 1, the same action is safe.
    g.beginNextLoop();
    skipDialogue(g);
    g.state.persistent.aptitude.manaControl.level = 1;
    expect(g.performAction("act_overchannel")).toBe(true);
    g.advanceLoop(1000);
    expect(g.state.loop.ended).toBeNull();
    expect(g.state.loop.resources.mana.gte(40)).toBe(true);
  });
});
