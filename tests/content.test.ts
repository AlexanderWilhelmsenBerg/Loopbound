import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { ALL_SCHOOLS } from "../src/model/types";

/** Referential-integrity pass over the merged content index — the in-engine
 * counterpart of content-schema/validate.mjs (which checks raw pack files). */
describe("content pack integrity", () => {
  const content = loadContent();

  it("loads the manifest packs plus the prologue extension", () => {
    expect(content.packs).toEqual(["core", "act1_kidnapping", "prologue_expansion"]);
  });

  it("defines all seven schools", () => {
    for (const s of ALL_SCHOOLS) expect(content.schools[s], s).toBeDefined();
  });

  it("actions reference existing regions and resources", () => {
    for (const action of Object.values(content.actions)) {
      expect(content.regions[action.regionId], `${action.id} region`).toBeDefined();
      for (const m of action.methods) {
        for (const c of m.costs ?? []) {
          expect(content.resources[c.resourceId], `${action.id} cost`).toBeDefined();
        }
        for (const grant of m.grants ?? []) {
          if (grant.type === "resource") {
            expect(content.resources[grant.resourceId], `${action.id} grant`).toBeDefined();
          }
          if (grant.type === "aptitudeXp") {
            expect(content.schools[grant.school], `${action.id} school`).toBeDefined();
          }
        }
      }
    }
  });

  it("deposit-backed actions line up with their deposits", () => {
    for (const dep of Object.values(content.deposits)) {
      expect(content.regions[dep.regionId], `${dep.id} region`).toBeDefined();
      expect(content.resources[dep.resourceId], `${dep.id} resource`).toBeDefined();
      expect(dep.discoveredFlag, `${dep.id} discoveredFlag`).toBeTruthy();
    }

    for (const action of Object.values(content.actions)) {
      // Search is also used for investigation now: searching a tent for a clue
      // need not pretend there is a harvestable resource deposit underneath it.
      if (!action.depositId) continue;

      expect(action.actionKind, `${action.id} deposit actionKind`).toBeDefined();
      const dep = content.deposits[action.depositId];
      expect(dep, `${action.id} -> ${action.depositId}`).toBeDefined();
      expect(dep.regionId, `${action.id} region`).toBe(action.regionId);

      if (action.actionKind === "gather") {
        const pays = action.methods.some((m) =>
          (m.grants ?? []).some((gr) => gr.type === "resource" && gr.resourceId === dep.resourceId)
        );
        expect(pays, `${action.id} grants ${dep.resourceId}`).toBe(true);
      }
    }
  });

  it("every resource deposit can be discovered and then worked", () => {
    for (const dep of Object.values(content.deposits)) {
      const forDep = Object.values(content.actions).filter((a) => a.depositId === dep.id);
      expect(
        forDep.some((a) => a.actionKind === "search"),
        `${dep.id} has no search action`
      ).toBe(true);
      expect(
        forDep.some((a) => a.actionKind === "gather"),
        `${dep.id} has no gather action`
      ).toBe(true);
    }
  });

  it("travel edges point at existing regions", () => {
    for (const region of Object.values(content.regions)) {
      for (const edge of region.travelEdges) {
        expect(content.regions[edge.toRegionId], `${region.id} -> ${edge.toRegionId}`).toBeDefined();
      }
      for (const genId of region.generatorsAvailable) {
        expect(content.generators[genId], `${region.id} generator ${genId}`).toBeDefined();
      }
    }
  });

  it("story-event effects reference existing content", () => {
    for (const evt of content.storyEvents) {
      for (const eff of evt.effects) {
        if (eff.type === "showDialogue") {
          expect(content.dialogues[eff.dialogueId], `${evt.id} dialogue`).toBeDefined();
        }
        if (eff.type === "grantJournal") {
          expect(content.journalTopics[eff.topicId], `${evt.id} topic`).toBeDefined();
        }
        if (eff.type === "grantLore") {
          expect(content.loreFragments[eff.loreId], `${evt.id} lore`).toBeDefined();
        }
        if (eff.type === "unlockAction") {
          expect(content.actions[eff.actionId], `${evt.id} action`).toBeDefined();
        }
        if (eff.type === "unlockRegion") {
          expect(content.regions[eff.regionId], `${evt.id} region`).toBeDefined();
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
              expect(content.actions[eff.actionId], `${dlg.id} unlock`).toBeDefined();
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
          expect(content.actions[a], `${school.id} tier ${tier.tier} action ${a}`).toBeDefined();
        }
        for (const gen of tier.unlocksGenerators ?? []) {
          expect(content.generators[gen], `${school.id} tier ${tier.tier} gen ${gen}`).toBeDefined();
        }
      }
    }
  });

  it("keeps legacy Memory definitions referentially valid for old saves", () => {
    for (const up of Object.values(content.muscleMemoryUpgrades)) {
      for (const req of up.requires ?? []) {
        expect(content.muscleMemoryUpgrades[req.upgradeId], `${up.id} requires`).toBeDefined();
      }
    }
  });

  it("does not gate current gameplay behind the removed spendable Memory tree", () => {
    for (const action of Object.values(content.actions)) {
      for (const method of action.methods) {
        expect(
          (method.requirements ?? []).some((condition) => condition.type === "muscleMemoryUpgrade"),
          `${action.id}/${method.id} still requires a Memory purchase`
        ).toBe(false);
      }
    }

    for (const generator of Object.values(content.generators)) {
      expect(
        (generator.unlock ?? []).some((condition) => condition.type === "muscleMemoryUpgrade"),
        `${generator.id} still requires a Memory purchase`
      ).toBe(false);
    }
  });
});
