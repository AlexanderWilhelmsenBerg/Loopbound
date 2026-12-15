import { describe, expect, it } from "vitest";
import { journalPeople } from "../src/content/journalPeople";
import { journalPeopleEntries } from "../src/ui/journalPeopleView";
import { newTestGame, skipDialogue, veteranTestGame } from "./helpers";

describe("Journal People", () => {
  it("starts with the protagonist’s friend and unlocks named references only from earned notes", () => {
    const g = newTestGame();
    g.selectGender("girl");
    skipDialogue(g);
    expect(journalPeopleEntries(g).map(person => person.name)).toEqual(["Kestrel"]);

    g.state.persistent.journal.topics.push("topic_bram_aftermath");
    expect(journalPeopleEntries(g).map(person => person.name)).toEqual(["Kestrel"]);
    g.state.persistent.journal.topics.push("topic_bram_wound");
    expect(journalPeopleEntries(g).map(person => person.name)).toEqual(["Kestrel", "Bram"]);
    g.state.persistent.journal.topics.push("topic_bram_courier");
    expect(journalPeopleEntries(g)).toContainEqual(expect.objectContaining({ id: "nella", name: "Nella", meeting: undefined }));
  });

  it("keeps an actual conversation and its place through reset and import", () => {
    const g = veteranTestGame();
    g.state.flags.map_known_village_bellhollow = true;
    g.state.loop.currentRegionId = "village_bellhollow";
    const orren = () => journalPeopleEntries(g).find(person => person.id === "orren_pike");
    expect(orren()).toBeUndefined();
    expect(g.performAction("act_inspect_pike_storm_bell")).toBe(true);
    expect(orren()).toBeUndefined();
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    expect(orren()).toMatchObject({
      name: "Orren Pike", meeting: { loopNumber: 2, regionId: "village_bellhollow" },
      place: { displayName: "Bellhollow" },
      notes: [{ id: "topic_pike_rope_guide" }],
    });
    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(orren()?.meeting?.loopNumber).toBe(2);
  });

  it("recovers from a missing or malformed meeting ledger without inventing a meeting", () => {
    const g = veteranTestGame();
    g.state.persistent.journal.topics.push("topic_orm_charcoal_order");
    const journal = g.state.persistent.journal as Partial<typeof g.state.persistent.journal>;
    delete journal.lastSpokeWith;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.persistent.journal.lastSpokeWith).toEqual({});
    expect(journalPeopleEntries(g)).toContainEqual(expect.objectContaining({ name: "Bess Orm", meeting: undefined }));
    g.state.persistent.journal.lastSpokeWith.maren = { regionId: "", loopNumber: -1 };
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(journalPeopleEntries(g).some(person => person.id === "maren")).toBe(false);
  });

  it("records the shown speaker when an old save opens mid-conversation", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";
    expect(g.performAction("act_inspect_pike_storm_bell")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.state.loop.pendingDialogue).not.toBeNull();
    g.state.loop.pendingDialogue!.queue.push("dlg_bram_ashcourt_courier");
    const journal = g.state.persistent.journal as Partial<typeof g.state.persistent.journal>;
    delete journal.lastSpokeWith;
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.state.persistent.journal.lastSpokeWith.orren_pike?.regionId).toBe("village_bellhollow");
    expect(journalPeopleEntries(g).map(person => person.name)).not.toContain("Bram");
  });

  it("links only real Journal topics", () => {
    const { content } = newTestGame();
    for (const person of Object.values(journalPeople)) {
      for (const topicId of person.topics) expect(content.journalTopics[topicId], topicId).toBeDefined();
    }
  });
});
