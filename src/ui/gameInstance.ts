import { useSyncExternalStore } from "react";
import type { Game } from "../engine/Game";

let instance: Game | null = null;

export function setGame(g: Game): void {
  instance = g;
}

export function game(): Game {
  if (!instance) throw new Error("Game not initialized");
  return instance;
}

/** Re-render the calling component on every engine tick/notify. Views are
 *  small; a ~10Hz re-render of the visible screen is cheap and keeps all
 *  numbers live (Terraformental-style ticking UI). */
export function useGameRev(): number {
  return useSyncExternalStore(
    (cb) => game().subscribe(cb),
    () => game().rev
  );
}
