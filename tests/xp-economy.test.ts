import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { effectiveActionTimeSec } from "../src/engine/modifiers";
import { veteranTestGame } from "./helpers";

const content = loadContent();

/** Bellhollow's paid lessons, each a single-method instruction action. */
const LESSONS = ["act_lecture_glyphs", "act_lecture_life", "act_visit_tinker"] as const;

describe("instruction beats sitting alone in the woods", () => {
  it("pays more aptitude XP per second than dedicated study, per authored rates", () => {
    const { instruction, dedicatedStudy } = content.balance.xpSourceMultipliers;
    expect(instruction).toBeGreaterThan(dedicatedStudy);

    for (const actionId of LESSONS) {
      const action = content.actions[actionId];
      const method = action.methods[0];
      const grant = (method.grants ?? []).find((g) => g.type === "aptitudeXp");
      expect(grant?.type, actionId).toBe("aptitudeXp");
      if (grant?.type !== "aptitudeXp") continue;

      expect(grant.sourceType, actionId).toBe("instruction");
      const lessonRate = (grant.amount * instruction) / method.baseTimeCostSec;
      const studyRate = content.schools[grant.school].studyXpPerLoopSec * dedicatedStudy;

      expect(lessonRate / studyRate, `${actionId} vs solo study`).toBeGreaterThan(5);
    }
  });

  it("actually out-earns study in the engine over the same stretch of loop time", () => {
    const lecture = content.actions.act_lecture_glyphs;
    const lectureSec = effectiveActionTimeSec(
      veteranTestGame().state,
      content,
      lecture,
      lecture.methods[0]
    );

    const studied = veteranTestGame();
    studied.state.flags.school_glyphs_known = true;
    expect(studied.startStudy("glyphs")).toBe(true);
    studied.advanceLoop(lectureSec);

    const taught = veteranTestGame();
    taught.state.flags.school_glyphs_known = true;
    taught.state.loop.currentRegionId = "village_bellhollow";
    taught.state.loop.resources.gold = taught.state.loop.resources.gold.add(20);
    expect(taught.performAction("act_lecture_glyphs")).toBe(true);
    taught.advanceLoop(lectureSec);

    const fromStudy = studied.state.loop.xpGainedThisLoop.glyphs?.toNumber() ?? 0;
    const fromLecture = taught.state.loop.xpGainedThisLoop.glyphs?.toNumber() ?? 0;
    expect(fromStudy).toBeGreaterThan(0);
    expect(fromLecture).toBeGreaterThan(fromStudy * 5);
  });
});
