import { existsSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const project = fileURLToPath(new URL("../tools/godot/", import.meta.url));
const bundled = join(project, ".bin", "Godot_v4.8-stable_win64_console.exe");
const godot = process.env.GODOT_BIN || (existsSync(bundled) ? bundled : (process.platform === "win32" ? "godot.exe" : "godot"));
const child = spawn(godot, ["--path", project, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, LOOPBOUND_NODE: process.execPath },
});
child.on("error", () => {
  console.error("Godot 4 was not found. Set GODOT_BIN to its executable or add Godot to PATH.");
  process.exitCode = 1;
});
child.on("exit", code => { process.exitCode = code ?? 1; });
