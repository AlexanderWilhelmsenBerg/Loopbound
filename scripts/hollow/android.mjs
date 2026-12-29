// Drive the exported APK through its real touch UI on a fresh CI emulator.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import assert from "node:assert/strict";

const app = "com.loopbound.hollow.godot";
const apk = "Loopbound-Hollow-Godot.apk";
const adb = (...args) => execFileSync("adb", args, {timeout:90000,maxBuffer:16000000});
const shell = (...args) => adb("shell", ...args.map(String)).toString().trim();
assert.equal(shell("getprop","ro.kernel.qemu"),"1","Require an Android emulator");
assert.equal(shell("pm","list","packages",app),"","Require a clean emulator");
// Android shows a dimming full-screen tutorial the first time any game opens.
shell("settings","put","secure","immersive_mode_confirmations","confirmed");
// Settle the phone configuration before starting Godot. A tablet layout
// switch during engine initialization can recreate the activity mid-frame.
shell("wm","density",320);
shell("wm","user-rotation","lock",1);
await wait(4000);
shell("logcat","-c");
function installedVersion() {
  const version = shell("dumpsys","package",app).match(/\bversionCode=(\d+)/);
  assert(version,"Missing Hollow installation");
  return Number(version[1]);
}
function screen(name) {
  const bytes = adb("exec-out","screencap","-p");
  writeFileSync("device/"+name+".png",bytes);
  return PNG.sync.read(bytes);
}
function selected(p,side) {
  // Sample the teal background clear of text and the inset gold frame.
  if (p.width < p.height) return false;
  const scale = Math.min(p.width/640,p.height/360);
  let teal = 0;
  for (let dx=192; dx<212; dx+=2) for (let dy=74; dy<120; dy+=2) {
    const i = 4*(Math.round(p.width/2+side*dx*scale) + p.width*Math.round(p.height/2+dy*scale));
    const [r,g,b] = p.data.subarray(i,i+3);
    if (r<40 && g>=50 && g<80 && b>=52 && b<90) teal++;
  }
  return teal>135;
}
async function launch(side) {
  const started = shell("am","start","-W","-a","android.intent.action.MAIN",
    "-c","android.intent.category.LAUNCHER","-p",app);
  assert.match(started,/Status: ok/);
  for (let attempt=0; attempt<30; attempt++) {
    await wait(1500);
    const frame = screen(side===1 ? "continue" : "new");
    if (selected(frame,side) && !selected(frame,-side)) return frame;
  }
  throw Error("Expected selected title button "+(side===1 ? "Continue" : "New Game"));
}
function difference(a,b) {
  assert(a.width===b.width && a.height===b.height);
  return pixelmatch(a.data,b.data,null,a.width,a.height,{threshold:.15,includeAA:true})/(a.width*a.height);
}
try {
  console.log(adb("install",process.env.HOLLOW_PREVIOUS ?? apk).toString());
  const before = installedVersion();
  const title = await launch(-1);
  const {width,height} = title;
  const s = Math.min(width/640,height/360);
  const tap = (x,y) => shell("input","tap",Math.round(width/2+x*s),Math.round(height/2+y*s));
  tap(-116,98);
  await wait(2500);
  tap(-101,10);
  await wait(6000);
  // The previous APK may predate the prologue. Its location label is inert.
  shell("input","tap",Math.round(54*s),Math.round(30*s));
  await wait(1500);
  const initial = screen("orchard");
  const x = Math.round(s*83), y = Math.round(height-s*58);
  shell("input","swipe",x,y,x+12,y,1600);
  await wait(4000);
  const moved = screen("walk");
  const motion = difference(initial,moved);
  console.log("Changed after walking",motion);
  assert(motion>.045,"Walking must move the scene");
  shell("input","keyevent","KEYCODE_HOME");
  await wait(2000);
  shell("am","force-stop",app);
  console.log(adb("install","-r",apk).toString());
  const after = installedVersion();
  console.log("Installed Android versions",before,"to",after);
  if (process.env.GITHUB_RUN_NUMBER) assert.equal(after, Number(process.env.GITHUB_RUN_NUMBER));
  if (process.env.HOLLOW_PREVIOUS) assert(after>before, "Expected an Android version upgrade");
  else assert.equal(after,before);
  await launch(1);
  tap(116,98);
  await wait(6000);
  const restored = screen("restored");
  const delta = difference(moved,restored);
  console.log("Changed after Continue",delta);
  assert(delta<motion && delta<.2,"Continue should restore the walked position");
  // Finally exercise New Game on the upgraded APK in this disposable emulator.
  shell("am","force-stop",app);
  await launch(1);
  tap(-116,98); // New Game
  await wait(1200);
  tap(116,98); // Confirm replacement
  await wait(1200);
  tap(101,10); // Wren
  await wait(5000);
  const pages = [];
  for (let i=0;i<3;i++) {
    pages.push(screen("narrator-"+(i+1)));
    tap(0,0);
    await wait(1500);
  }
  const field = screen("wren");
  for (let i=1;i<pages.length;i++)
    assert(difference(pages[i-1],pages[i])>.004,"Fresh caption on every press");
  assert(difference(pages.at(-1),field)>.2,"The prologue must open onto the orchard");
  console.log("Read three narrator pages by touch as Wren");
  assert(shell("pidof",app),"The game exited");
  const errors = shell("logcat","-d","-s","godot:E");
  assert.doesNotMatch(errors,/Program linking failed|SHADER ERROR|SCRIPT ERROR/i);
  writeFileSync("device/result.json",JSON.stringify({before,after,motion,delta},null,2)+"\n");
  console.log("Touch launch, walk, in-place install and Continue passed");
} finally {
  // A disconnected emulator should not hide the original failure.
  try { writeFileSync("device/logcat.txt",adb("logcat","-d","-t","1000")); }
  catch (error) { console.warn("Device log unavailable",error.message); }
}
