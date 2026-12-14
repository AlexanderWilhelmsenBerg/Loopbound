import { describe, expect, it } from "vitest";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import {
  hydrationState,
  manualUseSurvivalResource,
  needDrainRatePerHour,
  needLossForSeconds,
  projectSurvival,
  reconcileRoutineSupplies,
  resolvedSurvivalResource,
  satietyState,
} from "../src/engine/survival";
import { actionMasteryBreakdown } from "../src/engine/modifiers";
import { D } from "../src/engine/num";
import { getSkillCompetence } from "../src/engine/skills";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import { veteranTestGame } from "./helpers";

const REST = "act_rest_tend_self";
const REST_METHOD = "method_rest_tend";
const SPRING = "act_fill_water_at_hollow_spring";
const SPRING_METHOD = "method_fill_water_at_hollow_spring";
const FOOD = "act_buy_travel_provisions";
const FOOD_METHOD = "method_buy_travel_provisions";
const SENTRY = "act_fight_bandit_sentry";
const SWORD = "method_sword";
const EVOCATION = "method_evocation";

function readySword(g: ReturnType<typeof veteranTestGame>): void {
  g.state.loop.currentRegionId = "amulet_hollow";
  g.state.loop.worldState.has_sword = true;
}

function readyEvocation(g: ReturnType<typeof veteranTestGame>): void {
  g.state.loop.currentRegionId = "amulet_hollow";
  g.state.flags.school_evocation_known = true;
  g.state.persistent.aptitude.evocation.level = 1;
  g.state.loop.resources.mana = D(20);
}

function startNoExertionClock(g: ReturnType<typeof veteranTestGame>): void {
  g.state.loop.activeTask = {
    kind: "study",
    id: "__survival_test_clock__",
    label: "No-exertion clock fixture",
    totalLoopSec: -1,
    remainingLoopSec: -1,
    animationCategory: "study_solo",
  };
}

describe("Slice 9 state, persistence and repair", () => {
  it("starts and resets the body at full needs with fresh disclosure latches and zero shipped stock", () => {
    const g = veteranTestGame();
    expect(g.state.loop.hydration).toBe(100);
    expect(g.state.loop.satiety).toBe(100);
    expect(g.state.loop.hydrationDisclosed).toBe(false);
    expect(g.state.loop.satietyDisclosed).toBe(false);
    expect(g.state.loop.resources.water_portion.toNumber()).toBe(0);
    expect(g.state.loop.resources.food_ration.toNumber()).toBe(0);

    g.state.loop.hydration = 12.25;
    g.state.loop.satiety = 33.5;
    g.state.loop.hydrationDisclosed = true;
    g.state.loop.satietyDisclosed = true;
    g.state.loop.resources.water_portion = D(4);
    g.state.loop.resources.food_ration = D(3);
    g.endLoop("voluntary_reset");
    g.beginNextLoop();

    expect(g.state.loop.hydration).toBe(100);
    expect(g.state.loop.satiety).toBe(100);
    expect(g.state.loop.hydrationDisclosed).toBe(false);
    expect(g.state.loop.satietyDisclosed).toBe(false);
    expect(g.state.loop.resources.water_portion.toNumber()).toBe(0);
    expect(g.state.loop.resources.food_ration.toNumber()).toBe(0);
  });

  it("preserves exact same-loop need state, stock and disclosure across serialization", () => {
    const g = veteranTestGame();
    g.state.loop.hydration = 63.25;
    g.state.loop.satiety = 71.5;
    g.state.loop.hydrationDisclosed = true;
    g.state.loop.satietyDisclosed = true;
    g.state.loop.resources.water_portion = D(1.5);

    const restored = deserializeGameState(serializeGameState(g.state));
    expect(restored.loop.hydration).toBe(63.25);
    expect(restored.loop.satiety).toBe(71.5);
    expect(restored.loop.hydrationDisclosed).toBe(true);
    expect(restored.loop.satietyDisclosed).toBe(true);
    expect(restored.loop.resources.water_portion.toNumber()).toBe(1.5);
  });

  it("repairs missing needs to full, corrupt present needs toward zero, clamps bounds and repairs latches false", () => {
    const g = veteranTestGame();
    const raw = JSON.parse(serializeGameState(g.state));

    delete raw.loop.hydration;
    delete raw.loop.satiety;
    delete raw.loop.hydrationDisclosed;
    raw.loop.satietyDisclosed = "yes";
    let restored = deserializeGameState(JSON.stringify(raw));
    expect(restored.loop.hydration).toBe(100);
    expect(restored.loop.satiety).toBe(100);
    expect(restored.loop.hydrationDisclosed).toBe(false);
    expect(restored.loop.satietyDisclosed).toBe(false);

    raw.loop.hydration = -8;
    raw.loop.satiety = 140;
    restored = deserializeGameState(JSON.stringify(raw));
    expect(restored.loop.hydration).toBe(0);
    expect(restored.loop.satiety).toBe(100);

    raw.loop.hydration = null;
    raw.loop.satiety = "fed";
    restored = deserializeGameState(JSON.stringify(raw));
    expect(restored.loop.hydration).toBe(0);
    expect(restored.loop.satiety).toBe(0);
  });

  it("never repairs malformed or fractional Survival stock upward into a free whole unit", () => {
    const g = veteranTestGame();
    const raw = JSON.parse(serializeGameState(g.state));
    raw.loop.resources.water_portion = -3;
    raw.loop.resources.food_ration = "0.75";
    let restored = deserializeGameState(JSON.stringify(raw));
    expect(restored.loop.resources.water_portion.toNumber()).toBe(0);
    expect(restored.loop.resources.food_ration.toNumber()).toBe(0.75);

    raw.loop.resources.water_portion = null;
    restored = deserializeGameState(JSON.stringify(raw));
    expect(restored.loop.resources.water_portion.toNumber()).toBe(0);
  });
});

describe("Slice 9 authored metabolism and lived-time integration", () => {
  it("uses the exact canonical rates for every exertion and keeps Hydration faster", () => {
    const g = veteranTestGame();
    const expected = {
      None: [1.95, 1.5],
      Light: [3, 2],
      Moderate: [3.75, 2.3],
      Heavy: [4.8, 2.7],
      Extreme: [6.3, 3.2],
    } as const;

    for (const [exertion, [hydration, satiety]] of Object.entries(expected)) {
      const e = exertion as keyof typeof expected;
      expect(needDrainRatePerHour(g.content, "hydration", e)).toBeCloseTo(hydration, 10);
      expect(needDrainRatePerHour(g.content, "satiety", e)).toBeCloseTo(satiety, 10);
      expect(needLossForSeconds(g.content, "hydration", e, 3600)).toBeCloseTo(hydration, 10);
      expect(needLossForSeconds(g.content, "satiety", e, 3600)).toBeCloseTo(satiety, 10);
      expect(hydration).toBeGreaterThan(satiety);
    }
  });

  it("drains no needs while no activity is advancing lived time", () => {
    const g = veteranTestGame();
    g.advanceLoop(7200);
    expect(g.state.loop.inLoopClockSec).toBe(0);
    expect(g.state.loop.hydration).toBe(100);
    expect(g.state.loop.satiety).toBe(100);
  });

  it("uses TravelEdge Light exertion for the 1500-second Hollow to Bellhollow route", () => {
    const g = veteranTestGame();
    expect(g.travelTo("village_bellhollow")).toBe(true);
    expect(g.state.loop.activeTask?.totalLoopSec).toBe(1500);
    g.advanceLoop(1500);
    expect(g.state.loop.hydration).toBeCloseTo(98.75, 10);
    expect(g.state.loop.satiety).toBeCloseTo(99.1666666667, 9);
  });

  it("produces equivalent Survival state across equivalent live chunk partitions", () => {
    const one = veteranTestGame();
    const many = veteranTestGame();
    expect(one.travelTo("village_bellhollow")).toBe(true);
    expect(many.travelTo("village_bellhollow")).toBe(true);

    one.advanceLoop(1200);
    for (let i = 0; i < 120; i += 1) many.advanceLoop(10);

    expect(one.state.loop.hydration).toBeCloseTo(many.state.loop.hydration, 10);
    expect(one.state.loop.satiety).toBeCloseTo(many.state.loop.satiety, 10);
    expect(one.state.loop.inLoopClockSec).toBeCloseTo(many.state.loop.inLoopClockSec, 10);
  });

  it("keeps Survival, Health, inventory, Skill and Mastery identical across dangerous boundary partitions", () => {
    const makeRun = () => {
      const g = veteranTestGame();
      readySword(g);
      g.state.loop.hydration = 40.1;
      g.state.loop.satiety = 35.1;
      g.state.loop.resources.water_portion = D(1);
      g.state.loop.resources.food_ration = D(1);
      const action = g.content.actions[SENTRY];
      const method = action.methods.find((candidate) => candidate.id === SWORD)!;
      expect(g.performAction(SENTRY, SWORD)).toBe(true);
      return { g, action, method };
    };

    const single = makeRun();
    const byThirty = makeRun();
    const byTen = makeRun();

    single.g.advanceLoop(120);
    for (let i = 0; i < 4; i += 1) byThirty.g.advanceLoop(30);
    for (let i = 0; i < 12; i += 1) byTen.g.advanceLoop(10);

    const snapshot = ({ g, action, method }: ReturnType<typeof makeRun>) => {
      const mastery = actionMasteryBreakdown(g.state, g.content, action, method);
      return {
        hydration: g.state.loop.hydration,
        satiety: g.state.loop.satiety,
        health: g.state.loop.health,
        loopClock: g.state.loop.inLoopClockSec,
        remaining: g.state.loop.activeTask?.remainingLoopSec ?? 0,
        water: g.state.loop.resources.water_portion.toNumber(),
        food: g.state.loop.resources.food_ration.toNumber(),
        swordsmanship: getSkillCompetence(g.state, "swordsmanship"),
        exactMastery: mastery.taskReps,
        broadMastery: mastery.groupReps,
      };
    };

    const expected = snapshot(single);
    expect(expected.water).toBe(0);
    expect(expected.food).toBe(0);
    for (const actual of [snapshot(byThirty), snapshot(byTen)]) {
      expect(actual.hydration).toBeCloseTo(expected.hydration, 10);
      expect(actual.satiety).toBeCloseTo(expected.satiety, 10);
      expect(actual.health).toBeCloseTo(expected.health, 10);
      expect(actual.loopClock).toBeCloseTo(expected.loopClock, 10);
      expect(actual.remaining).toBeCloseTo(expected.remaining, 10);
      expect(actual.water).toBe(expected.water);
      expect(actual.food).toBe(expected.food);
      expect(actual.swordsmanship).toBeCloseTo(expected.swordsmanship, 10);
      expect(actual.exactMastery).toBeCloseTo(expected.exactMastery, 10);
      expect(actual.broadMastery).toBeCloseTo(expected.broadMastery, 10);
    }
  });

  it("charges Rest as None exertion, keeps +20 completion recovery and retains cancelled drain", () => {
    const completed = veteranTestGame();
    completed.state.loop.health = 50;
    expect(completed.performAction(REST, REST_METHOD)).toBe(true);
    completed.advanceLoop(1800);
    expect(completed.state.loop.hydration).toBeCloseTo(99.025, 10);
    expect(completed.state.loop.satiety).toBeCloseTo(99.25, 10);
    expect(completed.state.loop.health).toBe(70);

    const cancelled = veteranTestGame();
    cancelled.state.loop.health = 50;
    expect(cancelled.performAction(REST, REST_METHOD)).toBe(true);
    cancelled.advanceLoop(600);
    cancelled.cancelTask();
    expect(cancelled.state.loop.health).toBe(50);
    expect(cancelled.state.loop.hydration).toBeCloseTo(99.675, 10);
    expect(cancelled.state.loop.satiety).toBeCloseTo(99.75, 10);
  });

  it("blocks Rest at zero needs, but lets a Rest started above zero cross to zero and finish if Health survives", () => {
    const waterBlocked = veteranTestGame();
    waterBlocked.state.loop.health = 50;
    waterBlocked.state.loop.hydration = 0;
    waterBlocked.state.loop.hydrationDisclosed = true;
    expect(waterBlocked.visibleActions().map((action) => action.id)).toContain(REST);
    const method = waterBlocked.content.actions[REST].methods[0];
    expect(waterBlocked.methodAvailable(method)).toBe(false);
    expect(waterBlocked.methodBlockedReason(method)).toBe("Need water");
    expect(waterBlocked.performAction(REST, REST_METHOD)).toBe(false);

    const crossing = veteranTestGame();
    crossing.state.loop.health = 50;
    crossing.state.loop.hydration = 0.5;
    crossing.state.loop.satiety = 50;
    expect(crossing.performAction(REST, REST_METHOD)).toBe(true);
    crossing.advanceLoop(1800);
    expect(crossing.state.loop.ended).toBeNull();
    expect(crossing.state.loop.hydration).toBe(0);
    expect(crossing.state.loop.health).toBeGreaterThan(50);
    expect(crossing.performAction(REST, REST_METHOD)).toBe(false);
  });

  it("adds Extreme and Heavy need drain to dangerous execution without changing 95/hour Method danger", () => {
    const sword = veteranTestGame();
    readySword(sword);
    expect(sword.performAction(SENTRY, SWORD)).toBe(true);
    sword.advanceLoop(30);
    expect(100 - sword.state.loop.hydration).toBeCloseTo(0.0525, 10);
    expect(100 - sword.state.loop.satiety).toBeCloseTo(0.0266666667, 9);
    expect(100 - sword.state.loop.health).toBeCloseTo((95 * 30) / 3600, 9);

    const magic = veteranTestGame();
    readyEvocation(magic);
    expect(magic.performAction(SENTRY, EVOCATION)).toBe(true);
    magic.advanceLoop(30);
    expect(100 - magic.state.loop.hydration).toBeCloseTo(0.04, 10);
    expect(100 - magic.state.loop.satiety).toBeCloseTo(0.0225, 10);
    expect(100 - magic.state.loop.health).toBeCloseTo((95 * 30) / 3600, 9);
  });
});

describe("Slice 9 depletion and canonical Health death", () => {
  it("does not damage Health merely by setting a need to zero", () => {
    const g = veteranTestGame();
    g.state.loop.hydration = 0;
    g.state.loop.satiety = 0;
    expect(g.state.loop.health).toBe(100);
  });

  it("applies 12/hour, 4/hour and additive 16/hour only during lived time", () => {
    const water = veteranTestGame();
    water.state.loop.hydration = 0;
    startNoExertionClock(water);
    water.advanceLoop(3600);
    expect(water.state.loop.health).toBeCloseTo(88, 8);
    expect(water.state.loop.hydration).toBe(0);

    const food = veteranTestGame();
    food.state.loop.satiety = 0;
    startNoExertionClock(food);
    food.advanceLoop(3600);
    expect(food.state.loop.health).toBeCloseTo(96, 8);
    expect(food.state.loop.satiety).toBe(0);

    const both = veteranTestGame();
    both.state.loop.hydration = 0;
    both.state.loop.satiety = 0;
    startNoExertionClock(both);
    both.advanceLoop(3600);
    expect(both.state.loop.health).toBeCloseTo(84, 8);
  });

  it("applies deprivation Health pressure only after the exact zero crossing", () => {
    const g = veteranTestGame();
    g.state.loop.hydration = 0.5;
    g.state.loop.satiety = 100;
    expect(g.travelTo("village_bellhollow")).toBe(true);
    g.advanceLoop(1500);
    // Light Hydration reaches zero after 600s, leaving 900s at 12 Health/hour.
    expect(g.state.loop.hydration).toBe(0);
    expect(g.state.loop.health).toBeCloseTo(97, 8);
  });

  it("composes both zero-state rates with Method danger through the one Health path", () => {
    const g = veteranTestGame();
    readySword(g);
    g.state.loop.hydration = 0;
    g.state.loop.satiety = 0;
    expect(g.performAction(SENTRY, SWORD)).toBe(true);
    g.advanceLoop(30);
    expect(100 - g.state.loop.health).toBeCloseTo((111 * 30) / 3600, 9);
  });

  it("settles ordinary Health death rather than inventing a deprivation death cause", () => {
    const g = veteranTestGame();
    g.state.loop.health = 1;
    g.state.loop.hydration = 0;
    g.state.loop.satiety = 100;
    startNoExertionClock(g);
    g.advanceLoop(1000);
    expect(g.state.loop.health).toBe(0);
    expect(g.state.loop.ended?.cause).toBe("death");
    expect(g.summary?.cause).toBe("death");
  });
});

describe("Slice 9 water, food and routine consumption", () => {
  it("authors the minimum water and food loops exactly", () => {
    const g = veteranTestGame();
    const water = g.content.resources.water_portion;
    const food = g.content.resources.food_ration;
    expect(water.survival).toEqual({
      need: "hydration",
      restoreAmount: 40,
      usePolicy: "routine",
      routinePriority: 100,
    });
    expect(food.survival).toEqual({
      need: "satiety",
      restoreAmount: 35,
      usePolicy: "routine",
      routinePriority: 100,
    });

    const spring = g.content.actions[SPRING];
    expect(spring.regionId).toBe("amulet_hollow");
    expect(spring.repeatable).toBe(true);
    expect(spring.exertion).toBe("Light");
    expect(spring.methods[0].baseTimeCostSec).toBe(300);
    expect(spring.methods[0].grants).toEqual([
      { type: "resource", resourceId: "water_portion", amount: 2 },
    ]);

    const provisions = g.content.actions[FOOD];
    expect(provisions.regionId).toBe("village_bellhollow");
    expect(provisions.exertion).toBe("None");
    expect(provisions.methods[0].baseTimeCostSec).toBe(300);
    expect(provisions.methods[0].costs).toEqual([{ resourceId: "gold", amount: 4 }]);
    expect(provisions.methods[0].grants).toEqual([
      { type: "resource", resourceId: "food_ration", amount: 2 },
    ]);
  });

  it("knowledge-gates the renewable spring and grants water only on completion", () => {
    const g = veteranTestGame();
    expect(g.visibleActions().map((action) => action.id)).not.toContain(SPRING);
    g.state.persistent.journal.topics.push("poi_hollow_spring");
    expect(g.visibleActions().map((action) => action.id)).toContain(SPRING);

    expect(g.performAction(SPRING, SPRING_METHOD)).toBe(true);
    g.advanceLoop(299);
    expect(g.state.loop.resources.water_portion.toNumber()).toBe(0);
    g.cancelTask();
    expect(g.state.loop.resources.water_portion.toNumber()).toBe(0);

    expect(g.performAction(SPRING, SPRING_METHOD)).toBe(true);
    g.advanceLoop(300);
    expect(g.state.loop.resources.water_portion.toNumber()).toBe(2);
    expect(g.performAction(SPRING, SPRING_METHOD)).toBe(true);
  });

  it("uses existing Bellhollow affordability and no-refund cancellation semantics", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";
    g.state.loop.resources.gold = D(3);
    expect(g.performAction(FOOD, FOOD_METHOD)).toBe(false);

    g.state.loop.resources.gold = D(4);
    expect(g.performAction(FOOD, FOOD_METHOD)).toBe(true);
    expect(g.state.loop.resources.gold.toNumber()).toBe(0);
    g.advanceLoop(100);
    g.cancelTask();
    expect(g.state.loop.resources.gold.toNumber()).toBe(0);
    expect(g.state.loop.resources.food_ration.toNumber()).toBe(0);
  });

  it("auto-consumes inclusively at exact thresholds and reconciles newly acquired stock immediately", () => {
    const g = veteranTestGame();
    g.state.loop.hydration = 40;
    g.state.loop.satiety = 35;
    g.state.loop.resources.water_portion = D(1);
    g.state.loop.resources.food_ration = D(1);
    const events = reconcileRoutineSupplies(g.state, g.content);
    expect(events).toHaveLength(2);
    expect(g.state.loop.hydration).toBe(80);
    expect(g.state.loop.satiety).toBe(70);
    expect(g.state.loop.resources.water_portion.toNumber()).toBe(0);
    expect(g.state.loop.resources.food_ration.toNumber()).toBe(0);

    const acquire = veteranTestGame();
    acquire.state.loop.hydration = 39;
    acquire.state.persistent.journal.topics.push("poi_hollow_spring");
    expect(acquire.performAction(SPRING, SPRING_METHOD)).toBe(true);
    acquire.advanceLoop(300);
    expect(acquire.state.loop.hydration).toBeGreaterThan(39);
    expect(acquire.state.loop.resources.water_portion.toNumber()).toBe(1);
  });

  it("uses deterministic routine priority, resource-id tie-breaking and repeated use when a tiny restore stays low", () => {
    const g = veteranTestGame();
    g.content.resources.a_water = {
      id: "a_water", displayName: "A water", icon: "a",
      survival: { need: "hydration", restoreAmount: 10, usePolicy: "routine", routinePriority: 10 },
    };
    g.content.resources.b_water = {
      id: "b_water", displayName: "B water", icon: "b",
      survival: { need: "hydration", restoreAmount: 10, usePolicy: "routine", routinePriority: 20 },
    };
    g.state.loop.resources.a_water = D(1);
    g.state.loop.resources.b_water = D(1);
    g.state.loop.hydration = 40;
    let events = reconcileRoutineSupplies(g.state, g.content, "hydration");
    expect(events[0]?.resourceId).toBe("a_water");
    expect(g.state.loop.resources.a_water.toNumber()).toBe(0);
    expect(g.state.loop.resources.b_water.toNumber()).toBe(1);

    const tie = veteranTestGame();
    tie.content.resources.z_water = {
      id: "z_water", displayName: "Z water", icon: "z",
      survival: { need: "hydration", restoreAmount: 10, usePolicy: "routine", routinePriority: 10 },
    };
    tie.content.resources.a_water = {
      id: "a_water", displayName: "A water", icon: "a",
      survival: { need: "hydration", restoreAmount: 10, usePolicy: "routine", routinePriority: 10 },
    };
    tie.state.loop.resources.z_water = D(1);
    tie.state.loop.resources.a_water = D(1);
    tie.state.loop.hydration = 40;
    events = reconcileRoutineSupplies(tie.state, tie.content, "hydration");
    expect(events[0]?.resourceId).toBe("a_water");

    const repeated = veteranTestGame();
    repeated.content.resources.tiny = {
      id: "tiny", displayName: "Tiny", icon: "t",
      survival: { need: "hydration", restoreAmount: 0.1, usePolicy: "routine", routinePriority: 1 },
    };
    repeated.state.loop.resources.tiny = D(3);
    repeated.state.loop.hydration = 39.7;
    events = reconcileRoutineSupplies(repeated.state, repeated.content, "hydration");
    expect(events).toHaveLength(3);
    expect(repeated.state.loop.resources.tiny.toNumber()).toBe(0);
    expect(repeated.state.loop.hydration).toBeCloseTo(40, 8);
  });

  it("supports zero-time manual routine/protected use and never auto-selects protected or unrelated resources", () => {
    const g = veteranTestGame();
    g.state.loop.hydration = 50;
    g.state.loop.resources.water_portion = D(1);
    const clock = g.state.loop.inLoopClockSec;
    expect(g.useSurvivalResource("water_portion")).toBe(true);
    expect(g.state.loop.hydration).toBe(90);
    expect(g.state.loop.resources.water_portion.toNumber()).toBe(0);
    expect(g.state.loop.inLoopClockSec).toBe(clock);
    expect(g.useSurvivalResource("water_portion")).toBe(false);

    g.content.resources.reserve = {
      id: "reserve", displayName: "Reserve", icon: "r",
      survival: { need: "hydration", restoreAmount: 25, usePolicy: "protected" },
    };
    g.state.loop.resources.reserve = D(1);
    g.state.loop.hydration = 40;
    expect(reconcileRoutineSupplies(g.state, g.content, "hydration")).toHaveLength(0);
    expect(g.state.loop.resources.reserve.toNumber()).toBe(1);
    expect(manualUseSurvivalResource(g.state, g.content, "reserve")).not.toBeNull();
    expect(g.state.loop.resources.reserve.toNumber()).toBe(0);

    g.state.loop.hydration = 40;
    g.state.loop.resources.mana = D(99);
    expect(reconcileRoutineSupplies(g.state, g.content, "hydration")).toHaveLength(0);
    expect(g.state.loop.resources.mana.toNumber()).toBe(99);
  });
});

describe("Slice 9 disclosure and exact qualitative projection", () => {
  it("enforces Health then Hydration then Satiety disclosure ordering", () => {
    const g = veteranTestGame();
    g.state.loop.hydration = 60;
    g.state.loop.satiety = 60;
    g.discloseSurvivalFromState();
    expect(g.state.loop.hydrationDisclosed).toBe(false);
    expect(g.state.loop.satietyDisclosed).toBe(false);

    g.state.loop.healthDisclosed = true;
    g.discloseSurvivalFromState();
    expect(g.state.loop.hydrationDisclosed).toBe(true);
    expect(g.state.loop.satietyDisclosed).toBe(true);
  });

  it("uses carried water relevance but does not disclose Satiety merely for carried food while Fed", () => {
    const g = veteranTestGame();
    g.state.loop.healthDisclosed = true;
    g.state.loop.resources.water_portion = D(1);
    g.state.loop.resources.food_ration = D(1);
    g.discloseSurvivalFromState();
    expect(g.state.loop.hydrationDisclosed).toBe(true);
    expect(g.state.loop.satietyDisclosed).toBe(false);
  });

  it("allows only legitimate rendered/startable choices to disclose projected need pressure", () => {
    const g = veteranTestGame();
    g.state.loop.health = 90;
    g.state.loop.healthDisclosed = true;
    g.state.loop.hydration = 70.1;
    g.state.loop.satiety = 100;

    g.discloseSurvivalForRenderedAction(SPRING, SPRING_METHOD);
    expect(g.state.loop.hydrationDisclosed).toBe(false);

    g.discloseSurvivalForRenderedAction(REST, REST_METHOD);
    expect(g.state.loop.hydrationDisclosed).toBe(true);

    g.state.loop.satiety = 70.1;
    g.discloseSurvivalForRenderedAction(REST, REST_METHOD);
    expect(g.state.loop.satietyDisclosed).toBe(true);
  });

  it("derives player-safe advisories from the same exact projection without raw formulas", () => {
    const g = veteranTestGame();
    g.state.loop.hydrationDisclosed = true;
    g.state.loop.satietyDisclosed = false;

    g.state.loop.hydration = 70.1;
    expect(g.survivalAdvisory("Light", 300)).toBe("Water recommended");

    g.state.loop.hydration = 40.1;
    g.state.loop.resources.water_portion = D(1);
    expect(g.survivalAdvisory("Light", 300)).toBe("Water likely needed");

    g.state.loop.hydration = 0.1;
    g.state.loop.resources.water_portion = D(0);
    expect(g.survivalAdvisory("Light", 300)).toBe(
      "Water will run out during this activity",
    );
  });

  it("keeps routine auto-use feedback disclosure-safe before Health/Hydration are revealed", () => {
    const g = veteranTestGame();
    g.state.loop.healthDisclosed = false;
    g.state.loop.hydrationDisclosed = false;
    g.state.loop.hydration = 40;
    g.state.loop.resources.water_portion = D(1);

    expect(g.performAction("act_explore_amulet_hollow", "m_explore_amulet_hollow")).toBe(true);

    expect(g.state.loop.hydration).toBe(80);
    expect(g.state.loop.hydrationDisclosed).toBe(false);
    const supply = [...g.state.loop.log]
      .reverse()
      .find((entry) => entry.title === "Carried supply used");
    expect(supply?.text).toContain("Water ×1 used");
    expect(supply?.text).toContain("remaining Water ×0");
    expect(supply?.text).not.toMatch(/Hydration|Satiety|Routine|Automatic|40\.0|80\.0/i);
    expect(g.toasts.some((toast) => /Water ×1 used · remaining Water ×0/.test(toast.text))).toBe(true);
    expect(g.toasts.some((toast) => /Hydration|Satiety|Routine|Automatic|40\.0|80\.0/i.test(toast.text))).toBe(false);
  });

  it("restores full need-value and remaining-stock feedback once the need is disclosed", () => {
    const g = veteranTestGame();
    g.state.loop.healthDisclosed = true;
    g.state.loop.hydrationDisclosed = true;
    g.state.loop.hydration = 40;
    g.state.loop.resources.water_portion = D(2);

    expect(g.performAction("act_explore_amulet_hollow", "m_explore_amulet_hollow")).toBe(true);

    const routine = [...g.state.loop.log].reverse().find((entry) => entry.title === "Routine supply");
    expect(routine?.text).toContain("Automatic · Water ×1");
    expect(routine?.text).toContain("Hydration 40.0 → 80.0");
    expect(routine?.text).toContain("remaining Water ×1");
    expect(g.toasts.some((toast) =>
      /Water used automatically: Water ×1 · Hydration 40\.0 → 80\.0 · remaining Water ×1/.test(toast.text)
    )).toBe(true);
  });

  it("coalesces threshold auto-use into one Activity event without a transient low-state event", () => {
    const g = veteranTestGame();
    g.state.loop.healthDisclosed = true;
    g.state.loop.hydrationDisclosed = true;
    g.state.loop.hydration = 40.1;
    g.state.loop.resources.water_portion = D(1);

    expect(g.performAction("act_explore_amulet_hollow", "m_explore_amulet_hollow")).toBe(true);
    g.advanceLoop(121);

    expect(g.state.loop.hydration).toBeCloseTo(79.9991666667, 8);
    const relevant = g.state.loop.log.filter((entry) =>
      entry.title === "Routine supply" || entry.title === "Dehydrated"
    );
    expect(relevant).toHaveLength(1);
    expect(relevant[0]?.title).toBe("Routine supply");
    expect(g.toasts.filter((toast) => /used automatically/i.test(toast.text))).toHaveLength(1);
  });

  it("uses the approved visible need vocabulary and non-upward formatting boundaries", () => {
    expect(hydrationState(100)).toBe("Hydrated");
    expect(hydrationState(69.9)).toBe("Thirsty");
    expect(hydrationState(40)).toBe("Dehydrated");
    expect(hydrationState(0)).toBe("Dehydrated — Health falling");
    expect(satietyState(100)).toBe("Fed");
    expect(satietyState(69.9)).toBe("Hungry");
    expect(satietyState(40)).toBe("Starving");
    expect(satietyState(0)).toBe("Starving — Health falling");
  });
});


describe("Slice 9 save-boundary convergence", () => {
  it("keeps an ended body and its stock frozen behind the summary", () => {
    const source = veteranTestGame();
    source.state.loop.hydration = 40;
    source.state.loop.resources.water_portion = D(1);
    source.endLoop("voluntary_reset");

    const target = veteranTestGame();
    const blob = Buffer.from(serializeGameState(source.state), "utf8").toString("base64");
    expect(target.importSave(blob)).toBe(true);
    expect(target.summary).not.toBeNull();
    expect(target.state.loop.hydration).toBe(40);
    expect(target.state.loop.resources.water_portion.toNumber()).toBe(1);
  });

  it("canonicalizes an imported live threshold state once and does not double-consume on reload", () => {
    const source = veteranTestGame();
    source.state.loop.hydration = 40;
    source.state.loop.resources.water_portion = D(1);

    const first = veteranTestGame();
    const blob = Buffer.from(serializeGameState(source.state), "utf8").toString("base64");
    expect(first.importSave(blob)).toBe(true);
    expect(first.state.loop.hydration).toBe(80);
    expect(first.state.loop.resources.water_portion.toNumber()).toBe(0);

    const second = veteranTestGame();
    const canonical = Buffer.from(serializeGameState(first.state), "utf8").toString("base64");
    expect(second.importSave(canonical)).toBe(true);
    expect(second.state.loop.hydration).toBe(80);
    expect(second.state.loop.resources.water_portion.toNumber()).toBe(0);
  });

  it("converges save/reload continuation with uninterrupted threshold crossing", () => {
    const uninterrupted = veteranTestGame();
    const reloadedSource = veteranTestGame();
    for (const g of [uninterrupted, reloadedSource]) {
      g.state.loop.hydration = 40.1;
      g.state.loop.resources.water_portion = D(1);
      expect(g.performAction("act_explore_amulet_hollow", "m_explore_amulet_hollow")).toBe(true);
      g.advanceLoop(60);
    }

    const reloaded = veteranTestGame();
    const blob = Buffer.from(serializeGameState(reloadedSource.state), "utf8").toString("base64");
    expect(reloaded.importSave(blob)).toBe(true);

    uninterrupted.advanceLoop(120);
    reloaded.advanceLoop(120);

    expect(reloaded.state.loop.hydration).toBeCloseTo(uninterrupted.state.loop.hydration, 9);
    expect(reloaded.state.loop.satiety).toBeCloseTo(uninterrupted.state.loop.satiety, 9);
    expect(reloaded.state.loop.resources.water_portion.toNumber()).toBe(
      uninterrupted.state.loop.resources.water_portion.toNumber(),
    );
    expect(reloaded.state.loop.activeTask?.remainingLoopSec).toBeCloseTo(
      uninterrupted.state.loop.activeTask?.remainingLoopSec ?? 0,
      9,
    );
  });
});

describe("Slice 9 offline and validation boundaries", () => {
  it("does not drain while away with no active activity", () => {
    const g = veteranTestGame();
    g.state.meta.lastSeenAt = Date.now() - 60 * 60 * 1000;
    g.applyOfflineProgress();
    expect(g.state.loop.hydration).toBe(100);
    expect(g.state.loop.satiety).toBe(100);
    expect(g.offlineReport).toBeNull();
  });

  it("applies safe offline Light drain and routine use consistently with live execution", () => {
    const live = veteranTestGame();
    const offline = veteranTestGame();
    for (const g of [live, offline]) {
      g.state.loop.hydration = 40.5;
      g.state.loop.satiety = 80;
      g.state.loop.resources.water_portion = D(1);
      expect(g.performAction("act_explore_amulet_hollow", "m_explore_amulet_hollow")).toBe(true);
    }

    live.advanceLoop(1800);
    offline.state.meta.lastSeenAt = Date.now() - 30_000;
    offline.applyOfflineProgress();

    expect(offline.state.loop.inLoopClockSec).toBeCloseTo(1800, 4);
    expect(offline.state.loop.hydration).toBeCloseTo(live.state.loop.hydration, 6);
    expect(offline.state.loop.satiety).toBeCloseTo(live.state.loop.satiety, 6);
    expect(offline.state.loop.resources.water_portion.toNumber()).toBe(
      live.state.loop.resources.water_portion.toNumber(),
    );
  });

  it("keeps positive-danger execution blocked from offline progress", () => {
    const g = veteranTestGame();
    readySword(g);
    expect(g.performAction(SENTRY, SWORD)).toBe(true);
    const before = {
      clock: g.state.loop.inLoopClockSec,
      remaining: g.state.loop.activeTask?.remainingLoopSec,
      hydration: g.state.loop.hydration,
    };
    g.state.meta.lastSeenAt = Date.now() - 60 * 60 * 1000;
    g.applyOfflineProgress();
    expect(g.state.loop.inLoopClockSec).toBe(before.clock);
    expect(g.state.loop.activeTask?.remainingLoopSec).toBe(before.remaining);
    expect(g.state.loop.hydration).toBe(before.hydration);
  });

  it("rejects Survival balance drift and malformed Survival resource metadata in editable content", () => {
    const g = veteranTestGame();

    const rate = cloneContent(g.content) as any;
    rate.balance.survival.hydration.baseDrainPerHour = 3.1;
    expect(() => validateEditableContent(rate)).toThrow(/Slice 9 value 3/i);

    const multiplier = cloneContent(g.content) as any;
    multiplier.balance.survival.exertionMultipliers.Heavy.hydration = 1.61;
    expect(() => validateEditableContent(multiplier)).toThrow(/Slice 9 value 1.6/i);

    const restore = cloneContent(g.content) as any;
    restore.resources.water_portion.survival.restoreAmount = Number.POSITIVE_INFINITY;
    expect(() => validateEditableContent(restore)).toThrow(/restoreAmount/i);

    const policy = cloneContent(g.content) as any;
    policy.resources.water_portion.survival.usePolicy = "sometimes";
    expect(() => validateEditableContent(policy)).toThrow(/usePolicy/i);

    const priority = cloneContent(g.content) as any;
    priority.resources.water_portion.survival.routinePriority = Number.NaN;
    expect(() => validateEditableContent(priority)).toThrow(/routinePriority/i);

    const negativePriority = cloneContent(g.content) as any;
    negativePriority.resources.water_portion.survival.routinePriority = -1;
    expect(() => validateEditableContent(negativePriority)).toThrow(/non-negative integer/i);

    const fractionalPriority = cloneContent(g.content) as any;
    fractionalPriority.resources.water_portion.survival.routinePriority = 1.5;
    expect(() => validateEditableContent(fractionalPriority)).toThrow(/non-negative integer/i);
  });

  it("fails closed on malformed Survival metadata even if a caller bypasses content validation", () => {
    const g = veteranTestGame();

    const oversized = {
      id: "bad_restore",
      displayName: "Bad restore",
      icon: "?",
      survival: {
        need: "hydration",
        restoreAmount: 101,
        usePolicy: "routine",
        routinePriority: 0,
      },
    } as any;
    expect(resolvedSurvivalResource(oversized)).toBeUndefined();

    const negative = {
      id: "bad_priority",
      displayName: "Bad priority",
      icon: "?",
      survival: {
        need: "hydration",
        restoreAmount: 10,
        usePolicy: "routine",
        routinePriority: -1,
      },
    } as any;
    expect(resolvedSurvivalResource(negative)).toBeUndefined();

    const fractional = {
      id: "fractional_priority",
      displayName: "Fractional priority",
      icon: "?",
      survival: {
        need: "hydration",
        restoreAmount: 10,
        usePolicy: "routine",
        routinePriority: 1.5,
      },
    } as any;
    expect(resolvedSurvivalResource(fractional)).toBeUndefined();
  });

  it("never changes the fixed catastrophe duration and zero-time use never advances elapsed time", () => {
    const g = veteranTestGame();
    const total = g.state.loop.doomClock.totalDurationSec;
    g.state.loop.hydration = 50;
    g.state.loop.resources.water_portion = D(1);
    expect(g.useSurvivalResource("water_portion")).toBe(true);
    expect(g.state.loop.doomClock.totalDurationSec).toBe(total);
    expect(g.state.loop.doomClock.elapsedSec).toBe(0);
    expect(g.state.loop.inLoopClockSec).toBe(0);
  });

  it("removes zero-Hydration Health pressure immediately after restoration", () => {
    const g = veteranTestGame();
    g.content.resources.reserve_water = {
      id: "reserve_water",
      displayName: "Reserve water",
      icon: "r",
      survival: { need: "hydration", restoreAmount: 40, usePolicy: "protected" },
    };
    g.state.loop.hydration = 0;
    g.state.loop.resources.reserve_water = D(1);
    startNoExertionClock(g);
    g.advanceLoop(300);
    expect(g.state.loop.health).toBeCloseTo(99, 8);

    expect(g.useSurvivalResource("reserve_water")).toBe(true);
    const restoredHealth = g.state.loop.health;
    g.advanceLoop(300);
    expect(g.state.loop.health).toBeCloseTo(restoredHealth, 8);
    expect(g.state.loop.hydration).toBeGreaterThan(0);
  });

  it("keeps zero-state Health pressure independent of exertion", () => {
    const none = veteranTestGame();
    none.state.loop.hydration = 0;
    startNoExertionClock(none);

    const light = veteranTestGame();
    light.state.loop.hydration = 0;
    expect(light.performAction("act_explore_amulet_hollow", "m_explore_amulet_hollow")).toBe(true);

    none.advanceLoop(300);
    light.advanceLoop(300);
    expect(100 - none.state.loop.health).toBeCloseTo(1, 8);
    expect(100 - light.state.loop.health).toBeCloseTo(1, 8);
  });

  it("stops safe offline simulation at the exact canonical Health-zero instant", () => {
    const g = veteranTestGame();
    g.state.loop.health = 1;
    g.state.loop.hydration = 0;
    expect(g.performAction("act_explore_amulet_hollow", "m_explore_amulet_hollow")).toBe(true);
    g.state.meta.lastSeenAt = Date.now() - 60_000;
    g.applyOfflineProgress();

    expect(g.state.loop.health).toBe(0);
    expect(g.state.loop.ended?.cause).toBe("death");
    // 1 Health at 12/hour lasts exactly 300 lived seconds.
    expect(g.state.loop.inLoopClockSec).toBeCloseTo(300, 5);
  });

});
