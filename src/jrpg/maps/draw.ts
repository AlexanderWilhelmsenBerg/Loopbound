import type { Zone } from "../content.ts";
import { WIDTH, HEIGHT } from "../scenery.ts";
import { gorge, courtStreams, spring } from "./water.ts";
import { Brush } from "./brush.ts";
import { ground, verge } from "./land.ts";
import { forest } from "./forest.ts";
import { hollow } from "./hollow.ts";
import { watch } from "./watch.ts";
import { ruins } from "./ruins.ts";

export function drawMap(zone: Zone) {
  const p = new Brush();
  const edge = verge(zone);
  ground(p, zone, edge);
  // Keep the artist's entire walkable strip clear, even where a random
  // outcrop crosses the trail. Props and the bridge go on top of this pass.
  const soil = p.color.slice(),
    grass = p.material.slice();
  forest(p, zone, edge);
  if (zone === "hollow") spring(p);
  if (zone === "watch") gorge(p);
  if (zone === "ruins") courtStreams(p);
  for (let y = 0, i = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++, i++) {
      if (edge(x, y) < -1) {
        p.color[i] = soil[i];
        p.material[i] = grass[i];
      }
    }
  if (zone === "hollow") hollow(p);
  if (zone === "watch") watch(p);
  if (zone === "ruins") ruins(p, edge);
  return p;
}
