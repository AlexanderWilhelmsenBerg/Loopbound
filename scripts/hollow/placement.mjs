import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import assert from "node:assert/strict";
import { buildings } from "../../art-source/hollow/field/joinery.mjs";
import { courtRoads } from "../../art-source/hollow/field/bell-court.mjs";
import { terraces } from "../../art-source/hollow/field/terraces.mjs";
const dir = process.argv[2];
const json = (path) => JSON.parse(readFileSync(path));
const field = "games/hollow/field/";
const areas = json(field + "areas.json");
const plan = json(field + "places/scenery.json");
const baked = json(dir + "/contacts.json");
const pins = json(field + "workshop/anchors.json");

function contacts([kind, x, y, w, h], paint) {
  // Half-width and half-depth on the ground, independently of the canopy or roof.
  const rect = (u, v, dy = 0, dx = 0) => ({ kind, x: x + dx, y: y + dy, u, v, anchor: [x, y] });
  if (paint) return [rect(w || 8, h * 0.5, -h * 0.5)];
  if (kind.startsWith("crown") || kind.startsWith("tree-")) return [rect(16, 7)];
  if (kind.startsWith("hedge-")) return [rect(Math.ceil(w / 2) + 3, h / 2 + 3.5, -h / 2 + 0.5)];
  if (kind.startsWith("palisade-")) return [rect(w / 2, 6, -3)];
  if (kind.startsWith("booth-")) return [rect(42, 16, -9)];
  switch (kind) {
    case "doorstep":
      return [rect(11, 3)];
    case "net":
      return [rect(37, 3)];
    case "fish-rail":
      return [rect(33, 5)];
    case "reed-basket":
    case "stook":
      return [rect(14, 8)];
    case "hollyhock":
      return [rect(8, 5)];
    case "rope-frame":
      return [rect(23, 10)];
    case "road-cart":
      return [rect(41, 15)];
    case "wheat":
      return [rect(30, 23)];
    case "supper":
      return [rect(30, 12)];
    case "wooden-bench":
      return [rect(37, 15, -5)];
    case "outcrop":
      return [rect(w * 0.45, 10, -5)];
    case "rail":
      return [rect(w / 2 + 4, 6, -2)];
    case "banister":
      return [rect(8, w / 2)];
    case "gate":
      return [rect(22, 20, 0, -108), rect(22, 20, 0, 108)];
    case "wash":
      return [rect(4, 4, 0, -68), rect(4, 4, 0, 68)];
    case "pier":
      return [rect(w / 2, h / 2)];
    case "bollard":
      return [rect(7, 5)];
    case "skiff":
      return [rect(64 * w, 20 * w)];
    case "mooring":
      return [rect(105, 4)];
    case "grey":
    case "bay":
      return [rect(38, 15, -8)];
    case "hitch":
      return [rect(80, 6, -4)];
    case "oak-barrel":
    case "shipping-crate":
      return [rect(w / 2, 11, -9)];
    case "patch":
      return [rect(18, 3)];
    case "lantern-post":
    case "sign":
    case "shield":
    case "inn":
    case "watch":
    case "pennon":
      return [rect(9, 7)];
    default:
      throw Error("Missing placement rule for " + kind);
  }
}

// Distance from the road centreline to an axis-aligned footprint. Outside
// the box a minimum occurs at a segment endpoint or a box corner.
function gap({ x, y, u, v }, [a, b, c, d]) {
  const dx = c - a,
    dy = d - b,
    dd = dx * dx + dy * dy;
  const end = (px, py) => Math.hypot(Math.max(0, Math.abs(px - x) - u), Math.max(0, Math.abs(py - y) - v));
  let best = Math.min(end(a, b), end(c, d));
  if (!dd) return best;
  if (
    x + u >= Math.min(a, c) &&
    x - u <= Math.max(a, c) &&
    y + v >= Math.min(b, d) &&
    y - v <= Math.max(b, d) &&
    Math.abs((x - a) * dy - (y - b) * dx) <= u * Math.abs(dy) + v * Math.abs(dx)
  )
    return 0;
  for (const px of [x - u, x + u])
    for (const py of [y - v, y + v]) {
      const t = ((px - a) * dx + (py - b) * dy) / dd;
      if (t > 0 && t < 1) best = Math.min(best, Math.hypot(px - a - t * dx, py - b - t * dy));
    }
  return best;
}

function lines(roads) {
  return roads.flatMap(([w, ...p]) =>
    Array.from({ length: p.length / 2 - 1 }, (_, i) => [...p.slice(2 * i, 2 * i + 4), w * 0.66]),
  );
}

// A road can end beside a building or narrow between the sides of a gate.
// Keep a central walking lane in those places. Use the full painted width
// and wind margin for vegetation, benches, cargo and wayside furnishings.
const verge =
  /^(crown|tree-|hedge-|stone-rubble|supper|wooden-bench|sign$|lantern-post|stone-planter|wheat|oak-barrel|shipping-crate|grain-sack|produce-crate|bedroll-|target-|garden|sword-steel|shield-round|rope-|axe-|bow-long|spear-long|crossbow-|arrows-)/;
const fixed =
  /^(building-|tent-|watchtower|palisade|carters-ledger|pavilion|campfire|gate|banister|outcrop|bay$|grey$|hitch|patch|wash|booth-)/;
const solid =
  /^(fish-rail|stook|hollyhock|reed-basket|building-|tent-|palisade|crown|tree-|outcrop|wheat|supper|wooden-bench|rail$|sign$|lantern-post|shipping-crate|oak-barrel|booth-|gate|garden|wash|bay$|grey$|hitch|road-cart|rope-frame)/;
const cargo = /^(shipping-crate|oak-barrel|grain-sack|lantern-post|fish-rail|reed-basket)$/;
const within = (r, x, y) => Math.abs(x - r.x) <= r.u && Math.abs(y - r.y) <= r.v;
const touches = (a, b) => Math.abs(a.x - b.x) < a.u + b.u && Math.abs(a.y - b.y) < a.v + b.v;
const pixel = (mask, x, y, c = 0) => mask.data[4 * (Math.round(x) + Math.round(y) * mask.width) + c];

function inLane(r, roads) {
  const structure = fixed.test(r.kind);
  const footprint = structure ? { ...r, u: 0, v: 0 } : r;
  return roads.some((seg) => {
    let limit = Math.min(seg[4], 19);
    if (structure) limit = 16;
    if (r.kind === "rail") limit = 14;
    if (verge.test(r.kind)) limit = seg[4] + (r.kind === "wooden-bench" ? 10 : 0);
    if (
      Math.abs(r.x - (seg[0] + seg[2]) / 2) > r.u + limit + Math.abs(seg[0] - seg[2]) / 2 ||
      Math.abs(r.y - (seg[1] + seg[3]) / 2) > r.v + limit + Math.abs(seg[1] - seg[3]) / 2
    )
      return false;
    return gap(footprint, seg) < limit;
  });
}

function wet(r, mask, decks) {
  for (let y = Math.max(0, Math.ceil(r.y - r.v)); y <= Math.min(mask.height - 1, r.y + r.v); y++)
    for (let x = Math.max(0, Math.ceil(r.x - r.u)); x <= Math.min(mask.width - 1, r.x + r.u); x++)
      if (pixel(mask, x, y, 1) > 178 && !decks.some((d) => within(d, x, y))) return true;
  return false;
}

function violation(r, ctx) {
  const { mask, roads, decks, doors, stairs, walls } = ctx;
  const { kind: k, x, y, u, v } = r;
  if (![x, y, u, v].every(Number.isFinite) || u <= 0 || v < 0) return "invalid footprint";
  // The backdrop forest overdraws the field boundary by one canopy.
  const margin = k.startsWith("crown") ? 200 : 0;
  if (x - u < -margin || x + u >= mask.width + margin || y - v < -margin || y + v >= mask.height + margin)
    return "outside map";
  if (k === "pier") return wet(r, mask, []) ? null : "jetty no longer reaches water";
  if (k === "skiff")
    return pixel(mask, x, y, 1) > 178 && !decks.some((d) => touches(d, r))
      ? null
      : "boat needs an open berth";
  if (k === "net" && (pixel(mask, x, y) > 127 || !decks.some((d) => within(d, x - u, y) && within(d, x + u, y))))
    return "the net needs solid footing between the pier posts";
  if (k === "mooring" || k === "net" || k === "bollard")
    return decks.some((d) => within(d, x, y)) ? null : "missing deck support";
  // Only walls actually carrying a shield may put one above the road.
  if (
    k === "shield-dark-eagle" &&
    walls.some((w) => x >= w.x - w.u && x <= w.x + w.u && y <= w.anchor[1] && y >= w.anchor[1] - 120)
  )
    return null;
  // Matched rails flank the bridge deck. The painted access road turns
  // under the end of a rail, with open water beyond the outer side.
  const bridge =
    k === "rail" &&
    ctx.rails.some(
      (other) =>
        other.x === x &&
        other.u === u &&
        Math.abs(y - other.y) === 88 &&
        pixel(mask, x, (y + other.y) / 2) > 127 &&
        pixel(mask, x, y + Math.sign(y - other.y) * 36, 1) > 178,
    );
  if (!bridge) {
    if (inLane(r, roads)) return "in the travel lane";
    if (k !== "outcrop" && wet(r, mask, cargo.test(k) ? decks : [])) return "unsupported over water";
  }
  if (!k.startsWith("building-") && doors.some((d) => touches(d, r))) return "blocks doorway";
  if (k !== "banister" && stairs.some((s) => touches(s, r))) return "blocks stairs";
  if (solid.test(k) && x >= 0 && x < mask.width && y >= 0 && y < mask.height && pixel(mask, x, y) > 127)
    return "solid object has walkable feet";
  return null;
}

// Exercise rejection using small synthetic footprints, without altering the art.
function rejectionTests() {
  const mask = { width: 300, height: 220, data: Buffer.alloc(300 * 220 * 4) };
  const ctx = {
    mask,
    roads: lines([[25, 0, 50, 299, 50]]),
    decks: [],
    rails: [],
    walls: [],
    doors: [{ x: 170, y: 155, u: 12, v: 15 }],
    stairs: [{ x: 245, y: 165, u: 24, v: 20 }],
  };
  const check = (row, expected) =>
    assert.equal(
      contacts(row, false)
        .map((r) => violation(r, ctx))
        .find(Boolean) ?? null,
      expected,
      row.join(" "),
    );
  check(["sign", 45, 51], "in the travel lane");
  check(["road-cart", 76, 52], "in the travel lane");
  check(["rope-frame", 170, 153], "blocks doorway");
  check(["wooden-bench", 100, 88], "in the travel lane");
  check(["supper", 100, 76], "in the travel lane");
  check(["hedge-crown0", 131, 90, 55, 29], "in the travel lane");
  check(["rail", 198, 165, 88], "blocks doorway");
  check(["wash", 103, 155], "blocks doorway");
  check(["wheat", 244, 161], "blocks stairs");
  check(["skiff", 100, 130, 1], "boat needs an open berth");
  check(["bollard", 99, 120], "missing deck support");
  check(["oak-barrel", 72, 151, 30, 41], null);
  mask.data[4 * (86 + 144 * mask.width) + 1] = 255;
  check(["oak-barrel", 72, 151, 30, 41], "unsupported over water");
  ctx.decks.push({ x: 73, y: 141, u: 30, v: 23 });
  check(["oak-barrel", 72, 151, 30, 41], null);
  check(["hedge-crown0", 68, 158, 40, 19], "unsupported over water");
  mask.data[4 * (111 + 171 * mask.width)] = 255;
  check(["sign", 111, 171], "solid object has walkable feet");
  assert.throws(() => contacts(["new-asset", 10, 10], false), /Missing placement rule/);
}
rejectionTests();

// Sweep the clear width at each field pixel, including the inside of bends.
// A gentle average can hide a cliff, so limit the rise over each short run.
function checkApproach(label, road, mask, heights, radius, maxRise, tracks = [0]) {
  const samples = [];
  for (const [x, y, u, v] of lines([road])) {
    const length = Math.ceil(Math.hypot(u - x, v - y));
    for (let i = 0; i < length; i++) {
      const a = Math.round(x + (u - x) * i / length);
      const b = Math.round(y + (v - y) * i / length);
      for (let dx = -radius; dx <= radius; dx++) {
        const half = Math.floor(Math.sqrt(radius * radius - dx * dx));
        for (let dy = -half; dy <= half; dy++)
          if (pixel(mask, a + dx, b + dy) < 128)
            throw Error(label + " obstructed at " + [a + dx, b + dy]);
      }
      samples.push([a, b]);
    }
  }
  samples.push(road.slice(-2));
  for (const offset of tracks) {
    // Average the heading across the wheelbase to follow the ruts around corners.
    const levels = samples.map(([x, y], i) => {
      const [a, b] = samples[Math.max(0, i - 12)];
      const [u, v] = samples[Math.min(samples.length - 1, i + 12)];
      const scale = offset / Math.hypot(u - a, v - b);
      return pixel(heights, Math.floor((x - scale * (v - b)) / 4), Math.floor((y + scale * (u - a)) / 4));
    });
    for (let i = 24; i < levels.length; i++)
      if (Math.abs(levels[i] - levels[i - 24]) > maxRise)
        throw Error(label + " climbs too sharply near " + samples[i] + " on track " + offset);
    assert(levels.at(-1) - levels[0] >= 30, label + " must reach the upper street");
  }
}

function verifyTown(mask) {
  const relief = PNG.sync.read(readFileSync(field + "places/village_bellhollow-height.png"));
  const { cart, west } = courtRoads(areas.village_bellhollow.roads);
  checkApproach("Bell Court cart road", cart, mask, relief, 16, 6, [-12, 0, 12]);
  checkApproach("West lane", [west[0], ...west.slice(7)], mask, relief, 6, 8);
  assert(Math.abs(pixel(relief, 240, 510) - pixel(relief, 240, 528)) < 3, "West lane must stay below the court");
  const file = readFileSync(field + "places/bellhollow.glb");
  const gltf = JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12)));
  const houses = gltf.nodes.filter((node) => node.mesh != null);
  assert.equal(houses.length, buildings.length);
  for (const [name, x, y, z] of buildings) {
    assert(
      houses.some(
        (n) =>
          gltf.meshes[n.mesh].name === name &&
          Math.abs(n.translation[0] - x) < 0.01 &&
          Math.abs(n.translation[2] * 0.64 - y) < 0.01 &&
          (n.scale || [1, 1, 1]).every((s) => Math.abs(s - z) < 0.001),
      ),
      "Rebuild Bellhollow model at " + [name, x, y],
    );
    assert(pixel(mask, x, y + 20) > 127, "No step outside " + [name, x, y]);
  }
}
const errors = [];
for (const [key, area] of Object.entries(areas)) {
  if (!area.size) continue;
  const town = key === "village_bellhollow";
  const mask = PNG.sync.read(readFileSync(field + "places/" + key + "-mask.png"));
  assert.deepEqual([mask.width, mask.height], area.size, key + " mask dimensions");
  const roads = lines(area.roads);
  const props = [
    ...plan.fields[key].flatMap((row) => contacts(row, false)),
    ...baked[key].flatMap((row) => contacts(row, true)),
  ];
  const decks = props.filter((r) => r.kind === "pier");
  const ctx = {
    mask,
    roads,
    decks,
    rails: props.filter((r) => r.kind === "rail"),
    doors: town ? buildings.map(([, x, y]) => ({ x, y: y + 24, u: 14, v: 18 })) : [],
    stairs: town
      ? terraces.map(([, , x, a, b, w]) => ({ x, y: (a + b) / 2, u: w - 12, v: (b - a) / 2 }))
      : [],
    walls: props.filter((r) => r.kind.startsWith("palisade") || r.kind.startsWith("watchtower")),
  };
  for (const r of props) {
    const why = violation(r, ctx);
    if (why) errors.push(key + " " + r.kind + " at " + r.anchor.join(", ") + " — " + why);
  }
  if (town) verifyTown(mask);
  const raw = readFileSync(dir + "/" + key + ".mask");
  assert.equal(mask.data.length, raw.length);
  for (let n = 0; n < raw.length; n += 4)
    if (raw[n] !== mask.data[n] || raw[n + 1] !== mask.data[n + 1] || raw[n + 2] !== mask.data[n + 2]) {
      errors.push(
        key +
          " collision mask differs from the district brush at " +
          [(n / 4) % mask.width, Math.floor(n / 4 / mask.width)],
      );
      break;
    }
  console.log(
    key,
    plan.fields[key].length,
    "staged objects,",
    baked[key].length,
    "painted contacts and foundations",
  );
}
const replay = json(dir + "/scenery.json");
for (const key of Object.keys(plan.fields)) assert(areas[key]?.size, "Unregistered district " + key);
if (JSON.stringify(replay) !== JSON.stringify(plan))
  errors.push("Stale scenery.json. Rebuild the districts.");
if (errors.length) throw Error(errors.join("\n"));

// Compare each pin to its story site, including mutually exclusive states.
// A slate becoming a tablet may deliberately reuse the same position.
const layout = json("art-source/hollow/field/map-workshop/layout.json");
assert.deepEqual(Object.keys(pins).sort(), Object.keys(layout.props).sort());
for (const [area, rows] of Object.entries(layout.props)) {
  const remaining = pins[area].slice();
  for (const [kind, site, dx, dy, ...facts] of rows) {
    const [x, y] = areas[area].sites[site];
    const expected = [kind, x + dx, y + dy, ...facts];
    assert(Math.hypot(dx, dy) < (facts[0] ? 60 : 165), "Pin too far from " + [area, kind, site]);
    const index = remaining.findIndex((p) => JSON.stringify(p) === JSON.stringify(expected));
    assert(index >= 0, "Check Blender pin and layout.json for " + [area, kind, site, x + dx, y + dy]);
    remaining.splice(index, 1);
  }
  assert.equal(remaining.length, 0, "Orphan pins in " + area);
}
console.log("Placement checks passed for district exports, building sills, walking masks and story pins.");
