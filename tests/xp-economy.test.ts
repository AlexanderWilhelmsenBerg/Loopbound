import { describe, expect, it } from "vitest";
import { ALL_SCHOOLS } from "../src/model/types";
import { D } from "../src/engine/num";
import { skipDialogue, veteranTestGame } from "./helpers";

describe("Act I commerce and magic", () => {
  it("offers no trainer or first school to a wealthy stranger", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "village_bellhollow";
    g.state.loop.resources.gold = D(1000);

    const formerLessons = ["act_lecture_glyphs", "act_lecture_life", "act_visit_tinker"];
    const visible = g.visibleActions().map(action => action.id);
    for (const id of formerLessons) {
      expect(visible).not.toContain(id);
      expect(g.performAction(id)).toBe(false);
    }
    for (const school of ALL_SCHOOLS) {
      expect(g.schoolUnlocked(school)).toBe(false);
      expect(g.startStudy(school)).toBe(false);
      expect(g.state.persistent.aptitude[school].xp.eq(0)).toBe(true);
    }

    expect(g.performAction("act_buy_travel_provisions")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    skipDialogue(g);
    expect(g.state.loop.resources.gold.lt(1000)).toBe(true);
    expect(g.state.loop.resources.food_ration.gt(0)).toBe(true);
    for (const school of ALL_SCHOOLS) {
      expect(g.schoolUnlocked(school)).toBe(false);
      expect(g.state.persistent.aptitude[school].xp.eq(0)).toBe(true);
    }
  });
});
