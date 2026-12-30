// Usage from the repository root: node art-source/hollow/field/compare-climb.mjs before after output
import { readFileSync, statSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const [before, after, output] = process.argv.slice(2);
const trace = readFileSync(join(before, "trace.csv"), "utf8");
assert.equal(trace, readFileSync(join(after, "trace.csv"), "utf8"), "Different routes or timing");
const frames = trace.trim().split(/\r?\n/).length;
const inputs = [before, after].flatMap(dir => {
  const file = join(dir, "walk.rgb");
  assert.equal(statSync(file).size, frames*640*360*3, "Incomplete capture");
  return ["-f","rawvideo","-pix_fmt","rgb24","-s","640x360","-framerate","30","-i",file];
});
const stops = [
  [0,"Mill Quay"], [290,"Quay Steps"], [501,"The South Road"], [1211,"Well Market"],
  [1607,"Bell Courtyard"], [1948,"West Lane"], [2320,"The Farm Road"],
  [2752,"Northfields"], [3381,"Upper Terrace"], [3563,"Barnyard"]
];
const font = "games/hollow/field/type/Almendra-Bold.ttf";
const title = (name, x, color) =>
  `drawtext=fontfile=${font}:text='${name}':fontsize=25:fontcolor=0x${color}:x=${x}-tw/2:y=10`;
const filters = [
  "[0:v]pad=648:360:0:0:color=0x121D2A[left];[left][1:v]hstack=inputs=2",
  "pad=1288:408:0:48:color=0x121D2A",
  "drawbox=x=0:y=44:w=640:h=2:color=0x91A7B8:t=fill",
  "drawbox=x=648:y=44:w=640:h=2:color=0xEBBD73:t=fill",
  title("Original camera",320,"C7D9DD"), title("Lower camera",968,"FFDB98"),
  ...stops.map(([start,name],i) =>
    title(name,644,"FFF0D6")+`:enable='between(n,${start},${(stops[i+1]?.[0] ?? frames)-1})'`),
];
mkdirSync(output,{recursive:true});
const video = join(output,"climb.mp4");
function ffmpeg(...args) {
  execFileSync("ffmpeg",["-v","error","-nostdin","-n",...args],{stdio:"inherit"});
}
ffmpeg(...inputs,"-filter_complex",filters.join(","),"-c:v","libx264","-preset","slow",
  "-crf","20","-maxrate","2900k","-bufsize","5M","-pix_fmt","yuv420p","-movflags","+faststart",video);
for (const [frame, label] of [[162,"quay"],[398,"steps"],[1672,"bell"],[3491,"terrace"]]) {
  ffmpeg("-ss",String(frame/30),"-i",video,"-frames:v","1","-update","1",join(output,label+".png"));
}
console.log(`${frames} matching frames. ${(frames/30).toFixed(2)} seconds at 30 fps.`);
