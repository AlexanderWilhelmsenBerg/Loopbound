import type { ActiveTask, BladeStyle } from "../model/types";
import manifest from "./art/player/clips.json";
import clothes from "./art/player/clothes.png";
import sleeves from "./art/player/sleeves.png";
import amulet from "./art/player/amulet.png";
import kestrel from "./art/player/kestrel.png";
import wren from "./art/player/wren.png";
import sword from "./art/player/sword.png";
import bow from "./art/player/bow.png";
import spells from "./art/player/spells.png";

export const { size, columns, rows, clips } = manifest;
export type Pose = keyof typeof clips;
export type Gender = "boy" | "girl";
type Outfit = "pine" | "moss" | "river" | "dusk" | "night" | "frost";
type Weapon = BladeStyle | "practice" | "bow";
type Spell = "evocation" | "fusion" | "life" | "glyphwork" | "transmutation";

export interface Appearance {
  gender: Gender;
  age: number;
  outfit: Outfit;
  amulet: boolean;
  weapon?: Weapon;
  spell?: Spell;
}

const magic: Record<string, Spell | undefined> = {
  spellcast_evocation: "evocation",
  spellcast_life: "life",
  spellcast_fusion: "fusion",
  spellcast_transmutation: "transmutation",
  puzzle_glyphwork: "glyphwork",
};

export function playerMotion(
  task: Pick<ActiveTask, "id" | "animationCategory"> | null,
  armed: boolean,
  chasing: boolean,
  summary?: string,
  eating = false,
  blade: BladeStyle = "steel",
): { pose: Pose; weapon?: Weapon; spell?: Spell } {
  if (summary) return { pose: summary === "death" || summary === "doom_clock_expired" ? "death" : "victory" };
  if (eating || task?.id.startsWith("act_taste_") || task?.id === "act_identify_sema_inkcap") return { pose: "eat" };
  const category = task?.animationCategory ?? "idle";
  const spell = magic[category];
  if (spell) return { pose: "cast", spell };
  switch (category) {
    case "travel_walk":
      return { pose: chasing ? "run" : "walk" };
    case "travel_run":
      return { pose: "run" };
    case "train_footwork":
    case "explore":
      return { pose: "walk" };
    case "combat_ranged":
      return { pose: "bow", weapon: "bow" };
    case "train_swordsmanship":
      return { pose: "sword", weapon: "practice" };
    case "combat_melee":
      return { pose: "sword", weapon: armed ? blade : undefined };
    case "idle":
      return armed ? { pose: "armed", weapon: blade } : { pose: "idle" };
    default:
      return { pose: "work" };
  }
}

export function wardrobe(gender: Gender, totalLoops: number) {
  const age = totalLoops >= 100 ? 4 : totalLoops >= 50 ? 3 : totalLoops >= 20 ? 2 : totalLoops >= 8 ? 1 : 0;
  const outfits: Outfit[] = [gender === "girl" ? "moss" : "pine", "river", "dusk", "night", "frost"];
  return { age, outfit: outfits[age], gender };
}

// Draw order matters. The near sleeve and hand cover the weapon's grip.
// Each variant occupies an entire grid of poses at the same registration.
export function playerLayers(look: Appearance, stowed = false) {
  const { gender, age, outfit, weapon, spell } = look;
  const garment = manifest.outfits.indexOf(outfit);
  const layers = [
    { slot: "clothes", url: clothes, variant: garment, count: manifest.outfits.length },
    { slot: "head", url: gender === "girl" ? wren : kestrel, variant: age, count: 5 },
  ];
  if (look.amulet) layers.push({ slot: "amulet", url: amulet, variant: 0, count: 1 });
  if (weapon) {
    const layer = weapon === "bow" ? { slot: "weapon", url: bow, variant: 0, count: 1 } : bladeLayer(weapon);
    if (stowed) layers.unshift(layer);
    else layers.push(layer);
  }
  layers.push({ slot: "sleeves", url: sleeves, variant: garment, count: manifest.outfits.length });
  if (spell)
    layers.push({ slot: "spell", url: spells, variant: manifest.spells.indexOf(spell), count: manifest.spells.length });
  return layers;
}

export function sourceCell(frame: number, variant: number) {
  return { x: (frame % columns) * size, y: (Math.floor(frame / columns) + variant * rows) * size };
}

export function bladeLayer(weapon: Exclude<Weapon, "bow">) {
  return { slot: "weapon", url: sword, variant: manifest.weapons.indexOf(weapon), count: manifest.weapons.length };
}

export const bladeNames: Record<BladeStyle, string> = {
  steel: "Scavenged sword",
  shortSword: "Short sword",
  knife: "Knife",
  bastardSword: "Bastard sword",
  longKatana: "Long katana",
  darkBastardSword: "Dark bastard sword",
};

export function clipDuration(pose: Pose) {
  return clips[pose].times.reduce((sum, ms) => sum + ms, 0);
}

// Real time only. Re-enter the breathing loop between one-shot gestures.
const firstGestureMs = 12_000;
const pauseMs = 18_000;
export function idleGestureAt(gender: Gender, elapsed: number): { gesture?: Pose; delay: number } {
  if (elapsed < firstGestureMs) return { delay: firstGestureMs - elapsed };
  const personal = gender === "girl" ? "kiss" : "hair";
  const first = clipDuration(personal);
  const second = clipDuration("frustrated");
  const phase = (elapsed - firstGestureMs) % (first + second + 2 * pauseMs);
  if (phase < first) return { gesture: personal, delay: first - phase } as const;
  const afterFirst = phase - first;
  if (afterFirst < pauseMs) return { delay: pauseMs - afterFirst };
  const next = afterFirst - pauseMs;
  if (next < second) return { gesture: "frustrated", delay: second - next } as const;
  return { delay: second + pauseMs - next };
}
