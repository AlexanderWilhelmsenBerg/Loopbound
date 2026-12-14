import { expect, it } from "vitest";
import { createLoopState } from "../src/engine/LoopManager";
import { serializeGameState } from "../src/engine/serialize";
import { newTestGame, veteranTestGame } from "./helpers";

it.each([
  ["action", "act_continue_sword_training_with_serah", undefined],
  ["action", "act_fight_bandit_sentry", "removed_sword_method"],
  ["travel", "removed_region", undefined],
  ["study", "removed_school", undefined],
] as const)("stops a missing %s task before the rescue clock can advance", async (kind, id, methodId) => {
  const prior = veteranTestGame();
  prior.state.meta.pacingPreset = "shortClock";
  prior.state.loop = createLoopState(prior.state, prior.content, 2);
  prior.state.loop.inLoopClockSec = prior.state.loop.doomClock.elapsedSec = 4 * 3600 + 55 * 60;
  prior.state.meta.lastSeenAt = Date.now() - 60_000;
  prior.state.persistent.progress.pr_course_work = 300;
  prior.state.loop.activeTask = {
    kind, id, methodId, label: "Previous activity", totalLoopSec: 3600, remainingLoopSec: 3300, animationCategory: "",
  };

  let saved = serializeGameState(prior.state);
  const stable = newTestGame();
  // The integrated game includes Serah. Model the older target that lacks her ongoing course.
  if (kind === "action" && methodId === undefined) delete stable.content.actions[id];
  await stable.init({
    name: "memory",
    load: async () => saved,
    save: async (_key, value) => { saved = value; },
    clear: async () => { saved = ""; },
  });
  expect(stable.state.loop.activeTask).toBeNull();
  stable.advanceLoop(600);
  expect(stable.state.loop.inLoopClockSec).toBe(4 * 3600 + 55 * 60);
  expect(stable.state.persistent.progress.pr_course_work).toBe(300);
  expect(stable.state.loop.resolvedBoundaries).not.toContain("evt_terminal_coupling_deadline");
  expect(JSON.parse(saved).loop.activeTask).toBeNull();
});
