import { regionKnown, regionUnlocked } from "../engine/LoopManager";
import type { ContentIndex } from "../model/content";
import type { GameState } from "../model/types";

/** A map preview, not a travel plan. Pick a route with the fewest mapped legs.
 * Only current knowledge and current access count, and each leg still needs
 * its own travel action; intervening encounters can change what is possible. */
export function findKnownRoute(state: GameState, content: ContentIndex, toId: string): string[] {
  const fromId = state.loop.currentRegionId;
  if (fromId === toId) return [];
  const seen = new Set([fromId]);
  const queue: { id: string; path: string[] }[] = [{ id: fromId, path: [] }];
  for (const { id, path } of queue) {
    for (const edge of content.regions[id]?.travelEdges ?? []) {
      const next = edge.toRegionId;
      if (seen.has(next) || !regionKnown(state, content, next) || !regionUnlocked(state, content, next)) continue;
      seen.add(next);
      const nextPath = [...path, next];
      if (next === toId) return nextPath;
      queue.push({ id: next, path: nextPath });
    }
  }
  return [];
}
