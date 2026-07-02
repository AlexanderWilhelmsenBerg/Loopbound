import { Game } from "../src/engine/Game";
import { loadContent } from "../src/content";

/** A Game with fresh state and no timer/storage — tests drive the clock by
 *  calling advanceLoop() directly. */
export function newTestGame(): Game {
  const g = new Game(loadContent());
  g.state = g.freshState();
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
