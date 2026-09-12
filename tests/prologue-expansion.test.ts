import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { newTestGame, skipDialogue } from "./helpers";

const content = loadContent();

describe("expanded prologue chase", () => {
  it("replaces the direct Orchard Row to Hollow shortcut with the chase route", () => {
    const orchard = content.regions.orchard_row;
    expect(orchard.travelEdges.map((e) => e.toRegionId)).toEqual(["orchard_gate"]);

    expect(content.regions.orchard_gate.travelEdges.some((e) => e.toRegionId === "briar_lane")).toBe(true);
    expect(content.regions.briar_lane.travelEdges.some((e) => e.toRegionId === "creek_ford")).toBe(true);
    expect(content.regions.creek_ford.travelEdges.some((e) => e.toRegionId === "fallen_oak")).toBe(true);
    expect(content.regions.fallen_oak.travelEdges.some((e) => e.toRegionId === "amulet_hollow")).toBe(true);
  });

  it("turns the kidnapping into a hard choice between shadowing, help, and giving up", () => {
    const orchardActions = Object.values(content.actions).filter((a) => a.regionId === "orchard_row");
    const ordinary = orchardActions.filter((a) => !["act_follow_bandits", "act_run_for_help", "act_give_up_chase"].includes(a.id));

    for (const action of ordinary) {
      expect(action.visibleIf).toContainEqual({ type: "loopFlag", flag: "raid_happened", equals: false });
    }

    expect(content.actions.act_follow_bandits.displayName).toBe("Shadow the bandits");
    expect(content.actions.act_run_for_help.visibleIf).toContainEqual({ type: "loopFlag", flag: "raid_happened", equals: true });
    expect(content.actions.act_run_for_help.visibleIf).toContainEqual({ type: "loopFlag", flag: "chase_started", equals: false });
    expect(content.actions.act_give_up_chase.visibleIf).toContainEqual({ type: "loopFlag", flag: "raid_happened", equals: true });
    expect(content.actions.act_give_up_chase.visibleIf).toContainEqual({ type: "loopFlag", flag: "chase_started", equals: false });
  });

  it("makes the two non-chase choices explicit prologue failures", () => {
    const helpText = content.dialogues.dlg_ran_for_help.lines.map((line) => line.text).join(" ");
    const giveUpText = content.dialogues.dlg_gave_up_chase.lines.map((line) => line.text).join(" ");

    expect(helpText).toMatch(/missed the way the bandits took your friend/i);
    expect(helpText).toMatch(/never find them/i);
    expect(giveUpText).toMatch(/You are not the hero of the story/i);

    const helpEffects = content.dialogues.dlg_ran_for_help.lines.flatMap((line) => line.choices ?? []).flatMap((choice) => choice.effects ?? []);
    const giveUpEffects = content.dialogues.dlg_gave_up_chase.lines.flatMap((line) => line.choices ?? []).flatMap((choice) => choice.effects ?? []);
    expect(helpEffects.some((effect) => effect.type === "endLoop")).toBe(true);
    expect(giveUpEffects.some((effect) => effect.type === "endLoop")).toBe(true);
  });

  it("explicitly directs the player to Routes after shadowing the bandits", () => {
    const event = content.storyEvents.find((e) => e.id === "evt_chase_started");
    expect(event?.effects).toContainEqual({ type: "showDialogue", dialogueId: "dlg_routes_handoff" });

    const handoff = content.dialogues.dlg_routes_handoff.lines.map((line) => line.text).join(" ");
    expect(handoff).toMatch(/Open Routes/i);
    expect(handoff).toMatch(/Old Stile/i);
  });

  it("requires the creek search before the fallen oak opens", () => {
    const fallenOak = content.regions.fallen_oak;
    expect(fallenOak.unlockCondition).toContainEqual({ type: "loopFlag", flag: "trail_found", equals: true });
    expect(content.actions.act_read_creek_trail.regionId).toBe("creek_ford");
  });

  it("makes the bandit dropping the amulet an explicit story beat", () => {
    const event = content.storyEvents.find((e) => e.id === "evt_fallen_oak");
    expect(event?.trigger).toEqual({ type: "location", regionId: "fallen_oak" });
    expect(event?.effects).toContainEqual({ type: "showDialogue", dialogueId: "dlg_bandit_drops_amulet" });

    const dialogue = content.dialogues.dlg_bandit_drops_amulet;
    expect(dialogue.lines.map((line) => line.text).join(" ")).toMatch(/chain/i);
    expect(dialogue.lines.map((line) => line.text).join(" ")).toMatch(/moss/i);
  });

  it("suppresses the orchard-specific timeout after the player leaves Orchard Row", () => {
    const legacy = content.storyEvents.find((e) => e.id === "evt_orchard_stranded");
    expect(legacy?.conditions).toContainEqual({ type: "loopFlag", flag: "left_orchard", equals: false });

    const replacement = content.storyEvents.find((e) => e.id === "evt_chase_stranded");
    expect(replacement?.conditions).toContainEqual({ type: "loopFlag", flag: "left_orchard", equals: true });
  });
  // Four short scenes on the walk, one per walk, in order. The chain is a
  // descending-priority ladder: each event is evaluated before the one whose
  // flag it depends on, so a single walk cannot cascade through the whole set.
  it("gives the walk with the friend one small scene at a time", () => {
    const g = newTestGame();
    g.state.meta.protagonistGender = "boy";
    skipDialogue(g);
    expect(g.state.loop.currentRegionId).toBe("orchard_row");

    const expected = ["dlg_walk_crows", "dlg_walk_boots", "dlg_walk_turnips", "dlg_walk_pace"];
    const seen: string[] = [];
    for (let walk = 0; walk < expected.length; walk += 1) {
      expect(g.performAction("act_walk_with_wren")).toBe(true);
      g.advanceLoop(320);
      expect(g.activeDialogue?.def.id, `walk ${walk + 1}`).toBeDefined();
      seen.push(g.activeDialogue!.def.id);
      skipDialogue(g);
      expect(g.activeDialogue).toBeNull();
    }

    expect(seen).toEqual(expected);

    // The friend runs out of small talk rather than repeating themselves.
    expect(g.performAction("act_walk_with_wren")).toBe(true);
    g.advanceLoop(320);
    expect(g.activeDialogue).toBeNull();
  });
});
