import { describe, expect, it } from "vitest";
import { setSkillCompetence } from "../src/engine/skills";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";
import {
  effectiveActionTimeSec,
  effectiveMethodTimeSec,
  groupPracticeRepId,
  taskPracticeRepId,
} from "../src/engine/modifiers";

function keepTimeMoving(g: ReturnType<typeof newTestGame>): void {
  g.state.loop.activeTask = {
    kind: "study",
    id: "__test_active_time__",
    label: "Test activity",
    totalLoopSec: -1,
    remainingLoopSec: -1,
    animationCategory: "study_solo",
  };
}

describe("Act 1 story flow through the generic event engine (spec §9/§10)", () => {
  it("plays the prologue: chase → bind amulet → continue loop 1 → first death → loop 2", () => {
    const g = newTestGame();
    g.selectGender("girl");

    expect(g.state.loop.currentRegionId).toBe("orchard_row");
    expect(g.activeDialogue?.def.id).toBe("dlg_orchard_evening");
    expect(g.friendName()).toBe("Kestrel");
    skipDialogue(g);

    const before = g.visibleActions().map((a) => a.id);
    expect(before).toContain("act_search_hedgerow");
    expect(before).not.toContain("act_gather_hedgerow_herbs");

    expect(g.performAction("act_search_hedgerow")).toBe(true);
    g.advanceLoop(500);
    expect(g.activeDialogue?.def.id).toBe("dlg_wren_teaches");
    skipDialogue(g);

    expect(g.state.flags["found_orchard_herbs"]).toBe(true);
    expect(g.visibleActions().map((a) => a.id)).toContain(
      "act_gather_hedgerow_herbs",
    );
    expect(g.performAction("act_gather_hedgerow_herbs")).toBe(true);
    g.advanceLoop(200);
    expect(g.state.loop.resources["herbs"].gt(0)).toBe(true);

    // Idle menu time no longer advances the story. Spend the remaining harvest
    // evening actually walking with the friend until the timed raid beat fires.
    let guard = 0;
    while (g.activeDialogue?.def.id !== "dlg_opening" && guard++ < 40) {
      // The walk has its own small talk; only the raid ends the evening.
      if (g.activeDialogue) {
        skipDialogue(g);
        continue;
      }
      expect(g.performAction("act_walk_with_wren")).toBe(true);
      const duration = g.state.loop.activeTask!.remainingLoopSec;
      g.advanceLoop(duration + 1);
    }
    expect(g.activeDialogue?.def.id).toBe("dlg_opening");
    skipDialogue(g);

    expect(g.visibleActions().map((a) => a.id)).toContain("act_follow_bandits");
    expect(g.performAction("act_follow_bandits")).toBe(true);
    g.advanceLoop(2000);
    expect(g.activeDialogue?.def.id).toBe("dlg_routes_handoff");
    skipDialogue(g);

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

    expect(g.travelTo("amulet_hollow")).toBe(true);
    g.advanceLoop(500);
    expect(g.state.loop.currentRegionId).toBe("amulet_hollow");
    expect(g.activeDialogue?.def.id).toBe("dlg_shadowing");
    skipDialogue(g);

    expect(g.performAction("act_search_hollow")).toBe(true);
    g.advanceLoop(700);
    expect(g.activeDialogue?.def.id).toBe("dlg_find_amulet");
    skipDialogue(g);

    expect(g.performAction("act_wear_amulet")).toBe(true);
    g.advanceLoop(200);
    expect(g.activeDialogue?.def.id).toBe("dlg_amulet_bound");
    skipDialogue(g);

    expect(g.state.flags["wore_amulet_once"]).toBe(true);
    expect(g.state.loop.loopNumber).toBe(1);
    expect(g.state.loop.ended).toBeNull();
    expect(g.summary).toBeNull();
    // Binding the amulet opens the Hollow for real work — but the old
    // campsite is something you have to walk to, not something loop 2 hands you.
    const boundActions = g.visibleActions().map((a) => a.id);
    expect(boundActions).toContain("act_explore_amulet_hollow");
    expect(boundActions).not.toContain("act_scavenge_sword");

    g.endLoop("death", "Your first death with the amulet bound.");
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.summary?.nextLoopNumber).toBe(2);
    expect(g.summary!.muscleMemory.total.gt(0)).toBe(true);

    g.beginNextLoop();
    expect(g.state.loop.loopNumber).toBe(2);
    expect(g.state.loop.currentRegionId).toBe("amulet_hollow");
    expect(g.activeDialogue?.def.id).toBe("dlg_wake");
  });

  it("kills the player via the nested bandit deadline only while lived time is passing", () => {
    const g = veteranTestGame();

    g.advanceLoop(50_000);
    expect(g.state.loop.doomClock.elapsedSec).toBe(0);
    expect(g.activeDialogue).toBeNull();

    keepTimeMoving(g);
    g.advanceLoop(10801);
    expect(g.activeDialogue?.def.id).toBe("dlg_ambush");
    skipDialogue(g);
    expect(g.state.loop.ended?.cause).toBe("death");
  });

  // The sweep is the Hollow's bandits looking for the Hollow's shadow. Without
  // a region condition it also killed the player in Bellhollow's market square,
  // over dialogue reading "same hollow as always".
  it("keeps the bandit sweep in the Hollow, and leaves it armed for whoever walks back in", () => {
    const g = veteranTestGame();
    expect(g.travelTo("village_bellhollow")).toBe(true);
    g.advanceLoop(2000);
    skipDialogue(g);
    expect(g.state.loop.currentRegionId).toBe("village_bellhollow");

    keepTimeMoving(g);
    g.advanceLoop(12_000);
    expect(g.state.loop.inLoopClockSec).toBeGreaterThan(10_800);
    expect(g.state.loop.ended).toBeNull();
    expect(g.activeDialogue).toBeNull();

    g.state.loop.activeTask = null;
    expect(g.travelTo("amulet_hollow")).toBe(true);
    g.advanceLoop(3000);
    expect(g.state.loop.currentRegionId).toBe("amulet_hollow");
    expect(g.activeDialogue?.def.id).toBe("dlg_ambush");
    skipDialogue(g);
    expect(g.state.loop.ended?.cause).toBe("death");
  });

  it("spares the player who hid before the sweep while later active time passes", () => {
    const g = veteranTestGame();
    g.state.loop.loopNumber = 2;
    expect(g.performAction("act_hide_in_hollow")).toBe(true);
    g.advanceLoop(1300);
    expect(g.state.loop.worldState["hidden"]).toBe(true);

    keepTimeMoving(g);
    g.advanceLoop(20000);
    expect(g.state.loop.ended).toBeNull();
  });

  it("clears the sentry wall, then requires a camp search before revealing where the friend went", () => {
    const g = veteranTestGame();
    g.state.loop.loopNumber = 6;
    g.state.flags.hollow_campsite_known = true; // already walked the Hollow this far

    const fightAction = g.content.actions.act_fight_bandit_sentry;
    const fight = fightAction.methods.find((m) => m.id === "method_sword")!;
    g.state.persistent.muscleMemory.lifetimeReps[
      taskPracticeRepId(fightAction, fight)
    ] = 100;
    g.state.persistent.muscleMemory.lifetimeReps[groupPracticeRepId("combat")] =
      25;

    expect(g.performAction("act_scavenge_sword")).toBe(true);
    g.advanceLoop(1000);
    expect(g.state.loop.worldState["has_sword"]).toBe(true);

    const fightTime = effectiveActionTimeSec(
      g.state,
      g.content,
      fightAction,
      fight,
    );
    expect(fightTime).toBeLessThan(3000);
    expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(
      true,
    );
    g.advanceLoop(fightTime + 100);
    skipDialogue(g);
    expect(g.state.loop.worldState["sentry_down"]).toBe(true);
    expect(g.state.loop.worldState["path_open"]).toBe(true);
    expect(g.visibleActions().map(action => action.id)).not.toContain("act_hide_in_hollow");
    expect(g.performAction("act_hide_in_hollow", "m_hide")).toBe(false);

    expect(g.travelTo("forest_path")).toBe(true);
    g.advanceLoop(2000);
    expect(g.state.loop.currentRegionId).toBe("forest_path");
    setSkillCompetence(g.state, "tracking", 5);
    setSkillCompetence(g.state, "sneaking", 5);
    for (let i = 0; i < 4; i++) {
      expect(g.performAction("act_trace_camp_approach")).toBe(true);
      g.advanceLoop(900);
    }
    expect(g.travelTo("bandit_camp")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.flags["bandit_wall_cleared"]).not.toBe(true);
    expect(g.performAction("act_infiltrate_bandit_camp")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);

    expect(g.state.flags["bandit_wall_cleared"]).toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain(
      "topic_wizard_trail",
    );
    expect(g.activeDialogue?.def.id).toBe("dlg_camp_needs_search");
    skipDialogue(g);

    expect(g.performAction("act_search_command_tent")).toBe(true);
    g.advanceLoop(2000);
    expect(g.state.persistent.journal.topics).toContain("topic_wizard_trail");
    expect(g.state.flags["map_known_wizard_tower_outer"]).toBe(true);
    expect(g.activeDialogue?.def.id).toBe("dlg_camp_trail_found");
    skipDialogue(g);

    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.state.loop.worldState["path_open"]).toBe(true);
  });

  // Route-independence means alternatives, not a 900-second shortcut past a
  // reward that costs nine sweeps across three loops. Before the wall is
  // cleared the Hollow's 90% survey is the only place the sentry's beat comes
  // from; after it, gossip and scouting and eavesdropping all teach it.
  it("journal topics are route-independent once the wall is cleared, and not before", () => {
    const early = veteranTestGame();
    early.state.loop.currentRegionId = "village_bellhollow";
    expect(early.performAction("act_listen_gossip")).toBe(true);
    early.advanceLoop(1000);
    expect(early.state.persistent.journal.topics).toContain(
      "topic_amulet_lore",
    );
    expect(early.state.persistent.journal.topics).not.toContain(
      "topic_bandit_movements",
    );

    const g = veteranTestGame();
    g.state.flags["bandit_wall_cleared"] = true;

    g.state.loop.currentRegionId = "village_bellhollow";
    expect(g.performAction("act_listen_gossip")).toBe(true);
    g.advanceLoop(1000);
    expect(g.state.persistent.journal.topics).toContain(
      "topic_bandit_movements",
    );
    const via =
      g.state.persistent.journal.discoveredVia["topic_bandit_movements"];
    expect(via).toBe("evt_gossip_patrols");

    g.state.loop.currentRegionId = "forest_path";
    expect(g.performAction("act_scout_patrols")).toBe(true);
    g.advanceLoop(1000);
    expect(
      g.state.persistent.journal.discoveredVia["topic_bandit_movements"],
    ).toBe("evt_gossip_patrols");
  });

  // The Hollow's 90% milestone records the exact timing window. Observation
  // makes the route conceivable; quiet footwork remains an independent
  // capability, so the Method is named but unavailable until that is learned.
  it("offers the surveyed slip-past route as a named lock until quiet footwork exists", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_fight_bandit_sentry;
    const slip = action.methods.find((m) => m.id === "method_slip_past")!;
    expect(slip.lockedHint).toBeTruthy();

    // Timing the exact western watch is half the key.
    g.state.persistent.journal.topics.push("poi_hollow_west_watch");
    expect(g.methodAvailable(slip)).toBe(false);

    // Shown even though swordplay is available — that is the whole point.
    g.state.loop.worldState["has_sword"] = true;
    expect(
      action.methods.filter((m) => g.methodAvailable(m)).map((m) => m.id),
    ).toContain("method_sword");
    expect(g.shownLockedMethods(action)).toContain(slip);

    // The other sentry approaches keep their existing discovery presentation.
    for (const method of action.methods) {
      if (method === slip) continue;
      expect(method.lockedHint, method.id).toBeUndefined();
    }

    // Force a prior kill here too: the bypass must not re-award first blood.
    g.state.flags["first_sentry_win"] = true;
    g.state.flags["skill_shadowstep_known"] = true;
    expect(g.methodAvailable(slip)).toBe(true);
    expect(g.shownLockedMethods(action)).not.toContain(slip);

    expect(g.performAction("act_fight_bandit_sentry", "method_slip_past")).toBe(
      true,
    );
    g.advanceLoop(
      effectiveActionTimeSec(g.state, g.content, action, slip) + 100,
    );
    skipDialogue(g);
    expect(g.state.loop.worldState["sentry_down"]).toBe(true);
    expect(g.state.loop.worldState["path_open"]).toBe(true);
    expect(g.state.persistent.achievements).not.toContain("first_blood");
  });

  // Capability and observation can now be earned without a prior sentry kill.
  // evt_first_victory triggers on the action, so the bloodless Method must
  // mechanically remain incapable of awarding first blood.
  it("never calls slipping past a man first blood, whatever else is true", () => {
    const g = veteranTestGame();
    const action = g.content.actions["act_fight_bandit_sentry"];
    const slip = action.methods.find((m) => m.id === "method_slip_past")!;

    // Deliberately NOT setting first_sentry_win: this is a legitimate Slice-7 order.
    expect(g.state.flags["first_sentry_win"]).toBeFalsy();
    g.state.persistent.journal.topics.push("poi_hollow_west_watch");
    g.state.flags["skill_shadowstep_known"] = true;

    expect(g.performAction("act_fight_bandit_sentry", "method_slip_past")).toBe(
      true,
    );
    g.advanceLoop(
      effectiveActionTimeSec(g.state, g.content, action, slip) + 100,
    );
    skipDialogue(g);

    expect(g.state.loop.worldState["sentry_down"]).toBe(true);
    expect(g.state.persistent.achievements).not.toContain("first_blood");
    // The kill is still unearned, so the next loop's fight can still be a first.
    expect(g.state.flags["first_sentry_win"]).toBeFalsy();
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

  it("the proof rescue requires the signed evidence case and prevents terminal coupling without ending the loop", () => {
    const g = veteranTestGame("girl");
    g.state.flags["bandit_wall_cleared"] = true;
    g.state.flags["ritual_seen"] = true;
    g.state.loop.currentRegionId = "wizard_tower_inner";

    const confront = g.content.actions["act_confront_wizard"];
    const available = confront.methods.filter((m) => g.methodAvailable(m));
    expect(available.map((m) => m.id)).toEqual(["m_plead"]);

    for (const t of [
      "evidence_glyph_grammar",
      "evidence_living_anchor",
      "evidence_flow_imbalance",
      "evidence_scale_error",
      "evidence_unified_proof",
    ]) {
      g.state.persistent.journal.topics.push(t);
    }
    const withoutSignedRecords = confront.methods.filter((m) => g.methodAvailable(m));
    expect(withoutSignedRecords.map((m) => m.id)).not.toContain("m_present_proof");

    g.state.persistent.journal.topics.push(
      "evidence_candidate_screening",
      "evidence_vane_authorization",
    );
    const withEvidence = confront.methods.filter((m) => g.methodAvailable(m));
    expect(withEvidence.map((m) => m.id)).toContain("m_present_proof");

    expect(g.performAction("act_confront_wizard", "m_present_proof")).toBe(
      true,
    );
    g.advanceLoop(2000);
    expect(g.activeDialogue?.def.id).toBe("dlg_ending_argue");
    skipDialogue(g);

    expect(g.state.loop.worldState["terminal_coupling"]).toBe("prevented");
    expect(g.state.loop.doomClock.profileId).toBe("catastrophe_corrected");
    expect(g.state.loop.doomClock.totalDurationSec).toBe(432000);
    expect(g.state.flags["campaignComplete"]).not.toBe(true);
    expect(g.state.loop.ended).toBeNull();
  });

  it("magical backfire is a real death vector without Mana Control", () => {
    const g = veteranTestGame();
    g.state.flags["bandit_wall_cleared"] = true;
    // Tier levels are only valid when the corresponding magical knowledge has
    // actually been learned. Keep this story regression inside the real rules.
    g.state.flags["school_evocation_known"] = true;
    g.state.persistent.aptitude.evocation.level = 1;

    expect(g.performAction("act_overchannel")).toBe(true);
    g.advanceLoop(1000);
    expect(g.activeDialogue?.def.id).toBe("dlg_backfire");
    skipDialogue(g);
    expect(g.state.loop.ended?.cause).toBe("death");

    g.beginNextLoop();
    skipDialogue(g);
    g.state.flags["school_manaControl_known"] = true;
    g.state.persistent.aptitude.manaControl.level = 1;
    expect(g.performAction("act_overchannel")).toBe(true);
    g.advanceLoop(1000);
    expect(g.state.loop.ended).toBeNull();
    expect(g.state.loop.resources.mana.gte(40)).toBe(true);
  });
});
