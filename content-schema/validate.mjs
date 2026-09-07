#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Content-pack validator CLI (spec §4): structural checks over the raw JSON
// files, so content authors get loud, early failures without launching the
// game. Referential (cross-id) checks also run in-engine: tests/content.test.ts.
//
// Usage: npm run validate:content
// ---------------------------------------------------------------------------
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);

function load(rel) {
  try {
    return JSON.parse(readFileSync(join(root, rel), "utf8"));
  } catch (e) {
    err(rel, `unreadable/invalid JSON — ${e.message}`);
    return null;
  }
}

const TRIGGER_TYPES = new Set([
  "loopStart", "location", "actionPerformed", "flagSet",
  "inLoopTimeAtLeast", "resourceThreshold", "aptitudeAtLeast",
]);
const EFFECT_TYPES = new Set([
  "setFlag", "setLoopFlag", "showDialogue", "grantLore", "grantJournal",
  "unlockAction", "unlockRegion", "grantResource", "grantAptitudeXp",
  "grantMuscleMemory", "grantRecipe", "endLoop", "log", "notable",
  "playMusicCue", "achievement",
]);
const CONDITION_TYPES = new Set([
  "flag", "loopFlag", "aptitudeAtLeast", "aptitudeBelow", "journalTopic",
  "loopNumberAtLeast", "resourceAtLeast", "muscleMemoryUpgrade",
  "journalTopicCountAtLeast",
]);
const SOURCE_TYPES = new Set(["instruction", "dedicatedStudy", "appliedUse", "passiveExposure"]);
const SCHOOLS = new Set([
  "evocation", "glyphs", "magitek", "manaControl", "life", "manaFusion", "transmutation",
]);

function checkConditions(file, where, conditions) {
  for (const c of conditions ?? []) {
    if (!CONDITION_TYPES.has(c.type)) err(file, `${where}: unknown condition type "${c.type}"`);
    if ((c.type === "aptitudeAtLeast" || c.type === "aptitudeBelow") && !SCHOOLS.has(c.school)) {
      err(file, `${where}: unknown school "${c.school}"`);
    }
  }
}

function checkEffects(file, where, effects) {
  for (const e of effects ?? []) {
    if (!EFFECT_TYPES.has(e.type)) err(file, `${where}: unknown effect type "${e.type}"`);
    if (e.type === "grantAptitudeXp") {
      if (!SCHOOLS.has(e.school)) err(file, `${where}: unknown school "${e.school}"`);
      if (!SOURCE_TYPES.has(e.sourceType)) err(file, `${where}: unknown sourceType "${e.sourceType}"`);
    }
  }
}

function checkPack(file, pack) {
  if (!pack) return;
  if (typeof pack.packId !== "string") err(file, "missing packId");
  if (typeof pack.version !== "number") err(file, "missing version");

  for (const action of pack.actions ?? []) {
    const where = `action ${action.id}`;
    if (!action.id || !action.displayName || !action.regionId) err(file, `${where}: missing id/displayName/regionId`);
    if (!Array.isArray(action.methods) || action.methods.length === 0) err(file, `${where}: needs methods[]`);
    checkConditions(file, where, action.visibleIf);
    for (const m of action.methods ?? []) {
      if (!m.id || !m.primaryStat || !m.animationCategory) err(file, `${where}/${m.id}: missing id/primaryStat/animationCategory`);
      if (typeof m.baseTimeCostSec !== "number" || m.baseTimeCostSec <= 0) err(file, `${where}/${m.id}: bad baseTimeCostSec`);
      if (m.onceSolvedFlag && typeof m.onceSolvedTimeCostSec !== "number") err(file, `${where}/${m.id}: onceSolvedFlag needs onceSolvedTimeCostSec`);
      checkConditions(file, `${where}/${m.id}`, m.requirements);
      for (const grant of m.grants ?? []) {
        if (grant.type === "aptitudeXp" && !SOURCE_TYPES.has(grant.sourceType)) {
          err(file, `${where}/${m.id}: aptitudeXp grant missing/unknown sourceType`);
        }
      }
    }
  }

  for (const evt of pack.storyEvents ?? []) {
    const where = `event ${evt.id}`;
    if (!evt.id) err(file, "storyEvent missing id");
    if (!evt.trigger || !TRIGGER_TYPES.has(evt.trigger.type)) err(file, `${where}: missing/unknown trigger`);
    if (!Array.isArray(evt.effects) || evt.effects.length === 0) err(file, `${where}: needs effects[]`);
    checkConditions(file, where, evt.conditions);
    checkEffects(file, where, evt.effects);
  }

  for (const dlg of pack.dialogues ?? []) {
    const where = `dialogue ${dlg.id}`;
    if (!Array.isArray(dlg.lines) || dlg.lines.length === 0) err(file, `${where}: needs lines[]`);
    for (const line of dlg.lines ?? []) {
      if (typeof line.text !== "string") err(file, `${where}: line missing text`);
      for (const choice of line.choices ?? []) {
        checkEffects(file, `${where} choice "${choice.text}"`, choice.effects);
        checkConditions(file, `${where} choice "${choice.text}"`, choice.conditions);
      }
    }
    for (const v of dlg.loopVariants ?? []) {
      if (typeof v.overrideLineIndex !== "number" || v.overrideLineIndex >= dlg.lines.length) {
        err(file, `${where}: loopVariant overrideLineIndex out of range`);
      }
      checkConditions(file, `${where} loopVariant`, [v.condition]);
    }
  }

  for (const region of pack.regions ?? []) {
    const where = `region ${region.id}`;
    if (!Array.isArray(region.travelEdges)) err(file, `${where}: needs travelEdges[]`);
    checkConditions(file, where, region.unlockCondition);
    for (const e of region.travelEdges ?? []) {
      if (typeof e.baseTimeCostSec !== "number" || e.baseTimeCostSec <= 0) err(file, `${where}: bad edge time`);
    }
  }

  for (const school of pack.schools ?? []) {
    if (!SCHOOLS.has(school.id)) err(file, `school ${school.id}: not one of the seven`);
    if (!Array.isArray(school.tiers) || school.tiers.length === 0) err(file, `school ${school.id}: needs tiers[]`);
  }

  for (const gen of pack.generators ?? []) {
    const where = `generator ${gen.id}`;
    if (!Array.isArray(gen.outputs) || gen.outputs.length === 0) err(file, `${where}: needs outputs[]`);
    if (typeof gen.costGrowth !== "number" || gen.costGrowth < 1) err(file, `${where}: bad costGrowth`);
    checkConditions(file, where, gen.unlock);
  }

  for (const dep of pack.deposits ?? []) {
    const where = `deposit ${dep.id}`;
    if (!dep.id || !dep.regionId || !dep.resourceId) err(file, `${where}: missing id/regionId/resourceId`);
    if (!dep.displayName) err(file, `${where}: missing displayName`);
    if (!dep.discoveredFlag) err(file, `${where}: missing discoveredFlag`);
    if (typeof dep.baseCapPerLoop !== "number" || dep.baseCapPerLoop < 0) err(file, `${where}: bad baseCapPerLoop`);
    if (typeof dep.capPerSearch !== "number" || dep.capPerSearch <= 0) err(file, `${where}: bad capPerSearch`);
    if (dep.maxSearchesPerLoop !== undefined && (typeof dep.maxSearchesPerLoop !== "number" || dep.maxSearchesPerLoop < 1)) {
      err(file, `${where}: bad maxSearchesPerLoop`);
    }
  }

  for (const up of pack.muscleMemoryUpgrades ?? []) {
    const where = `mmUpgrade ${up.id}`;
    if (!up.id || !up.displayName || !up.group) err(file, `${where}: missing id/displayName/group`);
    if (typeof up.maxLevel !== "number" || up.maxLevel < 1) err(file, `${where}: bad maxLevel`);
    if (typeof up.baseCost !== "number" || up.baseCost <= 0) err(file, `${where}: bad baseCost`);
    if (typeof up.costGrowth !== "number" || up.costGrowth < 1) err(file, `${where}: bad costGrowth`);
    if (!Array.isArray(up.effects) || up.effects.length === 0) err(file, `${where}: needs effects[]`);
    for (const eff of up.effects ?? []) {
      if (!UPGRADE_EFFECT_KINDS.has(eff.kind)) err(file, `${where}: unknown effect kind "${eff.kind}"`);
      if (typeof eff.perLevel !== "number") err(file, `${where}: effect needs numeric perLevel`);
      if (eff.kind === "xpMult" && eff.school !== "all" && !SCHOOLS.has(eff.school)) {
        err(file, `${where}: xpMult names unknown school "${eff.school}"`);
      }
    }
  }

  for (const topic of pack.journalTopics ?? []) {
    const where = `journalTopic ${topic.id}`;
    if (!topic.id || !topic.title || !topic.entryText) err(file, `${where}: missing id/title/entryText`);
    if (!JOURNAL_CATEGORIES.has(topic.category)) err(file, `${where}: unknown category "${topic.category}"`);
  }

  for (const lore of pack.loreFragments ?? []) {
    if (!lore.id || !lore.title || !lore.text) err(file, `lore ${lore.id}: missing id/title/text`);
  }

  for (const res of pack.resources ?? []) {
    if (!res.id || !res.displayName) err(file, `resource ${res.id}: missing id/displayName`);
  }

  for (const npc of pack.npcs ?? []) {
    if (!npc.id || !npc.name) err(file, `npc ${npc.id}: missing id/name`);
    if (!NPC_ROLES.has(npc.role)) err(file, `npc ${npc.id}: unknown role "${npc.role}"`);
  }
}

/** Cross-pack reference check: ids only resolve once every pack is loaded. */
function checkReferences(packs) {
  const all = (key) => packs.flatMap(([, p]) => p?.[key] ?? []);
  const ids = (key) => new Set(all(key).map((x) => x.id));
  const regions = ids("regions"), resources = ids("resources"), actions = ids("actions");
  const dialogues = ids("dialogues"), topics = ids("journalTopics"), lore = ids("loreFragments");
  const generators = ids("generators"), deposits = ids("deposits"), upgrades = ids("muscleMemoryUpgrades");

  const need = (set, id, file, where, kind) => {
    if (id !== undefined && !set.has(id)) err(file, `${where}: unknown ${kind} "${id}"`);
  };

  for (const [file, pack] of packs) {
    for (const region of pack?.regions ?? []) {
      for (const e of region.travelEdges ?? []) need(regions, e.toRegionId, file, `region ${region.id}`, "region");
      for (const g of region.generatorsAvailable ?? []) need(generators, g, file, `region ${region.id}`, "generator");
    }
    for (const action of pack?.actions ?? []) {
      need(regions, action.regionId, file, `action ${action.id}`, "region");
      need(deposits, action.depositId, file, `action ${action.id}`, "deposit");
      if ((action.depositId === undefined) !== (action.actionKind === undefined)) {
        err(file, `action ${action.id}: depositId and actionKind must be set together`);
      }
      if (action.actionKind !== undefined && !ACTION_KINDS.has(action.actionKind)) {
        err(file, `action ${action.id}: unknown actionKind "${action.actionKind}"`);
      }
      for (const m of action.methods ?? []) {
        for (const c of m.costs ?? []) need(resources, c.resourceId, file, `action ${action.id}`, "resource");
        for (const gr of m.grants ?? []) {
          if (gr.type === "resource") need(resources, gr.resourceId, file, `action ${action.id}`, "resource");
        }
      }
    }
    for (const dep of pack?.deposits ?? []) {
      need(regions, dep.regionId, file, `deposit ${dep.id}`, "region");
      need(resources, dep.resourceId, file, `deposit ${dep.id}`, "resource");
    }
    for (const gen of pack?.generators ?? []) {
      for (const c of gen.baseCost ?? []) need(resources, c.resourceId, file, `generator ${gen.id}`, "resource");
      for (const o of gen.outputs ?? []) need(resources, o.resourceId, file, `generator ${gen.id}`, "resource");
      for (const i of gen.inputs ?? []) need(resources, i.resourceId, file, `generator ${gen.id}`, "resource");
    }
    for (const up of pack?.muscleMemoryUpgrades ?? []) {
      for (const r of up.requires ?? []) need(upgrades, r.upgradeId, file, `mmUpgrade ${up.id}`, "upgrade");
      for (const eff of up.effects ?? []) {
        if (eff.kind === "yieldMult") need(resources, eff.resourceId, file, `mmUpgrade ${up.id}`, "resource");
      }
    }
    const refEffects = (where, effects) => {
      for (const e of effects ?? []) {
        if (e.type === "showDialogue") need(dialogues, e.dialogueId, file, where, "dialogue");
        if (e.type === "grantJournal") need(topics, e.topicId, file, where, "journalTopic");
        if (e.type === "grantLore") need(lore, e.loreId, file, where, "loreFragment");
        if (e.type === "unlockAction") need(actions, e.actionId, file, where, "action");
        if (e.type === "unlockRegion") need(regions, e.regionId, file, where, "region");
        if (e.type === "grantResource") need(resources, e.resourceId, file, where, "resource");
      }
    };
    for (const evt of pack?.storyEvents ?? []) {
      refEffects(`event ${evt.id}`, evt.effects);
      if (evt.trigger?.type === "location") need(regions, evt.trigger.regionId, file, `event ${evt.id}`, "region");
      if (evt.trigger?.type === "actionPerformed") need(actions, evt.trigger.actionId, file, `event ${evt.id}`, "action");
      if (evt.trigger?.type === "resourceThreshold") need(resources, evt.trigger.resourceId, file, `event ${evt.id}`, "resource");
    }
    for (const dlg of pack?.dialogues ?? []) {
      for (const line of dlg.lines ?? []) {
        for (const ch of line.choices ?? []) refEffects(`dialogue ${dlg.id}`, ch.effects);
      }
    }
    for (const school of pack?.schools ?? []) {
      for (const tier of school.tiers ?? []) {
        for (const a of tier.unlocksActions ?? []) need(actions, a, file, `school ${school.id} tier ${tier.tier}`, "action");
        for (const g of tier.unlocksGenerators ?? []) need(generators, g, file, `school ${school.id} tier ${tier.tier}`, "generator");
      }
    }
  }

  // Exactly one prologue start and one ordinary start, or the loop has nowhere to begin.
  const starts = all("regions").filter((r) => r.startingRegion).length;
  if (starts !== 1) err("regions", `expected exactly 1 startingRegion, found ${starts}`);
  const prologues = all("regions").filter((r) => r.prologueStartingRegion).length;
  if (prologues > 1) err("regions", `at most 1 prologueStartingRegion, found ${prologues}`);
}

const UPGRADE_EFFECT_KINDS = new Set(["timeMult", "yieldMult", "xpMult"]);
const JOURNAL_CATEGORIES = new Set(["intel", "lore", "people", "places"]);
const NPC_ROLES = new Set(["best_friend", "antagonist", "minor"]);
const ACTION_KINDS = new Set(["search", "gather"]);

const manifest = load("src/content/manifest.json");
const balance = load("src/content/balance.json");
if (balance) {
  for (const key of ["timeScale", "doomClockTotalSec", "offlineCapRealSec", "autosaveIntervalRealSec", "xpSourceMultipliers", "aptitude", "muscleMemory", "search", "loopHistoryCap"]) {
    if (!(key in balance)) err("balance.json", `missing "${key}"`);
  }
  if (balance.search) {
    if (typeof balance.search.timeGrowth !== "number" || balance.search.timeGrowth < 1) {
      err("balance.json", "search.timeGrowth must be a number >= 1");
    }
    if (typeof balance.search.defaultMaxSearchesPerLoop !== "number" || balance.search.defaultMaxSearchesPerLoop < 1) {
      err("balance.json", "search.defaultMaxSearchesPerLoop must be a number >= 1");
    }
  }
}

const PACK_FILES = {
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
      const key = `${list}:${item.id}`;
      if (seenIds.has(key)) err(file, `duplicate id across packs: ${key}`);
      seenIds.add(key);
    }
  }
}

for (const packId of manifest?.packs ?? []) {
  const files = PACK_FILES[packId];
  if (!files) { err("manifest.json", `no known files for pack "${packId}"`); continue; }
  for (const file of files) loadValidatedPack(file);
}
for (const file of EXTRA_PACK_FILES) loadValidatedPack(file);

checkReferences(loadedPacks);

if (errors.length > 0) {
  console.error(`✗ Content validation failed (${errors.length} error${errors.length === 1 ? "" : "s"}):`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log(`✓ Content valid: ${manifest?.packs.length ?? 0} packs, ${seenIds.size} content entries.`);
