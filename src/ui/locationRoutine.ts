import { bellhollowErrandRoutines, bramRescueRoutines, locationRoutines } from "../content/locationRoutines";
import type { GameState } from "../model/types";
import { scrollQuests } from "../content/scrollQuests";
import { appointmentScene } from "../content/scrollQuestTypes";

type RoutineState = Pick<GameState, "loop" | "flags">;

/** Project ordinary, observable life from state the player is already in.
 * This is deliberately read-only: no time advancement, dialogue, events,
 * journal or log entries, hidden clocks, or saved visit counters. */
export function locationRoutine({ loop, flags }: RoutineState): string | null {
  if (loop.ended) return null;
  const { currentRegionId, inLoopClockSec, worldState } = loop;

  if (currentRegionId === "orchard_row") {
    return worldState.raid_happened || flags.wore_amulet_once
      ? "A basket lies on its side by the hedge. The apples nobody gathered are already bruising."
      : "A picker taps a ladder against a trunk. Someone in the next row is singing off-key.";
  }

  if (currentRegionId === "bandit_camp") {
    if (worldState.camp_infiltrated !== true) return null;
    const hour = dayHour(inLoopClockSec);
    return hour < 2
      ? "Someone stirs the ashes and hands a tin cup to the next person without looking up."
      : hour < 7
        ? "A boot lies apart from its mate. Someone is stitching up the split sole."
        : "A blanket has been laid over the kettle to keep the warmth in.";
  }

  if (currentRegionId === "village_bellhollow") {
    if (worldState.wounded_traveler === "on_handcart") return bramRescueRoutines.inTransit;
    if (worldState.wounded_traveler === "awake") return bramRescueRoutines.awake;
    if (worldState.wounded_traveler === "in_bed") {
      const lines = [bramRescueRoutines.bedside];
      if (worldState.orm_sack_delivered_this_loop === true) lines.push(bramRescueRoutines.charcoal);
      if (worldState.bram_bell_passage_this_loop === true) lines.push(bramRescueRoutines.bell);
      return lines.join(" ");
    }
    if (worldState.pike_storm_bell_fixed_this_loop === true) return bellhollowErrandRoutines.bell;
    if (worldState.orm_sack_delivered_this_loop === true) return bellhollowErrandRoutines.charcoal;
  }

  if (currentRegionId === "forest_path" && worldState.wounded_traveler === "on_handcart") {
    return bramRescueRoutines.forest;
  }

  const visit = scrollQuests.find(quest => quest.site?.id === currentRegionId);
  // The public routine still happens for older saves which had already earned
  // the final scroll and therefore skipped the former quest-only boundary.
  const scene = visit?.appointment && appointmentScene(visit.appointment, inLoopClockSec);
  if (scene) return scene;

  const routines = locationRoutines[currentRegionId];
  if (!routines) return null;
  const hour = dayHour(inLoopClockSec);
  return routines[hour < 2 ? 0 : hour < 7 ? 1 : 2];
}

function dayHour(seconds: number): number {
  // Same day wrap as the clock on the status bar, independent of loop length.
  return Number.isFinite(seconds) && seconds > 0 ? (seconds / 3600) % 24 : 0;
}
