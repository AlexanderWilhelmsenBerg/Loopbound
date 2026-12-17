import { scrollQuests } from "../../content/scrollQuests";
import { appointmentScene, appointmentStage } from "../../content/scrollQuestTypes";
import { campWatchForecast } from "../../engine/campWatch";
import { loopStateValue } from "../../engine/deadlines";
import { revealedMilestones } from "../../engine/modifiers";
import type { ContentIndex } from "../../model/content";
import type { GameState } from "../../model/types";
import { routineActor } from "../locationRoutine";
import layouts from "./areaLayouts.json";

interface Feature { when?: string }
export interface AreaLayout {
  title: string;
  columns: number;
  terrain: string;
  hero: number[];
  trees: number[][];
  resident?: number[];
  trails: { when: string; d: string }[];
  props: (Feature & { art: string; x: number; y: number; size?: number; painted?: boolean })[];
  stops: (Feature & { id: string; name: string; x: number; y: number; actions?: string[]; note?: string | null })[];
}

export const areaLayouts: Readonly<Record<string, AreaLayout>> = layouts;

export function mapDiscoveries(state: GameState, content: ContentIndex, region: string) {
  const known = new Map(revealedMilestones(state, content, region).map(place => [place.id, place.hint]));
  for (const place of content.regions[region]?.exploration?.milestones ?? []) {
    if (state.persistent.journal.topics.includes(place.id)) known.set(place.id, place.hint);
  }
  return known;
}

// Only facts observable here may change the picture. A remembered landmark
// never supplies evidence of what happened there in the current loop.
export function areaScene(state: GameState, content: ContentIndex) {
  const { flags, loop } = state;
  const { currentRegionId: region, worldState: world } = loop;
  const layout = areaLayouts[region];
  if (!layout || loop.ended) return;
  const discoveries = mapDiscoveries(state, content, region);
  const seen = new Set(discoveries.keys());
  const actor = routineActor(state);
  const notes: Record<string, string> = {};

  if (region === "forest_path") {
    const traveler = loopStateValue(state, content, "wounded_traveler");
    if (flags.bram_shelter_known || world.bram_found_this_loop) seen.add("descent");
    if (flags.wild_silverstitch_known) seen.add("herb");
    if (traveler !== "on_handcart" && !world.orm_shelf_closed_this_loop) seen.add("cart");
    if (actor === "bess_orm") {
      seen.add("sack");
      notes.bend = "Bess is up on the shelf. The sack is still dry.";
    }
    if (world.bram_bess_help_this_loop && !seen.has("descent")) {
      notes.roots = "Bess said to start at the cloth and follow the slide beneath it.";
    }
    if (world.bram_found_this_loop) {
      if (traveler === "bleeding" || traveler === "bandaged" || traveler === "dead") {
        seen.add("prone");
        notes.yew = traveler === "dead" ? "I was too late. From here I can see the snag above me. Next time I can come straight down."
          : traveler === "bandaged" ? "The binding holds. He still needs a ride out."
          : "He’s breathing. Blood is soaking through his coat.";
      } else {
        notes.yew = "The grass is flattened where we lifted him.";
      }
    }
  }

  if (region === "bandit_camp") {
    const watch = campWatchForecast(state);
    if (world.camp_infiltrated) seen.add("inside");
    if (watch || seen.has("inside")) seen.add("supply");
    if (watch) {
      notes.supply = watch + " I have to be clear before the next pair arrive.";
      seen.add("watch");
    }
  }

  if (region === "wizard_tower_outer" && world.gate_open === true) {
    notes.gate = "The writing has faded. The way inside stands open.";
  }

  const appointment = scrollQuests.find(quest => quest.site?.id === region)?.appointment;
  if (appointment) {
    const stage = appointmentStage(appointment, loop.inLoopClockSec);
    const note = appointmentScene(appointment, loop.inLoopClockSec);
    if (region === "witch_clearing") {
      seen.add(stage === "closed" ? "released" : "penned");
      if (note) notes.pen = note;
      if (stage === "closed") notes.hut = "The witch is folding the binding back into her cloth.";
    }
    if (region === "ridge_beacon") {
      seen.add(stage === "closed" ? "road" : "post");
      if (note) notes.lamp = note;
    }
    if (region === "bell_relay") {
      if (stage === "open") seen.add("tied");
      seen.add(stage === "closed" ? "shut" : "uncovered");
      notes.landing = stage === "open" ? "His oar lies across the boat. He can see both bells from here."
        : stage === "closed" ? "The oar and the boat are gone. The jetty is clear for the return crossings."
        : "There’s a wet line on the post where the boat was tied. The ferryman is still on the water.";
      if (stage === "closed") notes.hood = "The hood has been fastened down for the return crossings.";
    }
  }

  if (!flags.wore_amulet_once) {
    if (region === "orchard_row") {
      seen.add(world.raid_happened ? "raid" : "beforeRaid");
      if (world.raid_happened) notes.row = "The apples are scattered. The riders went through the hedge.";
    }
    if (region === "creek_ford" && world.trail_found) {
      seen.add("read");
      notes.bank = "The tracks only looked lost. One rider came out upstream.";
    }
    if (region === "fallen_oak" && world.amulet_drop_seen) seen.add("drop");
  }

  const visible = ({ when }: Feature) => !when || seen.has(when);
  const stops = layout.stops.filter(visible).map(stop => {
    if (stop.note) notes[stop.id] ??= stop.note;
    return { ...stop, poi: stop.when?.startsWith("poi_") ? stop.when : undefined };
  });
  return { layout, discoveries, seen, actor, notes, stops, visible };
}
