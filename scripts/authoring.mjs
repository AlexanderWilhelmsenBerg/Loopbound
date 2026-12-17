#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { handle } from "./authoring/workspace.mjs";

// Windows console pipes can decode native output using an OEM code page.
function emit(message) {
  console.log(JSON.stringify(message).replace(/[^\x20-\x7e]/g,
    character => "\\u" + character.charCodeAt(0).toString(16).padStart(4, "0")));
}

const [command, argument] = process.argv.slice(2);
if (!command || command === "--help") {
  console.log("Loopbound authoring\n  catalog\n  get <repository path>\n  check\n  request <JSON file or ->");
} else {
  try {
    const request = command === "request"
      ? JSON.parse(readFileSync(argument === "-" ? 0 : argument, "utf8"))
      : { command, path: argument };
    const result = await handle(request);
    emit({ ok: true, ...result });
  } catch (error) {
    emit({ ok: false, error: error.message });
    process.exitCode = 1;
  }
}
