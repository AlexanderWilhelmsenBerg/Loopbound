import { describe, expect, it } from "vitest";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";
import { resolveActionSemantics, type ContentIndex } from "../src/model/content";
import {
  TRAVEL_GROUP_REP,
  actionMasteryBreakdown,
  explorationActionId,
  explorationKey,
  resolveTravelEdgeTime,
  travelPracticeRepId,
  travelTimeMultiplier,
} from "../src/engine/modifiers";
import { needLossForSeconds } from "../src/engine/survival";
import {
  getSkillCeiling,
  getSkillCompetence,
  setSkillCompetence,
  skillKnownKey,
} from "../src/engine/skills";
import { D } from "../src/engine/num";
import { skipDialogue, veteranTestGame } from "./helpers";

const HOLLOW = "amulet_hollow";
const BELL = "village_bellhollow";
const FOREST = "forest_path";
const CAMP = "bandit_camp";
const BACK_LANES = "poi_bellhollow_back_lanes";
const SPRING = "act_fill_water_at_hollow_spring";
const FORAGE = "act_forage_herbs";
const MAREN = "act_maren_treat_wounds";
const MAREN_METHOD = "method_maren_treat_wounds";

function edgeIn(content: ContentIndex, from: string, to: string) {
  const found = content.regions[from].travelEdges.find((candidate) => candidate.toRegionId === to);
  if (!found) throw new Error(`Missing route ${from} -> ${to}`);
  return found;
}

function edge(g: ReturnType<typeof veteranTestGame>, from: string, to: string) {
  return edgeIn(g.content, from, to);
}

function route(g: ReturnType<typeof veteranTestGame>, from: string, to: string) {
  return resolveTravelEdgeTime(g.state, g.content, edge(g, from, to), from);
}

function knowBackLanes(g: ReturnType<typeof veteranTestGame>): void {
  if (!g.state.persistent.journal.topics.includes(BACK_LANES)) {
    g.state.persistent.journal.topics.push(BACK_LANES);
  }
}

function completeCurrent(g: ReturnType<typeof veteranTestGame>): void {
  const task = g.state.loop.activeTask;
  expect(task).not.toBeNull();
  g.advanceLoop((task?.remainingLoopSec ?? 0) + 0.001);
  skipDialogue(g);
}

describe("Slice 10 retained knowledge and existing Hollow composition", () => {
  it("[S10-001,S10-003,S10-004] gates Spring, then exploration reveals Spring and Herb Banks with their accepted actions", () => {
    const spring = veteranTestGame();
    spring.state.flags.bandit_wall_cleared = true;
    expect(spring.visibleActions().map((action) => action.id)).not.toContain(SPRING);

    spring.state.persistent.progress[explorationKey(HOLLOW)] = 10;
    expect(spring.performAction(explorationActionId(HOLLOW))).toBe(true);
    completeCurrent(spring);
    expect(spring.state.persistent.journal.topics).toContain("poi_hollow_spring");
    const springAction = spring.content.actions[SPRING];
    expect(spring.visibleActions().map((action) => action.id)).toContain(SPRING);
    expect(springAction.methods[0]).toMatchObject({
      baseTimeCostSec: 300,
      grants: [{ type: "resource", resourceId: "water_portion", amount: 2 }],
    });
    expect(resolveActionSemantics(springAction, springAction.methods[0]).exertion).toBe("Light");

    const herbs = veteranTestGame();
    herbs.state.flags.bandit_wall_cleared = true;
    herbs.state.persistent.progress[explorationKey(HOLLOW)] = 30;
    expect(herbs.performAction(explorationActionId(HOLLOW))).toBe(true);
    completeCurrent(herbs);
    expect(herbs.state.persistent.journal.topics).toContain("poi_hollow_herb_banks");
    const forage = herbs.content.actions[FORAGE];
    expect(herbs.visibleActions().map((action) => action.id)).toContain(FORAGE);
    expect(forage.methods[0].baseTimeCostSec).toBe(240);
    expect(forage.methods[0].grants).toEqual(
      expect.arrayContaining([{ type: "resource", resourceId: "herbs", amount: 6 }]),
    );
    expect(resolveActionSemantics(forage, forage.methods[0]).exertion).toBe("Light");
  });

  it("[S10-005] keeps campsite/sword knowledge while the physical sword resets and known retrieval becomes 60s", () => {
    const g = veteranTestGame();
    g.state.flags.bandit_wall_cleared = true;
    g.state.persistent.progress[explorationKey(HOLLOW)] = 40;
    expect(g.performAction(explorationActionId(HOLLOW))).toBe(true);
    completeCurrent(g);
    expect(g.state.flags.hollow_campsite_known).toBe(true);
    expect(g.state.persistent.journal.topics).toContain("poi_hollow_campsite");

    expect(g.performAction("act_scavenge_sword", "m_scavenge")).toBe(true);
    expect(g.state.loop.activeTask?.totalLoopSec).toBe(900);
    completeCurrent(g);
    expect(g.state.flags.known_old_campsite_sword).toBe(true);
    expect(g.state.loop.worldState.has_sword).toBe(true);

    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.state.flags.hollow_campsite_known).toBe(true);
    expect(g.state.flags.known_old_campsite_sword).toBe(true);
    expect(g.state.loop.worldState.has_sword).not.toBe(true);
    const getSword = g.content.actions.act_get_known_sword;
    expect(g.visibleActions().map((action) => action.id)).toContain(getSword.id);
    expect(getSword.methods[0].baseTimeCostSec).toBe(60);
  });

  it("[S10-006,S10-007,S10-008] keeps west-watch discovery separate from quiet footwork and preserves Slip Past", () => {
    const westOnly = veteranTestGame();
    const slip = westOnly.content.actions.act_fight_bandit_sentry.methods.find((method) => method.id === "method_slip_past")!;
    westOnly.state.persistent.journal.topics.push("poi_hollow_west_watch");
    expect(westOnly.methodDiscovered(slip)).toBe(true);
    expect(westOnly.methodAvailable(slip)).toBe(false);
    expect(westOnly.shownLockedMethods(westOnly.content.actions.act_fight_bandit_sentry)).toContain(slip);

    const footworkOnly = veteranTestGame();
    footworkOnly.state.flags.skill_shadowstep_known = true;
    const footworkSlip = footworkOnly.content.actions.act_fight_bandit_sentry.methods.find((method) => method.id === "method_slip_past")!;
    expect(footworkOnly.methodDiscovered(footworkSlip)).toBe(false);

    const both = veteranTestGame();
    both.state.persistent.journal.topics.push("poi_hollow_west_watch");
    both.state.flags.skill_shadowstep_known = true;
    const bothSlip = both.content.actions.act_fight_bandit_sentry.methods.find((method) => method.id === "method_slip_past")!;
    const swordBefore = getSkillCompetence(both.state, "swordsmanship");
    expect(bothSlip.baseTimeCostSec).toBe(660);
    expect(resolveActionSemantics(both.content.actions.act_fight_bandit_sentry, bothSlip).exertion).toBe("Moderate");
    expect(bothSlip.danger).toBeUndefined();
    expect(both.performAction("act_fight_bandit_sentry", bothSlip.id)).toBe(true);
    expect(both.state.loop.activeTask?.totalLoopSec).toBe(660);
    completeCurrent(both);
    expect(getSkillCompetence(both.state, "swordsmanship")).toBe(swordBefore);
  });
});

describe("Slice 10 Back Lanes generic travel override", () => {
  it("[S10-009,S10-012] Bellhollow 20% discovery is one retained Knowledge beat with zero Travel or Skill progress", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = BELL;
    g.state.persistent.progress[explorationKey(BELL)] = 10;
    const swordBefore = getSkillCompetence(g.state, "swordsmanship");
    expect(g.performAction(explorationActionId(BELL))).toBe(true);
    completeCurrent(g);

    expect(g.state.persistent.journal.topics.filter((topic) => topic === BACK_LANES)).toHaveLength(1);
    expect(g.state.loop.notable.filter((entry) => entry.includes("Shortcut learned: Bellhollow's Back Lanes"))).toHaveLength(1);
    expect(g.state.loop.repsThisLoop[travelPracticeRepId(BELL)]).toBeUndefined();
    expect(g.state.loop.repsThisLoop[TRAVEL_GROUP_REP]).toBeUndefined();
    expect(getSkillCompetence(g.state, "swordsmanship")).toBe(swordBefore);

    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.state.persistent.journal.topics.filter((topic) => topic === BACK_LANES)).toHaveLength(1);
    expect(g.state.loop.notable.some((entry) => entry.includes("Shortcut learned"))).toBe(false);

    g.state.loop.currentRegionId = BELL;
    expect(g.performAction(explorationActionId(BELL))).toBe(true);
    completeCurrent(g);
    expect(g.state.persistent.journal.topics.filter((topic) => topic === BACK_LANES)).toHaveLength(1);
    expect(g.state.loop.notable.some((entry) => entry.includes("Shortcut learned"))).toBe(false);
  });

  it("[S10-010,S10-011] resolves only the four approved bases from Journal Knowledge", () => {
    const g = veteranTestGame();
    const affected = [
      [HOLLOW, BELL, 1500, 900],
      [BELL, HOLLOW, 1500, 900],
      [FOREST, BELL, 1200, 600],
      [BELL, FOREST, 1200, 600],
    ] as const;

    for (const [from, to, before] of affected) {
      expect(route(g, from, to).baseTimeCostSec).toBe(before);
      expect(route(g, from, to).activeLabel).toBeNull();
    }
    const unrelatedBefore = route(g, HOLLOW, FOREST);
    expect(unrelatedBefore.baseTimeCostSec).toBe(900);

    knowBackLanes(g);
    for (const [from, to, , after] of affected) {
      expect(route(g, from, to).baseTimeCostSec).toBe(after);
      expect(route(g, from, to).activeLabel).toBe("Known shortcut in use");
    }
    expect(route(g, HOLLOW, FOREST).baseTimeCostSec).toBe(900);
    expect(route(g, HOLLOW, FOREST).activeLabel).toBeNull();
  });

  it("[S10-013] shortcut travel awards ordinary origin-local and broad Travel progress exactly once", () => {
    const g = veteranTestGame();
    knowBackLanes(g);
    g.state.loop.currentRegionId = HOLLOW;
    expect(g.travelTo(BELL)).toBe(true);
    expect(g.state.loop.activeTask?.totalLoopSec).toBe(900);
    completeCurrent(g);
    expect(g.state.loop.currentRegionId).toBe(BELL);
    expect(g.state.loop.repsThisLoop[travelPracticeRepId(HOLLOW)]).toBe(1);
    expect(g.state.loop.repsThisLoop[TRAVEL_GROUP_REP]).toBeCloseTo(0.25, 10);
    g.advanceLoop(1000);
    expect(g.state.loop.repsThisLoop[travelPracticeRepId(HOLLOW)]).toBe(1);
    expect(g.state.loop.repsThisLoop[TRAVEL_GROUP_REP]).toBeCloseTo(0.25, 10);
  });

  it("[S10-014] selects the shortcut base before applying the existing Travel Mastery multiplier once", () => {
    const g = veteranTestGame();
    knowBackLanes(g);
    g.state.persistent.muscleMemory.lifetimeReps[travelPracticeRepId(HOLLOW)] = 4;
    g.state.persistent.muscleMemory.lifetimeReps[TRAVEL_GROUP_REP] = 4;
    const multiplier = travelTimeMultiplier(g.state, g.content, HOLLOW);
    expect(multiplier).toBeLessThan(1);
    const resolved = route(g, HOLLOW, BELL);
    expect(resolved.baseTimeCostSec).toBe(900);
    expect(resolved.effectiveTimeSec).toBeCloseTo(900 * multiplier, 10);
    expect(resolved.effectiveTimeSec).not.toBeCloseTo(900 * multiplier * multiplier, 6);
  });

  it("[S10-015] reset keeps Knowledge-derived shortcut power without keeping a journey or location", () => {
    const g = veteranTestGame();
    knowBackLanes(g);
    g.state.loop.currentRegionId = BELL;
    expect(g.travelTo(HOLLOW)).toBe(true);
    expect(g.state.loop.activeTask?.kind).toBe("travel");
    g.endLoop("voluntary_reset");
    g.beginNextLoop();
    skipDialogue(g);
    expect(g.state.loop.currentRegionId).toBe(HOLLOW);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.persistent.journal.topics).toContain(BACK_LANES);
    expect(route(g, HOLLOW, BELL)).toMatchObject({
      baseTimeCostSec: 900,
      activeLabel: "Known shortcut in use",
    });
  });

  it("validates fallback timing, generic override shape and normal Condition references in editable content", () => {
    const base = veteranTestGame().content;

    const zeroBase = cloneContent(base);
    edgeIn(zeroBase, HOLLOW, BELL).baseTimeCostSec = 0;
    expect(() => validateEditableContent(zeroBase)).toThrow(/baseTimeCostSec/i);

    const nonNumberBase = cloneContent(base);
    edgeIn(nonNumberBase, HOLLOW, BELL).baseTimeCostSec = "1500" as unknown as number;
    expect(() => validateEditableContent(nonNumberBase)).toThrow(/baseTimeCostSec/i);

    const infiniteBase = cloneContent(base);
    edgeIn(infiniteBase, HOLLOW, BELL).baseTimeCostSec = Number.POSITIVE_INFINITY;
    expect(() => validateEditableContent(infiniteBase)).toThrow(/baseTimeCostSec/i);

    const empty = cloneContent(base);
    edgeIn(empty, HOLLOW, BELL).baseTimeOverride!.conditions = [];
    expect(() => validateEditableContent(empty)).toThrow(/baseTimeOverride\.conditions.*non-empty/i);

    const badTime = cloneContent(base);
    edgeIn(badTime, HOLLOW, BELL).baseTimeOverride!.baseTimeCostSec = Number.NaN;
    expect(() => validateEditableContent(badTime)).toThrow(/baseTimeOverride\.baseTimeCostSec/i);

    const blank = cloneContent(base);
    edgeIn(blank, HOLLOW, BELL).baseTimeOverride!.activeLabel = " ";
    expect(() => validateEditableContent(blank)).toThrow(/baseTimeOverride\.activeLabel/i);

    const badRef = cloneContent(base);
    edgeIn(badRef, HOLLOW, BELL).baseTimeOverride!.conditions = [
      { type: "journalTopic", topicId: "missing_topic" },
    ];
    expect(() => validateEditableContent(badRef)).toThrow(/unknown journalTopic/i);
  });

  it("fails closed to fallback timing when malformed override data reaches the resolver", () => {
    const g = veteranTestGame();
    knowBackLanes(g);
    const canonical = edge(g, HOLLOW, BELL);
    const fallbackEffective = 1500 * travelTimeMultiplier(g.state, g.content, HOLLOW);

    const nullOverride = {
      ...canonical,
      baseTimeOverride: null,
    } as unknown as typeof canonical;
    const nullResolved = resolveTravelEdgeTime(g.state, g.content, nullOverride, HOLLOW);
    expect(nullResolved).toMatchObject({ baseTimeCostSec: 1500, activeLabel: null });
    expect(nullResolved.effectiveTimeSec).toBeCloseTo(fallbackEffective, 6);

    const nullCondition = {
      ...canonical,
      baseTimeOverride: {
        ...canonical.baseTimeOverride!,
        conditions: [null],
      },
    } as unknown as typeof canonical;
    const conditionResolved = resolveTravelEdgeTime(g.state, g.content, nullCondition, HOLLOW);
    expect(conditionResolved).toMatchObject({ baseTimeCostSec: 1500, activeLabel: null });
    expect(conditionResolved.effectiveTimeSec).toBeCloseTo(fallbackEffective, 6);
  });
});

describe("Slice 10 Maren treatment and unchanged supply loops", () => {
  it("[S10-016,S10-017] Maren appears only while injured, costs 4 herbs, takes 600s None, restores +30 and grants no Skill/Mastery", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = BELL;
    expect(g.visibleActions().map((action) => action.id)).not.toContain(MAREN);

    g.state.loop.health = 50;
    g.state.loop.resources.herbs = D(8);
    expect(g.visibleActions().map((action) => action.id)).toContain(MAREN);
    const action = g.content.actions[MAREN];
    const method = action.methods.find((candidate) => candidate.id === MAREN_METHOD)!;
    expect(resolveActionSemantics(action, method)).toMatchObject({ category: "Treat", exertion: "None" });
    expect(method.baseTimeCostSec).toBe(600);
    expect(method.costs).toEqual([{ resourceId: "herbs", amount: 4 }]);
    expect(method.grants).toEqual([{ type: "restoreHealth", amount: 30 }]);
    expect(method.skillRelationship).toBeUndefined();
    expect(method.mastery).toMatchObject({ taskRepGain: 0, groupRepGain: 0 });
    const masteryBefore = actionMasteryBreakdown(g.state, g.content, action, method);
    const swordBefore = getSkillCompetence(g.state, "swordsmanship");

    expect(g.performAction(MAREN, MAREN_METHOD)).toBe(true);
    expect(g.state.loop.resources.herbs.toNumber()).toBe(4);
    expect(g.state.loop.activeTask?.totalLoopSec).toBe(600);
    completeCurrent(g);
    expect(g.state.loop.health).toBe(80);
    expect(getSkillCompetence(g.state, "swordsmanship")).toBe(swordBefore);
    const masteryAfter = actionMasteryBreakdown(g.state, g.content, action, method);
    expect(masteryAfter.taskReps).toBe(masteryBefore.taskReps);
    expect(masteryAfter.groupReps).toBe(masteryBefore.groupReps);
    expect(g.visibleActions().map((candidate) => candidate.id)).toContain(MAREN);

    expect(g.performAction(MAREN, MAREN_METHOD)).toBe(true);
    completeCurrent(g);
    expect(g.state.loop.health).toBe(100);
    expect(g.visibleActions().map((candidate) => candidate.id)).not.toContain(MAREN);
  });

  it("[S10-018,S10-019] insufficient herbs block treatment, active sentry blocks other actions, and reset carries no treatment memory", () => {
    const poor = veteranTestGame();
    poor.state.loop.currentRegionId = BELL;
    poor.state.loop.health = 70;
    poor.state.loop.resources.herbs = D(3);
    expect(poor.performAction(MAREN, MAREN_METHOD)).toBe(false);
    expect(poor.state.loop.health).toBe(70);

    const busy = veteranTestGame();
    busy.state.loop.worldState.has_sword = true;
    expect(busy.performAction("act_fight_bandit_sentry", "method_sword")).toBe(true);
    expect(busy.state.loop.activeTask?.kind).toBe("action");
    expect(busy.performAction(MAREN, MAREN_METHOD)).toBe(false);

    const reset = veteranTestGame();
    reset.state.loop.currentRegionId = BELL;
    reset.state.loop.health = 60;
    reset.state.loop.resources.herbs = D(4);
    expect(reset.performAction(MAREN, MAREN_METHOD)).toBe(true);
    reset.endLoop("voluntary_reset");
    reset.beginNextLoop();
    skipDialogue(reset);
    expect(reset.state.loop.health).toBe(100);
    expect(reset.state.loop.activeTask).toBeNull();
    expect(Object.keys(reset.state.flags).filter((key) => key.toLowerCase().includes("maren"))).toEqual([]);
    expect(Object.keys(reset.state.persistent.progress).filter((key) => key.toLowerCase().includes("maren"))).toEqual([]);
  });

  it("[S10-020,S10-021,S10-022,S10-023] preserves Hollow recovery, Spring water, Bellhollow provisions, and adds no forbidden supply source", () => {
    const g = veteranTestGame();
    const rest = g.content.actions.act_rest_tend_self;
    expect(rest.methods[0]).toMatchObject({
      baseTimeCostSec: 1800,
      grants: [{ type: "restoreHealth", amount: 20 }],
      mastery: { taskRepGain: 0, groupRepGain: 0 },
    });
    expect(resolveActionSemantics(rest, rest.methods[0]).exertion).toBe("None");

    const spring = g.content.actions[SPRING];
    expect(spring.methods[0]).toMatchObject({
      baseTimeCostSec: 300,
      grants: [{ type: "resource", resourceId: "water_portion", amount: 2 }],
    });
    expect(resolveActionSemantics(spring, spring.methods[0]).exertion).toBe("Light");
    expect(g.content.resources.water_portion.survival?.restoreAmount).toBe(40);

    const food = g.content.actions.act_buy_travel_provisions;
    expect(food.methods[0]).toMatchObject({
      baseTimeCostSec: 300,
      costs: [{ resourceId: "gold", amount: 4 }],
      grants: [{ type: "resource", resourceId: "food_ration", amount: 2 }],
    });
    expect(resolveActionSemantics(food, food.methods[0]).exertion).toBe("None");
    expect(g.content.resources.food_ration.survival?.restoreAmount).toBe(35);

    const bellActions = Object.values(g.content.actions).filter((action) => action.regionId === BELL);
    expect(bellActions.some((action) => /well/i.test(`${action.id} ${action.displayName}`))).toBe(false);
    const hollowFreeFood = Object.values(g.content.actions).filter((action) =>
      action.regionId === HOLLOW &&
      action.methods.some((method) =>
        (method.grants ?? []).some((grant) => grant.type === "resource" && grant.resourceId === "food_ration")
      )
    );
    expect(hollowFreeFood).toEqual([]);
  });
});

describe("Slice 10 exact route arithmetic and Survival composition", () => {
  it("[S10-024,S10-025,S10-026,S10-027] preserves the four zero-Mastery launch benchmarks exactly", () => {
    const g = veteranTestGame();
    const getSword = g.content.actions.act_get_known_sword.methods[0].baseTimeCostSec;
    const slip = g.content.actions.act_fight_bandit_sentry.methods.find((method) => method.id === "method_slip_past")!.baseTimeCostSec;
    const buy = g.content.actions.act_buy_travel_provisions.methods[0].baseTimeCostSec;
    const fill = g.content.actions[SPRING].methods[0].baseTimeCostSec;
    const forestToCamp = edge(g, FOREST, CAMP).baseTimeCostSec;

    const before = getSword + slip + route(g, HOLLOW, BELL).baseTimeCostSec + buy +
      route(g, BELL, FOREST).baseTimeCostSec + forestToCamp;
    expect(before).toBe(4320);

    knowBackLanes(g);
    const after = getSword + slip + route(g, HOLLOW, BELL).baseTimeCostSec + buy +
      route(g, BELL, FOREST).baseTimeCostSec + forestToCamp;
    expect(after).toBe(3120);
    expect(before - after).toBe(1200);

    const prepared = fill + after;
    expect(prepared).toBe(3420);
    const direct = fill + getSword + slip + edge(g, HOLLOW, FOREST).baseTimeCostSec + forestToCamp;
    expect(direct).toBe(2520);

    expect(g.content.actions[SPRING].methods[0].grants).toContainEqual({
      type: "resource", resourceId: "water_portion", amount: 2,
    });
    expect(g.content.actions.act_buy_travel_provisions.methods[0].grants).toContainEqual({
      type: "resource", resourceId: "food_ration", amount: 2,
    });

    const stock = veteranTestGame();
    stock.state.persistent.journal.topics.push("poi_hollow_spring");
    stock.state.loop.hydration = 100;
    stock.state.loop.satiety = 100;
    expect(stock.performAction(SPRING)).toBe(true);
    completeCurrent(stock);
    stock.state.loop.currentRegionId = BELL;
    stock.state.loop.resources.gold = D(4);
    expect(stock.performAction("act_buy_travel_provisions")).toBe(true);
    completeCurrent(stock);
    expect(stock.state.loop.resources.water_portion.toNumber()).toBe(2);
    expect(stock.state.loop.resources.food_ration.toNumber()).toBe(2);
  });

  it("[S10-028,S10-029,S10-030] shortcut and Maren costs come only from accepted Slice-9 lived-time arithmetic and the loop remains 48h", () => {
    const g = veteranTestGame();
    expect(needLossForSeconds(g.content, "hydration", "Light", 600)).toBeCloseTo(0.5, 10);
    expect(needLossForSeconds(g.content, "satiety", "Light", 600)).toBeCloseTo(1 / 3, 10);
    expect(needLossForSeconds(g.content, "hydration", "None", 600)).toBeCloseTo(0.325, 10);
    expect(needLossForSeconds(g.content, "satiety", "None", 600)).toBeCloseTo(0.25, 10);

    const preLight = route(g, HOLLOW, BELL).baseTimeCostSec + route(g, BELL, FOREST).baseTimeCostSec;
    knowBackLanes(g);
    const postLight = route(g, HOLLOW, BELL).baseTimeCostSec + route(g, BELL, FOREST).baseTimeCostSec;
    expect(preLight - postLight).toBe(1200);
    expect(
      needLossForSeconds(g.content, "hydration", "Light", preLight) -
      needLossForSeconds(g.content, "hydration", "Light", postLight)
    ).toBeCloseTo(1, 10);
    expect(
      needLossForSeconds(g.content, "satiety", "Light", preLight) -
      needLossForSeconds(g.content, "satiety", "Light", postLight)
    ).toBeCloseTo(2 / 3, 10);
    expect(g.content.balance.doomClockTotalSec).toBe(172800);

    const travel = veteranTestGame();
    knowBackLanes(travel);
    travel.state.loop.hydration = 100;
    travel.state.loop.satiety = 100;
    expect(travel.travelTo(BELL)).toBe(true);
    completeCurrent(travel);
    expect(travel.state.loop.hydration).toBeCloseTo(99.25, 8);
    expect(travel.state.loop.satiety).toBeCloseTo(99.5, 8);

    const treatment = veteranTestGame();
    treatment.state.loop.currentRegionId = BELL;
    treatment.state.loop.health = 70;
    treatment.state.loop.hydration = 100;
    treatment.state.loop.satiety = 100;
    treatment.state.loop.resources.herbs = D(4);
    expect(treatment.performAction(MAREN, MAREN_METHOD)).toBe(true);
    completeCurrent(treatment);
    expect(treatment.state.loop.hydration).toBeCloseTo(99.675, 8);
    expect(treatment.state.loop.satiety).toBeCloseTo(99.75, 8);
  });
});

describe("Slice 10 retained regression contracts", () => {
  it("[S10-039] Serah still raises learning potential without directly buying competence", () => {
    const g = veteranTestGame();
    g.state.persistent.progress[skillKnownKey("swordsmanship")] = 1;
    setSkillCompetence(g.state, "swordsmanship", 25);
    g.state.flags.serah_swordsmanship_source_known = true;
    g.state.loop.worldState.serah_swordsmanship_demo_complete = true;
    g.state.loop.currentRegionId = BELL;
    const before = getSkillCompetence(g.state, "swordsmanship");
    expect(g.performAction("act_learn_measure_and_recovery_from_serah", "m_serah_measure_and_recovery_lesson")).toBe(true);
    completeCurrent(g);
    expect(getSkillCeiling(g.state, g.content, "swordsmanship")).toBe(50);
    expect(getSkillCompetence(g.state, "swordsmanship")).toBe(before);
  });

  it("[S10-040] keeps the accepted Slice-9 constants that the full survival regression suite exercises", () => {
    const g = veteranTestGame();
    expect(g.content.balance.survival.hydration.baseDrainPerHour).toBe(3);
    expect(g.content.balance.survival.satiety.baseDrainPerHour).toBe(2);
    expect(g.content.balance.survival.exertionMultipliers).toMatchObject({
      None: { hydration: 0.65, satiety: 0.75 },
      Light: { hydration: 1, satiety: 1 },
      Moderate: { hydration: 1.25, satiety: 1.15 },
      Heavy: { hydration: 1.6, satiety: 1.35 },
      Extreme: { hydration: 2.1, satiety: 1.6 },
    });
  });
});
