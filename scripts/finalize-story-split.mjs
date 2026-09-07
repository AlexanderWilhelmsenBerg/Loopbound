import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";

function replaceOnce(path, before, after) {
  const source = readFileSync(path, "utf8");
  if (!source.includes(before)) throw new Error(`${path}: expected migration text not found`);
  writeFileSync(path, source.replace(before, after));
}

// Rename the Orchard-owned prologue source so it cannot be confused with the
// separate chase expansion pack.
const prologuePath = "src/content/story/prologue.json";
const orchardPath = "src/content/story/orchard.json";
if (existsSync(prologuePath)) renameSync(prologuePath, orchardPath);
const orchard = JSON.parse(readFileSync(orchardPath, "utf8"));
orchard.packId = "act1_orchard";
writeFileSync(orchardPath, JSON.stringify(orchard, null, 2) + "\n");

replaceOnce(
  "src/content/story/index.ts",
  'import prologueJson from "./prologue.json";',
  'import orchardJson from "./orchard.json";'
);
replaceOnce("src/content/story/index.ts", "  prologueJson,", "  orchardJson,");

// The rest of the game still sees one logical Act 1 pack. Only the authoring
// source is split.
replaceOnce(
  "src/content/index.ts",
  'import act1Json from "./act1.json";',
  'import { composeAct1SourcePack } from "./story";'
);
replaceOnce(
  "src/content/index.ts",
  "  const pack = clonePack(act1Json);",
  "  const pack = composeAct1SourcePack();"
);

// Validate every authored story source as part of the logical manifest pack.
const validatorOld = `const PACK_FILES = { core: "src/content/core.json", act1_kidnapping: "src/content/act1.json" };
const seenIds = new Set();
const loadedPacks = [];
for (const packId of manifest?.packs ?? []) {
  const file = PACK_FILES[packId];
  if (!file) { err("manifest.json", \`no known file for pack "\${packId}"\`); continue; }
  const pack = load(file);
  checkPack(file, pack);
  loadedPacks.push([file, pack]);
  for (const list of ["actions", "regions", "generators", "storyEvents", "dialogues", "journalTopics", "loreFragments", "muscleMemoryUpgrades", "deposits", "resources"]) {
    for (const item of pack?.[list] ?? []) {
      const key = \`\${list}:\${item.id}\`;
      if (seenIds.has(key)) err(file, \`duplicate id across packs: \${key}\`);
      seenIds.add(key);
    }
  }
}
`;
const validatorNew = `const PACK_FILES = {
  core: ["src/content/core.json"],
  act1_kidnapping: [
    "src/content/story/global.json",
    "src/content/story/orchard.json",
    "src/content/story/hollow.json",
    "src/content/story/bellhollow.json",
    "src/content/story/bandit-camp.json",
    "src/content/story/tower.json",
  ],
};
const EXTRA_PACK_FILES = ["src/content/prologue-expansion.json"];
const seenIds = new Set();
const loadedPacks = [];

function loadValidatedPack(file) {
  const pack = load(file);
  checkPack(file, pack);
  loadedPacks.push([file, pack]);
  for (const list of ["actions", "regions", "generators", "storyEvents", "dialogues", "journalTopics", "loreFragments", "muscleMemoryUpgrades", "deposits", "resources"]) {
    for (const item of pack?.[list] ?? []) {
      const key = \`\${list}:\${item.id}\`;
      if (seenIds.has(key)) err(file, \`duplicate id across packs: \${key}\`);
      seenIds.add(key);
    }
  }
}

for (const packId of manifest?.packs ?? []) {
  const files = PACK_FILES[packId];
  if (!files) { err("manifest.json", \`no known files for pack "\${packId}"\`); continue; }
  for (const file of files) loadValidatedPack(file);
}
for (const file of EXTRA_PACK_FILES) loadValidatedPack(file);
`;
replaceOnce("content-schema/validate.mjs", validatorOld, validatorNew);

// Document the new direct-editing boundary.
const docsOld = `- \`core.json\` — regions, routes, schools, resources, generators and core actions.
- \`act1.json\` — Act 1 actions, NPCs, events, dialogue, lore and journal topics.
- \`prologue-expansion.json\` — the pre-amulet chase areas, actions and story.`;
const docsNew = `- \`core.json\` — regions, routes, schools, resources, generators and core actions.
- \`story/global.json\` — shared Act 1 NPCs, persistent flags and genuinely cross-location story beats.
- \`story/orchard.json\` — Orchard Row opening, gathering, friendship lesson and raid.
- \`story/hollow.json\` — amulet discovery, binding, sentry and Hollow progression.
- \`story/bellhollow.json\` — town conversations, tutors and Bellhollow knowledge.
- \`story/bandit-camp.json\` — camp investigation, patrol intelligence and bandit clues.
- \`story/tower.json\` — tower investigation, ritual evidence, Vane and endings.
- \`story/order.json\` — preserves action/event/dialogue presentation order when the story files are composed; normally leave it alone unless intentionally reordering content.
- \`prologue-expansion.json\` — chase locations between Orchard Row and the Hollow.`;
replaceOnce("CONTENT_AUTHORING.md", docsOld, docsNew);

// Add an explicit regression test for the authoring split before runtime patches
// add their generated framework content.
replaceOnce(
  "tests/content-framework.test.ts",
  'import { loadContent } from "../src/content";',
  'import { loadContent } from "../src/content";\nimport { composeAct1SourcePack } from "../src/content/story";'
);
const testFile = "tests/content-framework.test.ts";
let tests = readFileSync(testFile, "utf8");
const marker = 'describe("editable content framework", () => {';
const storyTests = `describe("location-focused Act 1 authoring packs", () => {
  it("recomposes the pre-split Act 1 inventory without loss or duplication", () => {
    const act1 = composeAct1SourcePack();

    expect(act1.packId).toBe("act1_kidnapping");
    expect(act1.npcs).toHaveLength(5);
    expect(act1.regions).toHaveLength(1);
    expect(act1.actions).toHaveLength(26);
    expect(act1.storyEvents).toHaveLength(37);
    expect(act1.dialogues).toHaveLength(20);
    expect(act1.loreFragments).toHaveLength(5);
    expect(act1.journalTopics).toHaveLength(10);
    expect(act1.deposits).toHaveLength(2);

    expect(act1.actions?.[0]?.id).toBe("act_search_hedgerow");
    expect(act1.actions?.at(-1)?.id).toBe("act_confront_wizard");
    expect(act1.storyEvents?.[0]?.id).toBe("evt_opening");
    expect(act1.storyEvents?.at(-1)?.id).toBe("evt_known_ground");
  });
});

`;
if (!tests.includes('describe("location-focused Act 1 authoring packs"')) {
  if (!tests.includes(marker)) throw new Error(`${testFile}: insertion marker not found`);
  tests = tests.replace(marker, storyTests + marker);
  writeFileSync(testFile, tests);
}

// Remove the old monolith and all one-time migration plumbing. The running job
// can safely delete the workflow text that launched it; the next PR run sees
// only the permanent checks.
rmSync("src/content/act1.json");
rmSync("scripts/split-act1.mjs");

const ciPath = ".github/workflows/ci.yml";
let ci = readFileSync(ciPath, "utf8");
const temporaryJob = "\n  act1-split-preview:\n";
const temporaryIndex = ci.indexOf(temporaryJob);
if (temporaryIndex < 0) throw new Error(`${ciPath}: temporary split job not found`);
ci = ci.slice(0, temporaryIndex).trimEnd() + "\n";
writeFileSync(ciPath, ci);

// Self-delete last so this script never lands in the finished refactor.
rmSync("scripts/finalize-story-split.mjs");
