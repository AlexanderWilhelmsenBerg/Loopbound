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
}

const manifest = load("src/content/manifest.json");
const balance = load("src/content/balance.json");
if (balance) {
  for (const key of ["timeScale", "doomClockTotalSec", "offlineCapRealSec", "xpSourceMultipliers", "aptitude", "muscleMemory"]) {
    if (!(key in balance)) err("balance.json", `missing "${key}"`);
  }
}

const PACK_FILES = { core: "src/content/core.json", act1_kidnapping: "src/content/act1.json" };
const seenIds = new Set();
for (const packId of manifest?.packs ?? []) {
  const file = PACK_FILES[packId];
  if (!file) { err("manifest.json", `no known file for pack "${packId}"`); continue; }
  const pack = load(file);
  checkPack(file, pack);
  for (const list of ["actions", "regions", "generators", "storyEvents", "dialogues", "journalTopics", "loreFragments", "muscleMemoryUpgrades"]) {
    for (const item of pack?.[list] ?? []) {
      const key = `${list}:${item.id}`;
      if (seenIds.has(key)) err(file, `duplicate id across packs: ${key}`);
      seenIds.add(key);
    }
  }
}

if (errors.length > 0) {
  console.error(`✗ Content validation failed (${errors.length} error${errors.length === 1 ? "" : "s"}):`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log(`✓ Content valid: ${manifest?.packs.length ?? 0} packs, ${seenIds.size} content entries.`);
