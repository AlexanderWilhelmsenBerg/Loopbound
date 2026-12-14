import { describe, expect, it } from "vitest";
import { D } from "../src/engine/num";
import { getSkillCeiling, getSkillCompetence, isSkillKnown, setSkillCompetence } from "../src/engine/skills";
import { skipDialogue, veteranTestGame } from "./helpers";

const town = "village_bellhollow";
const hollow = "amulet_hollow";
const forest = "forest_path";
const request = "act_maren_request_wild_herbs";
const identifyGlassleaf = "act_identify_glassleaf";
const identifySilverstitch = "act_identify_silverstitch";
const gatherGlassleaf = "act_gather_glassleaf";
const gatherSilverstitch = "act_gather_silverstitch";
const setup = "act_maren_lay_out_wild_herbs";
const brew = "act_brew_trail_dressing";
const brewAgain = "act_brew_known_trail_dressing";
const use = "act_use_trail_dressing_bellhollow";

function fixture() {
  const g = veteranTestGame();
  // Outside this test's scope: old routes have already opened. No wild plant,
  // recipe, Skill or Alchemy practice is injected.
  g.state.flags.bandit_wall_cleared = true;
  g.state.flags.map_known_forest_path = true;
  g.state.loop.worldState.path_open = true;
  const finish = (id: string) => {
    expect(g.performAction(id), id).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec + 0.01);
    skipDialogue(g);
    expect(g.state.loop.ended, id).toBeNull();
  };
  const travel = (to: string) => {
    expect(g.travelTo(to), to).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec + 0.01);
    skipDialogue(g);
    expect(g.state.loop.currentRegionId).toBe(to);
  };
  const reset = () => {
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(g.state.loop.currentRegionId).toBe(hollow);
  };
  const pairToBench = (discover: boolean) => {
    if (discover) finish(identifyGlassleaf);
    finish(gatherGlassleaf);
    travel(forest);
    if (discover) finish(identifySilverstitch);
    finish(gatherSilverstitch);
    travel(town);
    finish(setup);
  };
  return { g, travel, finish, reset, pairToBench };
}

describe("Maren's wild-plant commission", () => {
  it("earns Maren’s leaf-cut lesson by making a dressing, and remembers her correction", () => {
    const { g, travel, finish, reset, pairToBench } = fixture();
    const lesson = "act_compare_leaf_cuts_with_maren";
    travel(town);
    finish(request);
    expect(g.performAction(lesson)).toBe(false);
    travel(hollow);
    pairToBench(true);
    expect(g.performAction(lesson)).toBe(false);
    finish(brew);
    const skills = ["herbology", "alchemy"];
    const before = skills.map(id => getSkillCompetence(g.state, id));
    reset();
    travel(town);
    finish(lesson);
    expect(skills.map(id => getSkillCompetence(g.state, id))).toEqual(before);
    expect(skills.map(id => getSkillCeiling(g.state, g.content, id))).toEqual([50, 50]);
    expect(g.state.persistent.journal.topics).toContain("topic_maren_leaf_cuts");
    expect(g.performAction(lesson)).toBe(false);
  });
  it("lets you use a real batch at the landing and retain what you observed", () => {
    const { g, travel, finish, pairToBench } = fixture();
    travel(town);
    finish("act_scroll_magitek_intro");
    finish(request);
    travel(hollow);
    pairToBench(true);
    finish(brew);
    travel("bell_relay");
    const before = g.state.loop.resources.food_ration;
    finish("act_dress_ferryman_knuckles");
    expect(g.state.persistent.journal.topics).toContain("topic_ferryman_dressing");
    expect(g.state.loop.resources.trail_dressing.eq(0)).toBe(true);
    expect(g.state.loop.resources.food_ration.eq(before.add(1))).toBe(true);
    expect(g.performAction("act_dress_ferryman_knuckles")).toBe(false);
  });

  it("defers construction without deleting or disabling a legacy garden already owned this loop", () => {
    const { g, travel, finish } = fixture();
    const garden = "gen_herb_garden";
    g.state.flags.school_life_known = true;
    g.state.flags.trail_dressing_recipe_known = true;
    g.state.persistent.aptitude.life.level = 1;
    g.state.loop.resources.wood = D(30);
    travel(town);
    expect(g.buyGenerator(garden)).toBe(false);
    expect(g.state.loop.resources.wood.eq(30)).toBe(true);
    finish("act_tend_commons_garden");
    expect(g.state.loop.resources.herbs.eq(8)).toBe(true);

    // Represents an import from before construction was deferred.
    g.state.loop.generators[garden] = { owned: 1, boostUntilLoopSec: 0 };
    expect(g.importSave(g.exportSave())).toBe(true);
    g.boostGenerator(garden);
    expect(g.generatorBoosted(garden)).toBe(true);
    finish(request);
    expect(g.state.loop.generators[garden].owned).toBe(1);
    expect(g.state.loop.resources.herbs.gt(8)).toBe(true);
    expect(g.buyGenerator(garden)).toBe(false);
  });

  it("locates two wild species through fieldwork, carries only fresh leaves to the bench, and makes one usable batch", () => {
    const { g, travel, finish, reset, pairToBench } = fixture();
    expect(g.performAction(identifyGlassleaf)).toBe(false);
    expect(g.performAction(gatherGlassleaf)).toBe(false);
    travel(town);
    // Unlabelled generic forage, Mycology and school aptitude are not this skill.
    g.state.loop.resources.herbs = D(30);
    setSkillCompetence(g.state, "mycology", 10);
    expect(g.performAction(setup)).toBe(false);
    finish(request);
    expect(g.state.persistent.journal.topics).toContain("topic_maren_wild_herb_commission");
    expect(isSkillKnown(g.state, "herbology")).toBe(false);
    expect(isSkillKnown(g.state, "alchemy")).toBe(false);
    expect(g.performAction(brew)).toBe(false);
    travel(hollow);
    pairToBench(true);
    expect(g.state.persistent.journal.topics).toContain("topic_wild_glassleaf");
    expect(g.state.persistent.journal.topics).toContain("topic_wild_silverstitch");
    expect(g.state.loop.resources.glassleaf.eq(0)).toBe(true);
    expect(g.state.loop.resources.silverstitch.eq(0)).toBe(true);
    expect(g.state.loop.resources.herbs.eq(30)).toBe(true);
    expect(g.state.persistent.aptitude.life.level).toBe(0);
    expect(isSkillKnown(g.state, "herbology")).toBe(true);
    expect(getSkillCompetence(g.state, "herbology")).toBeGreaterThan(0);
    expect(getSkillCompetence(g.state, "alchemy")).toBe(0);
    finish(brew);
    expect(g.state.persistent.journal.topics).toContain("topic_alchemy_trail_dressing");
    expect(g.state.loop.resources.trail_dressing.eq(1)).toBe(true);
    expect(isSkillKnown(g.state, "alchemy")).toBe(true);
    const alchemy = getSkillCompetence(g.state, "alchemy");
    const herbology = getSkillCompetence(g.state, "herbology");
    expect(alchemy).toBeGreaterThan(0);
    expect(g.performAction(brew)).toBe(false);
    expect(g.performAction(brewAgain)).toBe(false);
    expect(g.performAction(use)).toBe(false);
    g.state.loop.health = 69;
    finish(use);
    expect(g.state.loop.health).toBe(83);
    expect(g.state.loop.resources.trail_dressing.eq(0)).toBe(true);
    expect(g.performAction(use)).toBe(false);
    reset();
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(g.performAction(identifyGlassleaf)).toBe(false);
    pairToBench(false);
    finish(brewAgain);
    expect(g.state.loop.resources.trail_dressing.eq(1)).toBe(true);
    const laterAlchemy = getSkillCompetence(g.state, "alchemy");
    expect(laterAlchemy).toBeGreaterThan(alchemy);
    expect(laterAlchemy - alchemy).toBeLessThan(alchemy);
    expect(g.performAction(brewAgain)).toBe(false);
    expect(getSkillCompetence(g.state, "alchemy")).toBe(laterAlchemy);
    expect(getSkillCompetence(g.state, "herbology")).toBe(herbology);
    reset();
    expect(g.state.loop.resources.trail_dressing.eq(0)).toBe(true);
    expect(g.state.loop.resources.glassleaf.eq(0)).toBe(true);
    expect(g.state.loop.resources.silverstitch.eq(0)).toBe(true);
    travel(town);
    expect(g.performAction(brewAgain)).toBe(false);
  });

  it("never awards a completed batch by restarting a partial preparation", () => {
    const { g, travel, finish, reset, pairToBench } = fixture();
    travel(town); finish(request); travel(hollow); pairToBench(true);
    expect(g.performAction(brew)).toBe(true);
    const firstDuration = g.state.loop.activeTask!.remainingLoopSec;
    g.advanceLoop(firstDuration / 2);
    const halfway = getSkillCompetence(g.state, "alchemy");
    expect(halfway).toBeGreaterThan(0); // Lived practice counts, the recipe is not proven.
    expect(isSkillKnown(g.state, "alchemy")).toBe(false);
    expect(g.state.loop.resources.trail_dressing.eq(0)).toBe(true);
    reset();
    travel(town);
    expect(g.performAction(brew)).toBe(false);
    travel(hollow); pairToBench(false);
    expect(g.performAction(brew)).toBe(true);
    expect(g.state.loop.activeTask!.remainingLoopSec).toBeCloseTo(firstDuration / 2);
    g.advanceLoop(firstDuration / 2 + 0.01); skipDialogue(g);
    expect(g.state.loop.resources.trail_dressing.eq(1)).toBe(true);
    expect(g.state.flags.trail_dressing_recipe_known).toBe(true);
    expect(getSkillCompetence(g.state, "alchemy") - halfway).toBeLessThan(halfway);
  });
});

