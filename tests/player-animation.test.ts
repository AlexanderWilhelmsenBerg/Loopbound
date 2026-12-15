import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  bladeLayer,
  clipDuration,
  idleGestureAt,
  clips,
  columns,
  playerLayers,
  playerMotion,
  rows,
  size,
  sourceCell,
  wardrobe,
} from "../src/ui/playerAnimation";
import { BLADE_STYLES } from "../src/model/types";
import { deserializeGameState, serializeGameState } from "../src/engine/serialize";
import { newTestGame } from "./helpers";
import manifest from "../src/ui/art/player/clips.json";

const motion = (animationCategory: string, armed = false, chasing = false) =>
  playerMotion({ id: "example", animationCategory }, armed, chasing);

describe("right-facing player sprites", () => {
  it("alternates one-shots and breathing without using the simulation clock", () => {
    for (const [gender, gesture] of [
      ["girl", "kiss"],
      ["boy", "hair"],
    ] as const) {
      const firstEnd = 12000 + clipDuration(gesture);
      const secondStart = firstEnd + 18000;
      const secondEnd = secondStart + clipDuration("frustrated");
      expect(idleGestureAt(gender, 11999)).toEqual({ delay: 1 });
      expect(idleGestureAt(gender, 12000).gesture).toBe(gesture);
      expect(idleGestureAt(gender, firstEnd)).toEqual({ delay: 18000 });
      expect(idleGestureAt(gender, secondStart).gesture).toBe("frustrated");
      expect(idleGestureAt(gender, secondEnd)).toEqual({ delay: 18000 });
      expect(idleGestureAt(gender, secondEnd + 18000).gesture).toBe(gesture);
    }
  });

  it("keeps the blade choice cosmetic and repairs missing or unknown styles", () => {
    const raw = JSON.parse(serializeGameState(newTestGame().state));
    for (const invalid of [undefined, "practice", "__proto__", {}, null]) {
      raw.settings.bladeStyle = invalid;
      expect(deserializeGameState(JSON.stringify(raw)).settings.bladeStyle).toBe("steel");
    }
    expect(new Set(BLADE_STYLES.map((style) => bladeLayer(style).variant)).size).toBe(BLADE_STYLES.length);
    for (const style of BLADE_STYLES) {
      raw.settings.bladeStyle = style;
      const restored = deserializeGameState(JSON.stringify(raw));
      expect(restored.settings.bladeStyle).toBe(style);
      expect(bladeLayer(style).variant).toBeGreaterThanOrEqual(0);
      for (const category of ["idle", "combat_melee", "train_swordsmanship"]) {
        const task = { id: "example", animationCategory: category };
        const show = (armed: boolean) => playerMotion(task, armed, false, undefined, false, style).weapon;
        expect(show(true)).toBe(category === "train_swordsmanship" ? "practice" : style);
        expect(show(false)).toBe(category === "train_swordsmanship" ? "practice" : undefined);
      }
      const stowed = playerLayers({ ...wardrobe("boy", 0), amulet: true, weapon: style }, true);
      expect(stowed[0]).toEqual(bladeLayer(style));
    }
  });

  it("distinguishes travel, the first chase, drill equipment and actual possession", () => {
    expect(motion("explore").pose).toBe("walk");
    expect(motion("travel_walk").pose).toBe("walk");
    expect(motion("travel_walk", false, true).pose).toBe("run");
    expect(motion("travel_run").pose).toBe("run");
    expect(motion("idle")).toEqual({ pose: "idle" });
    expect(motion("idle", true)).toEqual({ pose: "armed", weapon: "steel" });
    expect(motion("combat_melee", true)).toEqual({ pose: "sword", weapon: "steel" });
    expect(motion("combat_melee").weapon).toBeUndefined();
    expect(motion("train_swordsmanship", true)).toEqual({ pose: "sword", weapon: "practice" });
    expect(motion("combat_ranged")).toEqual({ pose: "bow", weapon: "bow" });
  });

  it("preserves tasting, snacks and summary poses", () => {
    expect(playerMotion({ id: "act_taste_cap", animationCategory: "gather" }, false, false).pose).toBe("eat");
    expect(playerMotion(null, true, false, undefined, true).pose).toBe("eat");
    expect(playerMotion(null, true, false, "death", true).pose).toBe("death");
    expect(playerMotion(null, true, false, "doom_clock_expired").pose).toBe("death");
    expect(playerMotion(null, false, false, "rescue").pose).toBe("victory");
  });

  it("allows matching clothes, weapons and magic to change independently", () => {
    const base = { ...wardrobe("girl", 0), amulet: true };
    const layers = playerLayers({ ...base, ...motion("combat_melee", true) });
    expect(layers.map((layer) => layer.slot)).toEqual(["clothes", "head", "amulet", "weapon", "sleeves"]);
    const changed = playerLayers({ ...base, outfit: "pine", weapon: "practice" });
    expect(changed[1]).toEqual(layers[1]);
    expect(changed[3].variant).not.toBe(layers[3].variant);
    expect(changed[0].variant).not.toBe(layers[0].variant);
    expect(changed[4].variant).toBe(changed[0].variant);
    expect(playerLayers({ ...base, amulet: false }).map((l) => l.slot)).not.toContain("amulet");
    for (const [i, school] of manifest.spells.entries()) {
      const cast = motion(school === "glyphwork" ? "puzzle_glyphwork" : "spellcast_" + school, true);
      expect(cast).toEqual({ pose: "cast", spell: school });
      const stack = playerLayers({ ...base, ...cast });
      expect(stack[stack.length - 1]).toMatchObject({ slot: "spell", variant: i });
      expect(stack.some((l) => l.slot === "weapon")).toBe(false);
    }
  });

  it("keeps all frames and loop palettes inside the checked-in sheets", () => {
    let end = 0;
    for (const { start, times, still } of Object.values(clips)) {
      expect(start).toBe(end);
      expect(still).toBeGreaterThanOrEqual(0);
      expect(still).toBeLessThan(times.length);
      if (times.length > 1) expect(times.every((t) => t > 0)).toBe(true);
      end += times.length;
    }
    expect(sourceCell(end - 1, 0).y + size).toBe(size * rows);
    for (const gender of ["girl", "boy"] as const) {
      [0, 8, 20, 50, 100].forEach((loops, age) => {
        const look = wardrobe(gender, loops);
        expect(look.age).toBe(age);
        for (const layer of playerLayers({ ...look, amulet: true })) {
          expect(layer.variant).toBeGreaterThanOrEqual(0);
          expect(layer.variant).toBeLessThan(layer.count);
        }
      });
    }
    for (const [name, count] of Object.entries({
      clothes: manifest.outfits.length,
      sleeves: manifest.outfits.length,
      amulet: 1,
      wren: 5,
      kestrel: 5,
      bow: 1,
      spells: manifest.spells.length,
      sword: manifest.weapons.length,
    })) {
      const png = readFileSync("src/ui/art/player/" + name + ".png");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([columns * size, rows * size * count]);
    }
  });
});
