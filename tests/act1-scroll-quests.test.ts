import { describe, expect, it } from "vitest";
import { D } from "../src/engine/num";
import { skipDialogue, veteranTestGame } from "./helpers";

function finish(g: ReturnType<typeof veteranTestGame>, action: string, method?: string) {
  expect(g.performAction(action, method)).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
  skipDialogue(g);
}

describe("field scrolls", () => {
  it("spends a wrong attempt and teaches which current to follow without awarding a scroll", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "witch_clearing";
    g.state.flags.scroll_life_lead = true;
    g.state.flags.scroll_life_observed = true;
    g.state.loop.resources.scroll_life_supply = D(1);
    finish(g, "act_scroll_life_trial", "m_scroll_life_try_alternative");
    expect(g.state.persistent.journal.topics).toContain("topic_scroll_life_wrong_approach");
    expect(g.state.persistent.journal.topics).not.toContain("topic_scroll_life_trial");
    expect(g.state.flags.magic_life_foundation_known).not.toBe(true);
    expect(g.state.loop.resources.scroll_life_supply.eq(0)).toBe(true);
    expect(g.performAction("act_scroll_life_trial")).toBe(false);
    g.voluntaryReset(); g.beginNextLoop(); skipDialogue(g);
    expect(g.state.persistent.journal.topics).toContain("topic_scroll_life_wrong_approach");
    expect(g.state.loop.worldState.scroll_life_spent_this_loop).not.toBe(true);
    expect(g.state.loop.resources.scroll_life_supply.eq(0)).toBe(true);
  });

  it("closes the witch's working window during an attempt without awarding the formula", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "witch_clearing";
    g.state.flags.scroll_life_lead = true;
    g.state.flags.scroll_life_observed = true;
    g.state.loop.resources.scroll_life_supply = D(1);
    g.state.loop.inLoopClockSec = 2.5 * 3600;
    g.state.loop.doomClock.elapsedSec = 2.5 * 3600;
    expect(g.performAction("act_scroll_life_trial", "m_scroll_life_trial")).toBe(true);
    g.advanceLoop(2700);
    expect(g.state.loop.worldState.scroll_life_closed_this_loop).toBe(true);
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.flags.magic_life_foundation_known).not.toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain("topic_scroll_life_trial");
  });
});
