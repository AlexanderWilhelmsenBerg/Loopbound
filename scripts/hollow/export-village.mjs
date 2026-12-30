// Optional, one-way planning copy. Refuse to overwrite an artist's sketches.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";

const field = new URL("../../games/hollow/field/", import.meta.url);
const art = new URL("../../art-source/hollow/field/", import.meta.url);
const read = (dir, file) => JSON.parse(readFileSync(new URL(file, dir), "utf8"));
const { history, economy, households } = read(art, "bellhollow-life.json");
const fixtures = read(art, "bellhollow-street.json");
const { buildings } = read(art, "bellhollow.json");
const { roads, size } = read(field, "areas.json").village_bellhollow;
const stops = read(field, "residents/day.json");
assert(process.argv[2], "Choose a new folder for the planning copy");
const out = resolve(process.argv[2]);
mkdirSync(out);
mkdirSync(join(out, "Doors"));
copyFileSync(new URL("places/village_bellhollow-edge.webp", field), join(out, "Field.webp"));

const layers = [{ type: "imagelayer", name: "Godot field", image: "Field.webp", locked: true }];
let id = 1;
function pin(name, [x, y], fields = {}) {
  const properties = Object.entries(fields).map(([name, value]) => ({ name, type: "string", value }));
  return { name, x, y, width: 0, height: 0, id: id++, rotation: 0, visible: true, point: true, properties };
}
function group(name, objects) {
  layers.push({ name, type: "objectgroup", draworder: "topdown", objects });
}
group("Public lanes", roads.map(([width, ...p]) => {
  const polyline = [];
  for (let i = 0; i < p.length; i += 2) polyline.push({ x: p[i]-p[0], y: p[i+1]-p[1] });
  return { id: id++, name: "Lane", type: "road", width: 0, height: 0, rotation: 0, visible: true,
    x: p[0], y: p[1], polyline, properties: [{ name: "width", type: "int", value: width }] };
}));
group("Building sills", buildings.map(([name, x, y]) => pin(name, [x,y])));
group("Trades", Object.entries(fixtures).map(([key, [kind, x, y, owner]]) =>
  pin(key, [x,y], { kind, owner, evidence: households[owner].evidence })));
group("Households", Object.entries(households).map(([key, person]) =>
  pin(person.name, stops[key].home, { key, trade: person.trade, ties: person.ties })));
const plan = { type: "map", version: "1.10", orientation: "orthogonal", renderorder: "right-down",
  width: size[0]/16, height: size[1]/16, tilewidth: 16, tileheight: 16, infinite: false,
  nextobjectid: id, nextlayerid: layers.length+1, tilesets: [],
  layers: layers.map((l,i) => ({ id: i+1, x: 0, y: 0, visible: true, opacity: 1, ...l })) };
writeFileSync(join(out, "Bellhollow.tmj"), JSON.stringify(plan,null,2)+"\n");

const index = ["# Bellhollow", "Author notes. Includes story spoilers. This copy is for planning only.", "![Field](Field.webp)"];
for (const [heading, items] of [["History",history],["Economy",economy]]) {
  index.push("## "+heading);
  for (const item of items) index.push("### "+item.title, item.text);
}
index.push("## Households");
for (const [key, row] of Object.entries(households)) {
  assert(/^[a-z_]+$/.test(key));
  const data = { resident: key, trade: row.trade, home: stops[key].home, market: stops[key].market };
  const props = Object.entries(data).map(([k,v]) => k+": "+JSON.stringify(v));
  const note = ["---", ...props, "---", "", "# "+row.name, "", row.house, "", row.ties, "",
    "## On the street", "", row.evidence, "", "[Back to Bellhollow](../Bellhollow.md)", ""];
  writeFileSync(join(out,"Doors",key+".md"),note.join("\n"));
  index.push("["+row.name+"](Doors/"+key+".md) · "+row.trade);
}
writeFileSync(join(out, "Bellhollow.md"), index.join("\n\n")+"\n");
console.log("Planning copy", out, layers.length, "layers,", Object.keys(households).length, "households");
