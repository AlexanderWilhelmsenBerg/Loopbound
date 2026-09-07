import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const source = JSON.parse(readFileSync("src/content/act1.json", "utf8"));
const outDir = "src/content/story";
mkdirSync(outDir, { recursive: true });

const GROUPS = ["global", "prologue", "hollow", "bellhollow", "bandit-camp", "tower"];
const LIST_KEYS = [
  "npcs",
  "resources",
  "regions",
  "actions",
  "generators",
  "schools",
  "muscleMemoryUpgrades",
  "storyEvents",
  "dialogues",
  "loreFragments",
  "journalTopics",
  "deposits",
];

const packs = Object.fromEntries(
  GROUPS.map((group) => [
    group,
    {
      packId: `act1_${group.replaceAll("-", "_")}`,
      version: source.version ?? 1,
      minEngineVersion: source.minEngineVersion ?? 1,
    },
  ])
);

const regionGroups = {
  orchard_row: "prologue",
  amulet_hollow: "hollow",
  village_bellhollow: "bellhollow",
  forest_path: "bandit-camp",
  bandit_camp: "bandit-camp",
  wizard_tower_outer: "tower",
  wizard_tower_inner: "tower",
};

// A few events are intentionally named generically. Keep their ownership
// explicit so the authored story files remain intuitive instead of depending
// on naming heuristics.
const eventGroupOverrides = {
  evt_opening: "prologue",
  evt_wren_teaches: "prologue",
  evt_wake: "hollow",
  evt_path_known: "hollow",
  evt_known_ground: "hollow",
  evt_glyph_fluency: "bellhollow",
  evt_doom_warning: "tower",
};

function heuristicGroup(id = "") {
  const value = String(id).toLowerCase();
  if (/(tower|vane|ritual|puzzle|campaign|ending|evidence|overchannel|anchor)/.test(value)) return "tower";
  if (/(camp|bandit|eavesdrop|patrol|wizard_trail|quartermaster|reliquary)/.test(value)) return "bandit-camp";
  if (/(bellhollow|village|maren|poll|gossip|lecture|tutor|market|school)/.test(value)) return "bellhollow";
  if (/(hollow|sentry|scavenge|sword|amulet|first_death|examined)/.test(value)) return "hollow";
  if (/(orchard|raid|hedge|windfall|friend|stranded|follow_bandits)/.test(value)) return "prologue";
  return "global";
}

function add(group, key, item) {
  const target = packs[group] ?? packs.global;
  target[key] ??= [];
  target[key].push(item);
}

const actionGroup = new Map();
for (const action of source.actions ?? []) {
  const group = regionGroups[action.regionId] ?? heuristicGroup(action.id);
  actionGroup.set(action.id, group);
  add(group, "actions", action);
}

for (const region of source.regions ?? []) {
  add(regionGroups[region.id] ?? heuristicGroup(region.id), "regions", region);
}
for (const deposit of source.deposits ?? []) {
  add(regionGroups[deposit.regionId] ?? heuristicGroup(deposit.id), "deposits", deposit);
}

const eventGroup = new Map();
for (const event of source.storyEvents ?? []) {
  let group = eventGroupOverrides[event.id] ?? "global";
  if (!eventGroupOverrides[event.id]) {
    if (event.trigger?.type === "actionPerformed") group = actionGroup.get(event.trigger.actionId) ?? heuristicGroup(event.id);
    else if (event.trigger?.type === "location") group = regionGroups[event.trigger.regionId] ?? heuristicGroup(event.id);
    else group = heuristicGroup(event.id);
  }
  eventGroup.set(event.id, group);
  add(group, "storyEvents", event);
}

const dialogueRefs = new Map();
const journalRefs = new Map();
const loreRefs = new Map();
const remember = (map, id, group) => {
  if (!id) return;
  const groups = map.get(id) ?? new Set();
  groups.add(group);
  map.set(id, groups);
};
for (const event of source.storyEvents ?? []) {
  const group = eventGroup.get(event.id) ?? "global";
  for (const effect of event.effects ?? []) {
    if (effect.type === "showDialogue") remember(dialogueRefs, effect.dialogueId, group);
    if (effect.type === "grantJournal") remember(journalRefs, effect.topicId, group);
    if (effect.type === "grantLore") remember(loreRefs, effect.loreId, group);
  }
}

function groupFromRefs(refs, id) {
  const groups = [...(refs.get(id) ?? [])].filter((group) => group !== "global");
  if (groups.length === 1) return groups[0];
  return heuristicGroup(id);
}

const dialogueGroup = new Map();
for (const dialogue of source.dialogues ?? []) {
  const group = groupFromRefs(dialogueRefs, dialogue.id);
  dialogueGroup.set(dialogue.id, group);
  add(group, "dialogues", dialogue);
}

// Dialogue choices can also grant lore/journal entries; use the dialogue's home
// as a secondary source of ownership.
for (const dialogue of source.dialogues ?? []) {
  const group = dialogueGroup.get(dialogue.id) ?? "global";
  for (const line of dialogue.lines ?? []) {
    for (const choice of line.choices ?? []) {
      for (const effect of choice.effects ?? []) {
        if (effect.type === "grantJournal") remember(journalRefs, effect.topicId, group);
        if (effect.type === "grantLore") remember(loreRefs, effect.loreId, group);
      }
    }
  }
}

for (const topic of source.journalTopics ?? []) add(groupFromRefs(journalRefs, topic.id), "journalTopics", topic);
for (const lore of source.loreFragments ?? []) add(groupFromRefs(loreRefs, lore.id), "loreFragments", lore);

// Definitions that are intentionally cross-cutting stay together.
for (const npc of source.npcs ?? []) add("global", "npcs", npc);
for (const resource of source.resources ?? []) add("global", "resources", resource);
for (const generator of source.generators ?? []) add("global", "generators", generator);
for (const school of source.schools ?? []) add("global", "schools", school);
for (const upgrade of source.muscleMemoryUpgrades ?? []) add("global", "muscleMemoryUpgrades", upgrade);

packs.global.flagsDefined = [...(source.flagsDefined ?? [])];

const order = { version: 1 };
for (const key of LIST_KEYS) order[key] = (source[key] ?? []).map((item) => item.id);

// Prove the migration did not lose or duplicate any content entry.
const verification = {};
for (const key of LIST_KEYS) {
  const original = source[key] ?? [];
  const split = GROUPS.flatMap((group) => packs[group][key] ?? []);
  const originalIds = original.map((item) => item.id);
  const splitIds = split.map((item) => item.id);
  const missing = originalIds.filter((id) => !splitIds.includes(id));
  const duplicates = splitIds.filter((id, index) => splitIds.indexOf(id) !== index);
  verification[key] = { original: original.length, split: split.length, missing, duplicates };
  if (original.length !== split.length || missing.length || duplicates.length) {
    throw new Error(`${key} split mismatch: ${JSON.stringify(verification[key])}`);
  }
}

for (const group of GROUPS) {
  const pack = packs[group];
  writeFileSync(`${outDir}/${group}.json`, JSON.stringify(pack, null, 2) + "\n");
}
writeFileSync(`${outDir}/order.json`, JSON.stringify(order, null, 2) + "\n");
writeFileSync(
  "ACT1_SPLIT_REPORT.json",
  JSON.stringify(
    {
      groups: Object.fromEntries(
        GROUPS.map((group) => [
          group,
          Object.fromEntries(LIST_KEYS.filter((key) => packs[group][key]?.length).map((key) => [key, packs[group][key].length])),
        ])
      ),
      verification,
    },
    null,
    2
  ) + "\n"
);

console.log("Act 1 split generated successfully.");
console.log(JSON.stringify(verification, null, 2));
