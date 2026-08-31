import { Game } from "../src/engine/Game";
import { LoopboundGame } from "../src/engine/LoopboundGame";
import { createLoopState } from "../src/engine/LoopManager";
import { loadContent } from "../src/content";
import { applyFrameworkMetadata } from "../src/content/editableContent";

/** A LoopboundGame with fresh state and no timer/storage — tests drive the clock
 * directly while exercising the exact repository JSON/framework used by the app. */
export function newTestGame(): LoopboundGame {
  const g = new LoopboundGame(applyFrameworkMetadata(loadContent()));
  g.state = g.freshState();
  return g;
}

export function veteranTestGame(gender: "boy" | "girl" = "boy"): LoopboundGame {
  const g = newTestGame();
  g.state.meta.protagonistGender = gender;
  g.state.flags["wore_amulet_once"] = true;
  g.state.loop = createLoopState(g.state, g.content, 2);
  return g;
}

export function skipDialogue(g: Game): void {
  let guard = 0;
  while (g.activeDialogue && guard++ < 50) {
    g.advanceDialogue(0);
  }
}
