import { describe, expect, it } from "vitest";
import { loopStateValue } from "../src/engine/deadlines";
import { effectiveActionTimeSec } from "../src/engine/modifiers";
import { D } from "../src/engine/num";
import { skipDialogue, veteranTestGame } from "./helpers";

const find = "act_find_bram_shelter";
const bind = "act_bind_bram_wound";
const carry = "act_help_bram_to_handcart";
const visit = "act_visit_bram_at_maren";
const speak = "act_speak_with_bram_after_rest";
const cutoff = 6 * 3600;
const dayTwo = 24 * 3600;

function fixture() {
  const g = veteranTestGame();
  g.state.flags.bandit_wall_cleared = true;
  g.state.loop.worldState.path_open = true;
  return g;
}

type Game = ReturnType<typeof fixture>;

function finish(g: Game, id: string, method?: string) {
  expect(g.performAction(id, method)).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
}

function walk(g: Game, region: string) {
  expect(g.travelTo(region)).toBe(true);
  g.advanceLoop(g.state.loop.activeTask!.remainingLoopSec);
  expect(g.state.loop.currentRegionId).toBe(region);
  skipDialogue(g);
}

function setClock(g: Game, sec: number) {
  g.state.loop.inLoopClockSec = g.state.loop.doomClock.elapsedSec = sec;
}

const bram = (g: Game) => loopStateValue(g.state, g.content, "wounded_traveler");

describe("Wounded traveler in Act I", () => {
  it("keeps the death private until a search finds his body and remembers the shortcut", () => {
    const g = fixture();
    walk(g, "village_bellhollow");
    expect(g.performAction(find)).toBe(false);
    expect(g.performAction(visit)).toBe(false);
    setClock(g, cutoff - 1);
    expect(g.performAction("act_listen_gossip")).toBe(true);
    g.advanceLoop(1);
    expect(bram(g)).toBe("dead");
    expect(g.activeDialogue).toBeNull();
    expect(g.state.loop.log.some(entry => /bram|traveler/i.test(JSON.stringify(entry)))).toBe(false);
    expect(g.state.persistent.journal.topics).not.toContain("topic_bram_aftermath");
    g.cancelTask();

    walk(g, "forest_path");
    expect(g.performAction(bind)).toBe(false);
    finish(g, find, "m_follow_bram_drag");
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_aftermath");
    expect(g.state.persistent.journal.topics).toContain("topic_bram_aftermath");
    expect(g.state.persistent.journal.topics).not.toContain("topic_bram_courier");
    skipDialogue(g);

    g.voluntaryReset();
    g.beginNextLoop();
    skipDialogue(g);
    expect(bram(g)).toBe("bleeding");
    walk(g, "forest_path");
    expect(g.performAction(find, "m_follow_bram_drag")).toBe(false);
    expect(g.performAction(find, "m_return_to_bram_shelter")).toBe(true);
    expect(g.state.loop.activeTask?.remainingLoopSec).toBe(120);
    g.advanceLoop(120);
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_found");
    expect(g.state.persistent.journal.topics).toContain("topic_bram_wound");
  });

  it("gets him to Maren through a physical handcart trip and opens his hook only on day two", () => {
    const g = fixture();
    walk(g, "forest_path");
    expect(g.visibleActions().find(action => action.id === find)?.displayName).toBe("Look below the Forest Path");
    expect(g.performAction(bind)).toBe(false);
    finish(g, find);
    skipDialogue(g);
    expect(g.performAction(carry)).toBe(false);
    finish(g, bind, "m_bind_bram_with_sash");
    expect(bram(g)).toBe("bandaged");
    finish(g, carry);
    expect(bram(g)).toBe("on_handcart");
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_handcart");
    skipDialogue(g);

    const restored = fixture();
    expect(restored.importSave(g.exportSave())).toBe(true);
    expect(bram(restored)).toBe("on_handcart");
    expect(restored.performAction("act_explore_forest_path")).toBe(true);
    restored.advanceLoop(1199);
    expect(bram(restored)).toBe("on_handcart");
    restored.advanceLoop(1);
    expect(bram(restored)).toBe("in_bed");
    restored.cancelTask();
    walk(restored, "village_bellhollow");
    finish(restored, visit);
    expect(restored.activeDialogue?.def.id).toBe("dlg_bram_in_bed");
    skipDialogue(restored);
    expect(restored.performAction(speak)).toBe(false);
    expect(restored.state.persistent.journal.topics).not.toContain("topic_bram_courier");

    setClock(restored, dayTwo - 1);
    expect(restored.performAction("act_listen_gossip")).toBe(true);
    restored.advanceLoop(1);
    restored.cancelTask();
    expect(bram(restored)).toBe("awake");
    finish(restored, speak);
    expect(restored.activeDialogue?.def.id).toBe("dlg_bram_after_rest");
    expect(restored.state.persistent.journal.topics).toContain("topic_bram_courier");
    expect(restored.state.loop.doomClock.totalDurationSec).toBe(48 * 3600);
  });

  it("spends a real dressing and a cart that finishes on the sixth bell is too late", () => {
    const g = fixture();
    g.state.flags.trail_dressing_recipe_known = true;
    walk(g, "forest_path");
    finish(g, find);
    skipDialogue(g);
    expect(g.performAction(bind, "m_bind_bram_with_dressing")).toBe(false);
    g.state.loop.resources.trail_dressing = D(1);
    finish(g, bind, "m_bind_bram_with_dressing");
    expect(g.state.loop.resources.trail_dressing.eq(0)).toBe(true);

    const action = g.content.actions[carry];
    const duration = effectiveActionTimeSec(g.state, g.content, action, action.methods[0]);
    setClock(g, cutoff - duration);
    finish(g, carry);
    expect(bram(g)).toBe("dead");
    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.log.some(entry => /Bram goes still/.test(JSON.stringify(entry)))).toBe(true);
    expect(g.state.persistent.journal.topics).not.toContain("topic_bram_aftermath");
    finish(g, find, "m_return_to_bram_shelter");
    expect(g.activeDialogue?.def.id).toBe("dlg_bram_aftermath");
  });

  it("reconciles an older save after the sixth bell without inventing a discovery", () => {
    const g = fixture();
    delete g.state.loop.worldState.wounded_traveler;
    setClock(g, cutoff + 30);
    expect(g.importSave(g.exportSave())).toBe(true);
    expect(bram(g)).toBe("dead");
    expect(g.state.flags.bram_shelter_known).toBeUndefined();
    expect(g.state.persistent.journal.topics).not.toContain("topic_bram_aftermath");
    expect(g.activeDialogue).toBeNull();
  });
});
