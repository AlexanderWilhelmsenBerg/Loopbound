import { describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, rmdirSync, unlinkSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, basename } from "node:path";
import { spawnSync } from "node:child_process";

function call(request: object, cwd = process.cwd()) {
  const result = spawnSync(process.execPath, ["scripts/authoring.mjs", "request", "-"], {
    input: JSON.stringify(request),
    cwd,
    encoding: "utf8",
    timeout: 30000,
  });
  if (result.error) throw result.error;
  const lines = result.stdout.trim().split("\n");
  const line = lines[lines.length - 1];
  if (!line) throw new Error(result.stderr || "Authoring CLI returned no result");
  return JSON.parse(line);
}

function document(path: string, cwd?: string) {
  const result = call({ command: "get", path }, cwd);
  expect(result.ok, result.error).toBe(true);
  return result;
}

describe("Godot authoring commands", () => {
  it("indexes actual places, dialogue, cast recipes and game artwork", () => {
    const result = call({ command: "catalog" });
    expect(result.ok).toBe(true);
    expect(result.records).toContainEqual(expect.objectContaining({ id: "village_bellhollow", group: "regions" }));
    expect(result.records.some((record: { group: string; path: string }) =>
      record.group === "dialogues" && record.path.endsWith("bellhollow.json"))).toBe(true);
    expect(result.assets).toContain("src/ui/art/player/cast.png");
    expect(result.vocabulary.conditions).toContain("journalTopic");
  });

  it("validates a journal edit without storing a second copy of generated quests", () => {
    const path = "src/content/journal-authoring.json";
    const current = document(path);
    expect(current.value.quests.some((quest: { id: string }) => quest.id === "rescue")).toBe(true);
    const contract = {
      command: "checkEdit",
      path,
      revision: current.revision,
      operations: [{ action: "set", path: ["quests", 0, "title"], value: "A new orchard title" }],
    };
    const checked = call(contract);
    expect(checked.ok, checked.error).toBe(true);
    const override = checked.value.quests.find((quest: { id: string }) => quest.id === "orchard");
    expect(override.title).toBe("A new orchard title");
    expect(override).not.toHaveProperty("steps");
    const bad = call({ ...contract, operations: [
      { action: "set", path: ["quests", 0, "steps", 0, "action"], value: "no_such_action" },
    ] });
    expect(bad.ok).toBe(false);
    expect(bad.error).toMatch(/Unknown quest action/);
    const missingId = call({ ...contract, operations: [
      { action: "insert", path: ["quests", current.value.quests.length], value: { title: "Missing ID", steps: [{ text: "Continue." }] } },
    ] });
    expect(missingId.error).toMatch(/unique ID/);
    expect(document(path).revision).toBe(current.revision);
  }, 60000);

  it("rejects a missing painted background before saving a local map", () => {
    const path = "src/ui/maps/areaLayouts.json";
    const current = document(path);
    const checked = call({ command: "checkEdit", path, revision: current.revision,
      operations: [{ action: "set", path: ["old_mill", "terrain"], value: "unpainted.webp" }] });
    expect(checked.ok).toBe(false);
    expect(checked.error).toContain("old_mill has missing terrain unpainted.webp");
    expect(document(path).revision).toBe(current.revision);
  }, 30000);

  it("rejects a map stop pointing at a task from a different place", () => {
    const path = "src/ui/maps/areaLayouts.json";
    const current = document(path);
    const checked = call({ command: "checkEdit", path, revision: current.revision,
      operations: [{ action: "set", path: ["forest_path", "stops", 0, "actions", 0], value: "act_read_creek_trail" }] });
    expect(checked.ok).toBe(false);
    expect(checked.error).toMatch(/forest_path cannot link map action/);
    expect(document(path).revision).toBe(current.revision);
  }, 30000);

  it("uses the runtime Tiled parser when checking a painted map", () => {
    const path = "src/ui/maps/bellhollow.tmj";
    const current = document(path);
    const layer = current.value.layers.findIndex((entry: { name: string }) => entry.name === "ground");
    const base = {
      command: "checkEdit", path, revision: current.revision,
    };
    const accepted = call({ ...base, operations: [{ action: "set", path: ["layers", layer, "data", 0], value: 0 }] });
    expect(accepted.ok, accepted.error).toBe(true);
    const rejected = call({ ...base, operations: [{ action: "set", path: ["layers", layer, "data", 0], value: 999999 }] });
    expect(rejected.ok).toBe(false);
    expect(rejected.error).toContain("tile GID");
    expect(document(path).revision).toBe(current.revision);
  }, 60000);

  it("prevents missing fonts and a changed file from being overwritten", () => {
    const path = "src/content/ui-theme.json";
    const current = document(path);
    const rejected = call({ command: "save", path, revision: current.revision,
      operations: [{ action: "set", path: ["fonts", "body"], value: "missing.woff2" }],
    });
    expect(rejected.ok).toBe(false);
    expect(rejected.error).toContain("Missing or unsupported menu asset");
    const stale = call({ command: "save", path, revision: "stale", value: current.value });
    expect(stale.error).toMatch(/changed on disk/);
    expect(document(path).revision).toBe(current.revision);
  });

  it("stages one library piece under its collection and leaves an existing map copy intact", () => {
    const temp = realpathSync(tmpdir());
    const cwd = mkdtempSync(join(temp, "loopbound-art-test-"));
    const path = "art-previews/fixtures/01-props/lantern.png";
    const request = { command: "stageLibraryAsset", path };
    try {
      for (const file of ["scripts/authoring.mjs", "scripts/authoring/workspace.mjs"]) {
        mkdirSync(dirname(join(cwd, file)), { recursive: true });
        copyFileSync(file, join(cwd, file));
      }
      mkdirSync(join(cwd, "src/ui/art/village"), { recursive: true });
      mkdirSync(dirname(join(cwd, path)), { recursive: true });
      copyFileSync("src/ui/art/village/lantern-post.png", join(cwd, path));
      const result = call(request, cwd);
      expect(result.ok, result.error).toBe(true);
      expect(result.path).toBe("src/ui/art/village/imported/fixtures/01-props/lantern.png");
      expect(readFileSync(join(cwd, result.path))).toEqual(readFileSync(join(cwd, path)));
      expect(call(request, cwd)).toMatchObject({ ok: true, path: result.path });
      copyFileSync("src/ui/art/village/grain-sack.png", join(cwd, path));
      expect(call(request, cwd)).toMatchObject({ ok: false, error: expect.stringContaining("different version") });
      expect(readFileSync(join(cwd, result.path))).toEqual(readFileSync("src/ui/art/village/lantern-post.png"));
      expect(call({ ...request, path: "art-previews/fixtures/atlases/lantern.png" }, cwd).ok).toBe(false);
    } finally {
      if (dirname(cwd) === temp && basename(cwd).startsWith("loopbound-art-test-")) {
        rmSync(cwd, { recursive: true, force: true });
      }
    }
  });

  it("commits a planning edit atomically in an isolated checkout and rejects stale saves", () => {
    const cwd = mkdtempSync(join(tmpdir(), "loopbound-authoring-test-"));
    const path = "tools/godot/plans.json";
    try {
      for (const file of ["scripts/authoring.mjs", "scripts/authoring/workspace.mjs"]) {
        mkdirSync(dirname(join(cwd, file)), { recursive: true });
        copyFileSync(file, join(cwd, file));
      }
      mkdirSync(dirname(join(cwd, path)), { recursive: true });
      writeFileSync(join(cwd, path), "{\"marks\":[]}\n");
      const current = document(path, cwd);
      const mark = { kind: "waypoint", label: "Test yard", points: [{ x: 40, y: 60 }] };
      const request = { command: "save", path, revision: current.revision,
        operations: [{ action: "insert", path: ["marks", 0], value: mark }],
      };
      const saved = call(request, cwd);
      expect(saved.ok, saved.error).toBe(true);
      expect(saved.revision).not.toBe(current.revision);
      expect(JSON.parse(readFileSync(join(cwd, path), "utf8")).marks).toEqual([mark]);
      expect(call(request, cwd).error).toContain("changed on disk");
    } finally {
      for (const file of [path, "scripts/authoring.mjs", "scripts/authoring/workspace.mjs"]) {
        try { unlinkSync(join(cwd, file)); } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        }
      }
      for (const folder of ["tools/godot", "tools", "scripts/authoring", "scripts"]) rmdirSync(join(cwd, folder));
      rmdirSync(cwd);
    }
  });
});
