import { describe, expect, it } from "vitest";
import { skipDialogue, veteranTestGame } from "./helpers";

const gather = "act_scroll_transmutation_gather";
const cut = "act_scroll_transmutation_inspect_fracture";
const trial = "act_scroll_transmutation_trial";
const reward = "act_scroll_transmutation_reward";

describe("Transmutation at the quarry assay slab", () => {
  it("remembers the damaged cut, but needs a fresh fracture and the scroll to earn usable practice", () => {
    const g = veteranTestGame();
    g.state.flags.bandit_wall_cleared = true;
    const finish = (id: string, method?: string) => {
      expect(g.performAction(id, method)).toBe(true);
      g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
      skipDialogue(g);
    };
    const reset = () => { g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g); };
    const rock = () => g.state.loop.resources.scroll_transmutation_supply.toNumber();
    const aptitude = g.state.persistent.aptitude.transmutation;
    g.state.loop.currentRegionId = "village_bellhollow";
    finish("act_scroll_transmutation_intro");
    g.state.loop.currentRegionId = "slate_quarry";
    finish("act_scroll_transmutation_observe");
    reset();
    finish(gather);
    g.state.loop.currentRegionId = "slate_quarry";
    expect(g.performAction(trial)).toBe(false);
    finish(cut, "m_scroll_transmutation_cut_face");
    expect(rock()).toBe(0);
    expect(aptitude.xp.eq(0)).toBe(true);
    expect(g.state.flags.school_transmutation_known).not.toBe(true);
    expect(g.state.persistent.journal.topics).toContain("topic_scroll_transmutation_wrong_approach");
    expect(g.performAction(trial)).toBe(false);
    reset();
    expect(g.state.persistent.journal.topics).toContain("topic_scroll_transmutation_wrong_approach");
    expect(rock()).toBe(0);
    finish(gather);
    g.state.loop.currentRegionId = "slate_quarry";
    expect(g.performAction(cut, "m_scroll_transmutation_cut_face")).toBe(false);
    finish(cut, "m_scroll_transmutation_cut_across");
    expect(rock()).toBe(1);
    expect(g.state.persistent.journal.topics).toContain("topic_scroll_transmutation_fracture");
    expect(aptitude.xp.eq(0)).toBe(true);
    finish(trial);
    expect(rock()).toBe(0);
    expect(g.state.flags.school_transmutation_known).toBe(true);
    expect(aptitude.xp.gt(0)).toBe(true);
    expect(aptitude.level).toBe(0);
    expect(g.performAction(trial)).toBe(false);
    expect(g.performAction(reward)).toBe(false);

    reset();
    expect(g.startStudy("transmutation")).toBe(true);
    g.advanceLoop(2700); skipDialogue(g); g.stopStudy();
    expect(aptitude.level).toBe(1);
    reset();
    finish(gather);
    g.state.loop.currentRegionId = "slate_quarry";
    expect(g.performAction(reward)).toBe(false);
    finish(cut, "m_scroll_transmutation_cut_across");
    finish(reward);
    expect(rock()).toBe(0);
    expect(g.state.flags.magic_transmutation_tier_2_known).toBe(true);
    expect(g.performAction(reward)).toBe(false);
  });

  it("consumes the prepared fracture when a live working begins", () => {
    const g = veteranTestGame();
    g.state.flags.scroll_transmutation_observed = true;
    for (let i = 0; i < 2; i++) {
      expect(g.performAction(gather)).toBe(true);
      g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    }
    g.state.loop.currentRegionId = "slate_quarry";
    expect(g.performAction(cut, "m_scroll_transmutation_cut_across")).toBe(true);
    g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
    expect(g.performAction(trial)).toBe(true);
    g.cancelTask();
    expect(g.state.loop.resources.scroll_transmutation_supply.eq(1)).toBe(true);
    expect(g.performAction(trial)).toBe(false);
    expect(g.performAction(cut, "m_scroll_transmutation_cut_across")).toBe(true);
  });
});
