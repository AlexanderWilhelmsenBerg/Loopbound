import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";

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
});
