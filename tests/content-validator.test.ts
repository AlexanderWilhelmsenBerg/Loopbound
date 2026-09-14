import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

/** The CLI validator is the only gate content sees before it ships, and it can
 * only be exercised the way content authors exercise it: as a process over a
 * tree of JSON. Copy the real tree, break one id, and check it says so. */
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

let sandbox: string;

function validate(): { status: number | null; output: string } {
  const run = spawnSync(process.execPath, [join(sandbox, "content-schema/validate.mjs")], {
    encoding: "utf8",
  });
  return { status: run.status, output: `${run.stdout}${run.stderr}` };
}

function patchPack(relPath: string, patch: (pack: any) => void): void {
  const file = join(sandbox, relPath);
  const pack = JSON.parse(readFileSync(file, "utf8"));
  patch(pack);
  writeFileSync(file, JSON.stringify(pack, null, 2));
}

describe("content-schema/validate.mjs", () => {
  beforeAll(() => {
    sandbox = mkdtempSync(join(tmpdir(), "loopbound-validator-"));
    mkdirSync(join(sandbox, "src"), { recursive: true });
    cpSync(join(root, "content-schema"), join(sandbox, "content-schema"), { recursive: true });
  });

  // Each case breaks the content on purpose, so every case starts from a fresh
  // copy rather than inheriting the previous one's damage.
  beforeEach(() => {
    cpSync(join(root, "src/content"), join(sandbox, "src/content"), { recursive: true });
  });

  afterAll(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  it("passes on the shipped content, so later failures mean the edit", () => {
    const { status, output } = validate();
    expect(output).toContain("Content valid");
    expect(status).toBe(0);
  });

  it("rejects a region condition naming a region that does not exist", () => {
    patchPack("src/content/story/bandit-camp.json", (pack) => {
      const ambush = pack.storyEvents.find((e: { id: string }) => e.id === "evt_bandit_ambush");
      ambush.conditions = ambush.conditions.map((c: { type: string }) =>
        c.type === "region" ? { type: "region", regionId: "amulet_hollw" } : c
      );
    });

    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown region "amulet_hollw"');
  });

  it("rejects journalTopic and resourceAtLeast conditions naming ids that do not exist", () => {
    patchPack("src/content/story/bandit-camp.json", (pack) => {
      const raid = pack.actions.find((a: { id: string }) => a.id === "act_dawn_raid");
      raid.visibleIf = [{ type: "journalTopic", topicId: "topic_bandit_movments" }];
      raid.methods[0].requirements = [
        { type: "resourceAtLeast", resourceId: "manna", amount: 1 },
      ];
    });

    const { status, output } = validate();
    expect(status).toBe(1);
    expect(output).toContain('unknown journalTopic "topic_bandit_movments"');
    expect(output).toContain('unknown resource "manna"');
  });
});
