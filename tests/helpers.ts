import { Game } from "../src/engine/Game";
import { createLoopState } from "../src/engine/LoopManager";
import { loadContent } from "../src/content";

/** A Game with fresh state and no timer/storage — tests drive the clock by
 *  calling advanceLoop() directly. */
export function newTestGame(): Game {
  const g = new Game(loadContent());
  g.state = g.freshState();
  return g;
}

/** A Game positioned as a veteran looper: the prologue is behind it, so the
 *  loop starts in the Hollow at the amulet moment like every loop after the
 *  first. Sets the flag BEFORE building the loop, because the starting region
 *  is chosen from it. */
export function veteranTestGame(gender: "boy" | "girl" = "boy"): Game {
  const g = newTestGame();
  g.state.meta.protagonistGender = gender;
  g.state.flags["wore_amulet_once"] = true;
  g.state.loop = createLoopState(g.state, g.content, 2);
  return g;
}

/** Click through every line/choice of the currently open dialogue (always
 *  picking the first visible choice). */
export function skipDialogue(g: Game): void {
  let guard = 0;
  while (g.activeDialogue && guard++ < 50) {
    g.advanceDialogue(0);
  }
}
