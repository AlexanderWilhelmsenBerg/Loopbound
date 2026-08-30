import { describe, expect, it } from "vitest";
import {
  combatAptitudeLevel,
  effectiveMethodTimeSec,
} from "../src/engine/modifiers";
import { skipDialogue, veteranTestGame } from "./helpers";

describe("combat wall and knowledge-gated magic progression", () => {
  it("makes the Hollow sentry kill the first four attempts while combat aptitude speeds each retry", () => {
    const g = veteranTestGame();
    const method = g.content.actions.act_fight_bandit_sentry.methods.find((m) => m.id === "method_sword")!;

    expect(method.primaryStat).toBe("combatAptitude:swordplay");
    expect(method.requirements?.some((c) => c.type === "muscleMemoryUpgrade")).toBe(false);

    let previousTime = effectiveMethodTimeSec(g.state, g.content, method);
    expect(previousTime).toBeGreaterThan(1000);

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      g.state.loop.worldState.has_sword = true;
      expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
      g.advanceLoop(previousTime + 10);

      expect(g.activeDialogue?.def.id).toBe(`dlg_sentry_defeat_${attempt}`);
      skipDialogue(g);
      expect(g.state.loop.ended?.cause).toBe("death");
      expect(g.state.flags[`sentry_attempt_${attempt}`]).toBe(true);
      expect(g.state.persistent.muscleMemory.lifetimeReps.rep_swordplay).toBe(attempt);

      g.beginNextLoop();
      skipDialogue(g);
      expect(combatAptitudeLevel(g.state)).toBe(attempt);

      const nextTime = effectiveMethodTimeSec(g.state, g.content, method);
      expect(nextTime).toBeLessThan(previousTime);
      previousTime = nextTime;
    }

    // Fifth attempt: the player finally knows enough of the pattern to win.
    g.state.loop.worldState.has_sword = true;
    expect(g.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    g.advanceLoop(previousTime + 10);
    skipDialogue(g);

    expect(g.state.loop.ended).toBeNull();
    expect(g.state.loop.worldState.sentry_down).toBe(true);
    expect(g.state.loop.worldState.path_open).toBe(true);
    expect(combatAptitudeLevel(g.state)).toBe(5);
  });

  it("does not unlock Evocation merely because the player wore the amulet", () => {
    const g = veteranTestGame();
    expect(g.state.flags.wore_amulet_once).toBe(true);
    expect(g.schoolUnlocked("evocation")).toBe(false);
    expect(g.startStudy("evocation")).toBe(false);

    const examined = g.content.storyEvents.find((event) => event.id === "evt_examined_amulet");
    expect(examined?.effects).not.toContainEqual({
      type: "setFlag",
      flag: "school_manaControl_known",
      value: true,
    });
  });

  it("requires a real book/tutor source before a school can be practiced", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";

    expect(g.performAction("act_rare_magic_shelf", "m_learn_evocation_tier_1")).toBe(true);
    g.advanceLoop(1900);

    expect(g.state.flags.school_evocation_known).toBe(true);
    expect(g.schoolUnlocked("evocation")).toBe(true);
    expect(g.startStudy("evocation")).toBe(true);
  });

  it("lets practice fill a magic boundary but refuses to cross without the next spell or lesson", () => {
    const g = veteranTestGame();
    g.state.flags.school_evocation_known = true; // Spark formula / tier-1 knowledge

    // A ridiculous amount of raw XP still cannot invent Sustained Flame.
    g.grantAptitudeXp("evocation", 100_000, "instruction");
    expect(g.state.persistent.aptitude.evocation.level).toBe(1);
    expect(g.state.flags.magic_evocation_tier_2_known).not.toBe(true);

    // The cap is real during study too: the engine stops the study session at it.
    expect(g.startStudy("evocation")).toBe(true);
    g.advanceLoop(200);
    expect(g.state.persistent.aptitude.evocation.level).toBe(1);
    expect(g.state.loop.activeTask).toBeNull();

    // Reading the actual next form makes the boundary crossable.
    g.state.loop.currentRegionId = "village_bellhollow";
    expect(g.performAction("act_rare_magic_shelf", "m_learn_evocation_tier_2")).toBe(true);
    g.advanceLoop(2500);
    expect(g.state.flags.magic_evocation_tier_2_known).toBe(true);

    g.grantAptitudeXp("evocation", 1_000, "instruction");
    expect(g.state.persistent.aptitude.evocation.level).toBe(2);
    // Tier 3 is a different piece of knowledge, so grinding stops again there.
    g.grantAptitudeXp("evocation", 100_000, "instruction");
    expect(g.state.persistent.aptitude.evocation.level).toBe(2);
  });

  it("hard-caps aptitude at the highest authored tier even after every lesson is known", () => {
    const g = veteranTestGame();
    g.state.flags.school_evocation_known = true;
    for (let tier = 2; tier <= 5; tier += 1) {
      g.state.flags[`magic_evocation_tier_${tier}_known`] = true;
    }

    g.grantAptitudeXp("evocation", 10_000_000, "instruction");
    expect(g.state.persistent.aptitude.evocation.level).toBe(5);
  });

  it("gives every magical tier an authored knowledge requirement", () => {
    const g = veteranTestGame();
    for (const school of Object.values(g.content.schools)) {
      expect(school.unlockCondition?.some((c) => c.type === "flag" && String(c.flag).startsWith("school_"))).toBe(true);
      for (const tier of school.tiers) {
        expect(tier.knowledgeFlag, `${school.id} tier ${tier.tier}`).toBeTruthy();
        expect(tier.knowledgeHint, `${school.id} tier ${tier.tier}`).toBeTruthy();
      }
    }
  });
});
