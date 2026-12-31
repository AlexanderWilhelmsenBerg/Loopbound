// Run from the repository root. Rehearse exports in a new folder before updating files.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import assert from "node:assert/strict";
import { PNG } from "pngjs";

const mode = process.argv[2] ?? "check";
assert(["check", "export", "update", "town"].includes(mode), "Use check, export, update or town");
const art = "art-source/hollow/field";
const studio = art + "/ensemble/action-studio";
const game = "games/hollow/";
const record = "scripts/hollow/exports.json";
const run = (bin, ...args) => execFileSync(bin, args, { stdio: "inherit", windowsHide: true });
const scratch = mkdtempSync(join(resolve(process.argv[3] ?? tmpdir()), "hollow-art-"));
console.log("Art output", scratch);
const people = "field/residents/roadfolk.png";
const walks = "field/residents/walks.png";
const outputs = [people, walks, "field/actions.png", ...["kestrel", "wren"].flatMap(name =>
  ["action_studio/" + name + ".png", "action_studio/" + name + "-hands.json"])];
const town = [art+"/roadfolk.mjs",art+"/trades.mjs",art+"/residents/market-trades.png",art+"/residents/yard-trades.png",art+"/residents/household-trades.png"];
const inputs = [...town,game+"field/residents/villagers.png", art+"/export-actions.lua", art+"/ensemble/Interactions.aseprite",
  ...["Kestrel", "Wren"].flatMap(n => [art+"/ensemble/"+n+".aseprite", studio+"/"+n+"-actions.aseprite"]),
  studio+"/Action-Library.blend", studio+"/paint_actions.lua", studio+"/pose_library.py"];
const file = key => join(scratch, key);
for (const folder of ["field/residents","action_studio"]) mkdirSync(file(folder), {recursive:true});
run(process.execPath, art+"/roadfolk.mjs", file(people));
run(process.execPath, art+"/roadfolk.mjs", file(walks), "--walk");
if (mode !== "check" && mode !== "town") {
  const ase = process.env.ASEPRITE ?? "aseprite";
  const blender = process.env.BLENDER ?? "blender";
  run(blender, "-b", "--disable-autoexec", resolve(studio+"/Action-Library.blend"),
    "--python-exit-code", "1", "--python", resolve(studio+"/pose_library.py"), "--", scratch);
  const clips = JSON.parse(readFileSync(file("joints.json")));
  assert.equal(Object.keys(clips).length, 11);
  for (const clip of Object.values(clips)) assert(clip.length && clip.every(pose => pose.length === 8));
  // Keep hand-painted masters intact. Rig projections are for review, never a replacement for the pixel pass.
  for (const hero of ["Kestrel", "Wren"]) {
    const name = hero+"-actions.aseprite";
    copyFileSync(studio+"/"+name, file(name));
  }
  run(ase, "-b", "--script-param", "mode=export", "--script-param", "dir="+scratch,
    "--script-param", "refs="+resolve(art+"/ensemble"), "--script-param", "dst="+file("action_studio"),
    "--script", resolve(studio+"/paint_actions.lua"));
  assert.match(readFileSync(file("paint.ok"), "utf8"), /Verified both/);
  run(ase, "-b", resolve(art+"/ensemble/Interactions.aseprite"), "--script-param", "out="+file("field/actions.png"),
    "--script", resolve(art+"/export-actions.lua"));
}
function content(path) {
  const data = readFileSync(path);
  if (path.endsWith(".png")) {
    const png = PNG.sync.read(data);
    return Buffer.concat([Buffer.from(png.width+"x"+png.height+":"),png.data]);
  }
  return /\.(json|mjs|py|lua)$/.test(path) ? Buffer.from(data.toString().replaceAll("\r\n","\n")) : data;
}
const digest = path => createHash("sha256").update(content(path)).digest("hex");
const paths = [...inputs, ...outputs.map(key => game+key)];
const manifest = () => Object.fromEntries(paths.map(p => [p, digest(p)]));
if (mode === "town") {
  // Rebuild just the two street sheets. Never bless unrelated art changes.
  const previous = JSON.parse(readFileSync(record));
  for (const path of paths) {
    if (!town.includes(path) && ![game+people,game+walks].includes(path)) assert.equal(digest(path), previous[path],path);
  }
  for (const key of [people,walks]) copyFileSync(file(key),game+key);
  writeFileSync(record,JSON.stringify(manifest(),null,2)+"\n");
}
for (const key of ["check","town"].includes(mode) ? [people, walks] : outputs) {
  const hash = digest(file(key));
  if (mode !== "update") assert.equal(hash, digest(game+key), "Re-export "+key);
}
if (mode === "update") {
  for (const key of outputs) if (digest(file(key)) !== digest(game+key)) copyFileSync(file(key), game+key);
  writeFileSync(record, JSON.stringify(manifest(),null,2)+"\n");
} else {
  assert.deepEqual(manifest(),JSON.parse(readFileSync(record)), "Run node scripts/hollow/art.mjs update and review the exports");
}
console.log("Verified the roadfolk sheet and the Blender and Aseprite export manifest");
