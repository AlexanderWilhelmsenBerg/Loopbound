import { readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import assert from "node:assert/strict";

const dir = process.argv[2];
// Water reflections have more cross-driver variance than character and street shots.
const limits = {spring: 1.25, witch: 0.12, market: 0.12, quay: 0.35, patrol: 0.12, moonlight: 0.2};
const names = Object.keys(limits);
const width = 640, height = 360;
const gallery = new PNG({width: width*2, height: height*3});
const table = ["## Hollow visual checks", "", "| View | Changed pixels | Limit | Result |", "|---|---:|---:|---|"];
for (const [i, name] of names.entries()) {
  const reference = PNG.sync.read(readFileSync(new URL("reference/"+name+".png",import.meta.url)));
  const actual = PNG.sync.read(readFileSync(dir+"/"+name+".png"));
  for (const img of [reference,actual]) assert(img.width === width && img.height === height, "Wrong resolution for "+name);
  PNG.bitblt(actual,gallery,0,0,width,height,(i%2)*width,Math.floor(i/2)*height);
  const diff = new PNG({width,height});
  // Exclude antialiased edge noise and allow for small variations between GL drivers.
  const changed = pixelmatch(reference.data,actual.data,diff.data,width,height,{threshold:0.12});
  const percent = changed*100/(width*height);
  const failed = percent > limits[name];
  if (failed) process.exitCode = 1;
  table.push("| "+name+" | "+percent.toFixed(3)+"% | "+limits[name]+"% | "+(failed?"Review":"Pass")+" |");
  writeFileSync(dir+"/"+name+"-diff.png",PNG.sync.write(diff));
}
writeFileSync(dir+"/Gallery.png",PNG.sync.write(gallery));
const summary = table.join("\n")+"\n";
console.log(summary);
writeFileSync(dir+"/report.md",summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
