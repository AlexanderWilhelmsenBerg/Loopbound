import { bessAtShelf, bellhollowErrandRoutines, bramRescueRoutines, locationRoutines, pollMillScenes } from "../content/locationRoutines";
import type { GameState } from "../model/types";
import { scrollQuests } from "../content/scrollQuests";
import type { CastId } from "./cast";
import { appointmentScene, appointmentStage, reopensToday } from "../content/scrollQuestTypes";

type RoutineState = Pick<GameState, "loop" | "flags">;

function waitingAtShelf({ flags, loop: { worldState } }: RoutineState) {
  return flags.orm_alder_shelf_known && !worldState.orm_shelf_closed_this_loop &&
    !worldState.orm_sack_collected_this_loop && worldState.wounded_traveler !== "on_handcart";
}

export function routineActor(state: RoutineState): CastId | undefined {
  const { currentRegionId, inLoopClockSec, ended } = state.loop;
  if (ended) return;
  switch (currentRegionId) {
    case "forest_path": return waitingAtShelf(state) ? "bess_orm" : undefined;
    case "old_mill": return "apprentice";
    case "slate_quarry": return "assayer";
    case "witch_clearing": return "witch";
    case "bell_relay":
    case "ridge_beacon": {
      const visit = scrollQuests.find(quest => quest.site?.id === currentRegionId)?.appointment;
      if (!visit) return;
      const stage = appointmentStage(visit, inLoopClockSec);
      if (stage === "closed" || (stage === "before" && !reopensToday(visit))) return;
      return currentRegionId === "bell_relay" ? "ferryman" : "watchkeeper";
    }
  }
}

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
    if (worldState.orm_sack_delivered_this_loop === true) {
      return worldState.poll_at_mill === true ? pollMillScenes.working : bellhollowErrandRoutines.charcoal;
    }
  }

  if (currentRegionId === "forest_path" && worldState.wounded_traveler === "on_handcart") {
    return bramRescueRoutines.forest;
  }

  if (currentRegionId === "forest_path" && waitingAtShelf({ loop, flags })) return bessAtShelf;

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
