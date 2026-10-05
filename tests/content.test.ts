import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { ALL_SCHOOLS } from "../src/model/types";

/** Referential-integrity pass over the merged content index — the in-engine
 * counterpart of content-schema/validate.mjs (which checks raw pack files). */
describe("content pack integrity", () => {
  const content = loadContent();

  it("loads the manifest packs plus the prologue extension", () => {
    expect(content.packs).toEqual([
      "core",
      "act1_kidnapping",
      "prologue_expansion",
    ]);
  });

  it("defines all seven schools", () => {
    for (const s of ALL_SCHOOLS) expect(content.schools[s], s).toBeDefined();
  });

  it("actions reference existing regions and resources", () => {
    for (const action of Object.values(content.actions)) {
      expect(
        content.regions[action.regionId],
        `${action.id} region`,
      ).toBeDefined();
      for (const m of action.methods) {
        for (const c of m.costs ?? []) {
          expect(
            content.resources[c.resourceId],
            `${action.id} cost`,
          ).toBeDefined();
        }
        for (const grant of m.grants ?? []) {
          if (grant.type === "resource") {
            expect(
              content.resources[grant.resourceId],
              `${action.id} grant`,
            ).toBeDefined();
          }
          if (grant.type === "aptitudeXp") {
            expect(
              content.schools[grant.school],
              `${action.id} school`,
            ).toBeDefined();
          }
        }
      }
    }
  });

  it("deposit-backed actions line up with their deposits", () => {
    for (const dep of Object.values(content.deposits)) {
      expect(content.regions[dep.regionId], `${dep.id} region`).toBeDefined();
      expect(
        content.resources[dep.resourceId],
        `${dep.id} resource`,
      ).toBeDefined();
      expect(dep.discoveredFlag, `${dep.id} discoveredFlag`).toBeTruthy();
    }

    for (const action of Object.values(content.actions)) {
      // Search is also used for investigation now: searching a tent for a clue
      // need not pretend there is a harvestable resource deposit underneath it.
      if (!action.depositId) continue;

      expect(
        action.actionKind,
        `${action.id} deposit actionKind`,
      ).toBeDefined();
      const dep = content.deposits[action.depositId];
      expect(dep, `${action.id} -> ${action.depositId}`).toBeDefined();
      expect(dep.regionId, `${action.id} region`).toBe(action.regionId);

      if (action.actionKind === "gather") {
        const pays = action.methods.some((m) =>
          (m.grants ?? []).some(
            (gr) => gr.type === "resource" && gr.resourceId === dep.resourceId,
          ),
        );
        expect(pays, `${action.id} grants ${dep.resourceId}`).toBe(true);
      }
    }
  });

  it("every resource deposit can be discovered and then worked", () => {
    for (const dep of Object.values(content.deposits)) {
      const forDep = Object.values(content.actions).filter(
        (a) => a.depositId === dep.id,
      );
      expect(
        forDep.some((a) => a.actionKind === "search"),
        `${dep.id} has no search action`,
      ).toBe(true);
      expect(
        forDep.some((a) => a.actionKind === "gather"),
        `${dep.id} has no gather action`,
      ).toBe(true);
    }
  });

  it("travel edges point at existing regions", () => {
    for (const region of Object.values(content.regions)) {
      for (const edge of region.travelEdges) {
        expect(
          content.regions[edge.toRegionId],
          `${region.id} -> ${edge.toRegionId}`,
        ).toBeDefined();
      }
      for (const genId of region.generatorsAvailable) {
        expect(
          content.generators[genId],
          `${region.id} generator ${genId}`,
        ).toBeDefined();
      }
    }
  });

  it("story-event effects reference existing content", () => {
    for (const evt of content.storyEvents) {
      for (const eff of evt.effects) {
        if (eff.type === "showDialogue") {
          expect(
            content.dialogues[eff.dialogueId],
            `${evt.id} dialogue`,
          ).toBeDefined();
        }
        if (eff.type === "grantJournal") {
          expect(
            content.journalTopics[eff.topicId],
            `${evt.id} topic`,
          ).toBeDefined();
        }
        if (eff.type === "grantLore") {
          expect(
            content.loreFragments[eff.loreId],
            `${evt.id} lore`,
          ).toBeDefined();
        }
        if (eff.type === "unlockAction") {
          expect(
            content.actions[eff.actionId],
            `${evt.id} action`,
          ).toBeDefined();
        }
        if (eff.type === "unlockRegion") {
          expect(
            content.regions[eff.regionId],
            `${evt.id} region`,
          ).toBeDefined();
        }
      }
    }
  });

  it("dialogue choice effects reference existing content", () => {
    for (const dlg of Object.values(content.dialogues)) {
      for (const line of dlg.lines) {
        for (const choice of line.choices ?? []) {
          for (const eff of choice.effects ?? []) {
            if (eff.type === "unlockAction") {
              expect(
                content.actions[eff.actionId],
                `${dlg.id} unlock`,
              ).toBeDefined();
            }
          }
        }
      }
    }
  });

  it("school tier unlocks reference existing actions/generators", () => {
    for (const school of Object.values(content.schools)) {
      for (const tier of school.tiers) {
        for (const a of tier.unlocksActions ?? []) {
          expect(
            content.actions[a],
            `${school.id} tier ${tier.tier} action ${a}`,
          ).toBeDefined();
        }
        for (const gen of tier.unlocksGenerators ?? []) {
          expect(
            content.generators[gen],
            `${school.id} tier ${tier.tier} gen ${gen}`,
          ).toBeDefined();
        }
      }
    }
  });

  // Exploration is what teaches the player what a place contains, so an
  // exploration block that reveals nothing is worse than no block at all: it
  // charges hours of lived time for a rising number.
  it("gives every explorable region enough to find, with payloads that do something", () => {
    const explorable = Object.values(content.regions).filter(
      (r) => r.exploration,
    );
    expect(explorable.length).toBeGreaterThan(0);

    for (const region of explorable) {
      const milestones = region.exploration!.milestones;
      expect(
        milestones.length,
        `${region.id} milestones`,
      ).toBeGreaterThanOrEqual(4);

      let previous = 0;
      for (const milestone of milestones) {
        expect(
          milestone.percent,
          `${region.id}/${milestone.id}`,
        ).toBeGreaterThan(previous);
        expect(
          milestone.percent,
          `${region.id}/${milestone.id}`,
        ).toBeLessThanOrEqual(100);
        previous = milestone.percent;

        expect(
          milestone.title,
          `${region.id}/${milestone.id} title`,
        ).toBeTruthy();
        expect(
          milestone.hint,
          `${region.id}/${milestone.id} hint`,
        ).toBeTruthy();
        expect(
          milestone.effects.length,
          `${region.id}/${milestone.id} effects`,
        ).toBeGreaterThan(0);
      }
    }
  });

  // A deliberate tripwire, like the Act 1 counts. The prologue chase regions
  // are single-loop corridors, the ritual chamber is a set-piece, and the
  // bandit camp's authored tent searches already do the POI job better.
  it("keeps exploration on exactly the four regions it was designed for", () => {
    const explorable = Object.values(content.regions)
      .filter((r) => r.exploration)
      .map((r) => r.id)
      .sort();

    expect(explorable).toEqual([
      "amulet_hollow",
      "forest_path",
      "village_bellhollow",
      "wizard_tower_outer",
    ]);
  });

  it("gives every explorable region exactly one Explore action to walk it with", () => {
    for (const region of Object.values(content.regions)) {
      const explore = Object.values(content.actions).filter(
        (a) => a.regionId === region.id && a.actionKind === "explore",
      );
      expect(explore.length, `${region.id} explore actions`).toBe(
        region.exploration ? 1 : 0,
      );
      if (!region.exploration) continue;
      expect(explore[0].methods[0].baseTimeCostSec).toBe(
        region.exploration.sweepBaseTimeSec,
      );
      expect(explore[0].taskRepGain, `${region.id} task reps`).toBe(0);
    }
  });

  // Namespacing is load-bearing: `journalTopicCountAtLeast` with prefix
  // "evidence_" is the ending gate, and a POI topic that happened to match it
  // would hand the player the endgame for walking around a wood.
  it("namespaces point-of-interest topics under poi_ and nothing else", () => {
    const milestoneTopics = Object.values(content.regions)
      .flatMap((r) => r.exploration?.milestones ?? [])
      .flatMap((m) => m.effects)
      .filter((e) => e.type === "grantJournal")
      .map((e) => (e as { topicId: string }).topicId);

    expect(milestoneTopics.length).toBeGreaterThan(0);
    for (const topicId of milestoneTopics) {
      expect(content.journalTopics[topicId], `${topicId} exists`).toBeDefined();
      // topic_bandit_movements is deliberately shared with the camp intel it
      // duplicates; everything a POI *introduces* carries the prefix.
      expect(
        topicId.startsWith("poi_") || topicId.startsWith("topic_"),
        `${topicId} namespace`,
      ).toBe(true);
    }
    // The hazard is the overlap, not the spelling: whatever prefix an authored
    // gate *counts* must be one no milestone can grant. Read those gates out of
    // the content rather than restating "evidence_" here and trusting it.
    const countedPrefixes = new Set<string>();
    const collectPrefixes = (node: unknown): void => {
      if (Array.isArray(node)) {
        node.forEach(collectPrefixes);
        return;
      }
      if (!node || typeof node !== "object") return;
      const record = node as Record<string, unknown>;
      if (
        record.type === "journalTopicCountAtLeast" &&
        typeof record.prefix === "string"
      ) {
        countedPrefixes.add(record.prefix);
      }
      Object.values(record).forEach(collectPrefixes);
    };
    // Every collection that can carry a Condition[] — generators gate on
    // `unlock` and schools on `unlockCondition`, so omitting them left a gate
    // that could silently count POI topics.
    collectPrefixes([
      content.regions,
      content.actions,
      content.storyEvents,
      content.dialogues,
      content.generators,
      content.schools,
    ]);

    // Slice 11 replaces the old broad topic-count gate with explicit evidence
    // requirements. If a count gate is authored again later, it still must not
    // be satisfiable by a POI milestone topic.
    for (const prefix of countedPrefixes) {
      for (const topicId of milestoneTopics) {
        expect(
          topicId.startsWith(prefix),
          `${topicId} would count toward the "${prefix}" gate`,
        ).toBe(false);
      }
    }
  });

  it("resolves every id a milestone payload names", () => {
    for (const region of Object.values(content.regions)) {
      for (const milestone of region.exploration?.milestones ?? []) {
        const where = `${region.id}/${milestone.id}`;
        for (const eff of milestone.effects) {
          if (eff.type === "grantJournal")
            expect(content.journalTopics[eff.topicId], where).toBeDefined();
          if (eff.type === "grantLore")
            expect(content.loreFragments[eff.loreId], where).toBeDefined();
          if (eff.type === "showDialogue")
            expect(content.dialogues[eff.dialogueId], where).toBeDefined();
          if (eff.type === "unlockAction")
            expect(content.actions[eff.actionId], where).toBeDefined();
          if (eff.type === "unlockRegion")
            expect(content.regions[eff.regionId], where).toBeDefined();
        }
      }
    }
  });

  // The discovery handoff is inferred from whether a deposit's region has an
  // exploration track, which keeps the two from ever disagreeing — but it also
  // means adding a track to a region silently takes its deposits away from
  // search. This is the alarm for that.
  it("has exploration actually reveal every deposit it took away from search", () => {
    for (const dep of Object.values(content.deposits)) {
      const exploration = content.regions[dep.regionId]?.exploration;
      if (!exploration) continue;
      const revealed = exploration.milestones.some((m) =>
        m.effects.some(
          (e) =>
            e.type === "setFlag" &&
            e.flag === dep.discoveredFlag &&
            e.value === true,
        ),
      );
      expect(
        revealed,
        `${dep.id} is revealed by no milestone in ${dep.regionId}`,
      ).toBe(true);
    }
  });

  // A locked POI chip is a promise that the wait ends. Rendering the lock off
  // `requires` alone made it permanent — so the one milestone wired to a real
  // capability would have gone on reading "you cannot do this yet" on the very
  // day the capability shipped.
  it("lets every locked point of interest name the flag that unlocks it", () => {
    const milestones = Object.values(content.regions)
      .flatMap((r) => r.exploration?.milestones ?? [])
      .filter((m) => m.requires);

    expect(milestones.length).toBeGreaterThan(0);
    for (const m of milestones) {
      if (!m.requiresClearedBy) continue;
      // The flag has to be one the game actually knows about, or the chip is
      // locked forever by a typo rather than by design.
      const known = Object.values(content.actions).some((a) =>
        a.methods.some((method) =>
          (method.requirements ?? []).some(
            (c) => c.type === "flag" && c.flag === m.requiresClearedBy,
          ),
        ),
      );
      expect(
        known,
        `${m.id} clears on "${m.requiresClearedBy}", which nothing gates on`,
      ).toBe(true);
    }
  });

  // The chip and the method it advertises are authored in two different files.
  // If they drift, one screen names one capability two ways.
  it("keeps the western watch chip and the route it points at on the same flag", () => {
    const milestone = content.regions[
      "amulet_hollow"
    ].exploration!.milestones.find((m) => m.id === "poi_hollow_west_watch")!;
    const slip = content.actions["act_fight_bandit_sentry"].methods.find(
      (m) => m.id === "method_slip_past",
    )!;

    const gate = (slip.requirements ?? []).find((c) => c.type === "flag");
    expect(gate, "method_slip_past no longer gates on a flag").toBeDefined();
    expect(milestone.requiresClearedBy).toBe(
      gate!.type === "flag" ? gate!.flag : undefined,
    );
    // And they should describe the missing capability with the same words.
    expect(slip.lockedHint).toBe(milestone.requires);
  });

  // Two of this action's three routes never draw a blade. A heading reading
  // "Attack the Hollow sentry" above a locked "Slip past him" told the player
  // the opposite of what the action offers.
  it("does not command an attack on an action that offers a way past", () => {
    const action = content.actions["act_fight_bandit_sentry"];
    expect(action.displayName).not.toMatch(/attack/i);
    expect(action.description).toBeTruthy();
    // The sword's cost is still disclosed — it just no longer speaks for the
    // whole encounter.
    expect(action.description).toMatch(/blade/i);
  });

  // The spendable Memory tree is gone: settleLoop zeroed the points every loop
  // and nothing ever awarded them, so every upgrade and every requirement on
  // one was unreachable. Authoring JSON must not reintroduce either.
  it("keeps the removed spendable Memory tree out of the authoring JSON", () => {
    const dir = join(
      dirname(fileURLToPath(import.meta.url)),
      "..",
      "src",
      "content",
    );
    const files = readdirSync(dir, { recursive: true, encoding: "utf8" })
      .filter((name) => name.endsWith(".json"))
      .map((name) => join(dir, name));

    expect(files.length).toBeGreaterThan(5);
    for (const file of files) {
      expect(readFileSync(file, "utf8"), file).not.toContain(
        "muscleMemoryUpgrade",
      );
    }
  });
});
