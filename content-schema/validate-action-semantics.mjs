#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const candidate = process.env.LOOPBOUND_CANDIDATE_JSON === "1"
  ? JSON.parse(readFileSync(0, "utf8")) : null;
const files = [
  "src/content/core.json",
  "src/content/prologue-expansion.json",
  "src/content/story/global.json",
  "src/content/story/orchard.json",
  "src/content/story/hollow.json",
  "src/content/story/bellhollow.json",
  "src/content/story/bandit-camp.json",
  "src/content/story/tower.json",
  "src/content/story/wild-herbs.json",
  "src/content/story/local-errands.json",
  "src/content/story/forest-path.json",
];
const categories = new Set([
  "Explore", "Search", "Gather", "Hunt", "Combat", "Craft", "Study", "Train",
  "Social", "Stealth", "Travel", "Rest", "Consume", "Treat", "Utility",
]);
const exertions = new Set(["None", "Light", "Moderate", "Heavy", "Extreme"]);
const persistenceValues = new Set([
  "loopLocalPhysicalOutcome", "persistentProgress", "persistentCompletion", "persistentMastery",
]);
const errors = [];
const error = (file, where, message) => errors.push(`${file}: ${where}: ${message}`);

function check(file, where, value, required) {
  if (!value || typeof value !== "object") {
    if (required) error(file, where, "missing semantic metadata");
    return;
  }
  if (value.category === undefined) {
    if (required) error(file, where, "missing category");
  } else if (!categories.has(value.category)) {
    error(file, where, `unknown category "${value.category}"`);
  }
  if (value.exertion === undefined) {
    if (required) error(file, where, "missing exertion");
  } else if (!exertions.has(value.exertion)) {
    error(file, where, `unknown exertion "${value.exertion}"`);
  }
  if (value.persistence === undefined) {
    if (required) error(file, where, "missing persistence[]");
  } else if (!Array.isArray(value.persistence)) {
    error(file, where, "persistence must be an array");
  } else {
    const seen = new Set();
    for (const semantic of value.persistence) {
      if (!persistenceValues.has(semantic)) error(file, where, `unknown persistence semantic "${semantic}"`);
      if (seen.has(semantic)) error(file, where, `duplicate persistence semantic "${semantic}"`);
      seen.add(semantic);
    }
  }
}

for (const file of files) {
  const pack = candidate?.path === file ? candidate.value : JSON.parse(readFileSync(join(root, file), "utf8"));
  for (const action of pack.actions ?? []) {
    check(file, `action ${action.id}`, action, true);
    for (const method of action.methods ?? []) {
      check(file, `action ${action.id}/${method.id}`, method, false);
      if (method.persistence !== undefined) {
        error(file, `action ${action.id}/${method.id}`, "methods cannot override persistence semantics");
      }
    }
  }
  for (const region of pack.regions ?? []) {
    for (const edge of region.travelEdges ?? []) {
      check(file, `region ${region.id} -> ${edge.toRegionId}`, edge, true);
    }
  }
  for (const school of pack.schools ?? []) {
    check(file, `school ${school.id} study`, school.studySemantics, true);
  }
}

if (errors.length > 0) {
  console.error(`✗ Action semantic validation failed (${errors.length} error${errors.length === 1 ? "" : "s"}):`);
  for (const item of errors) console.error(`  - ${item}`);
  process.exit(1);
}
console.log("✓ Action semantics valid for repository-authored content.");
