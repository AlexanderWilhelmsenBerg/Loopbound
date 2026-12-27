// Compare the independent, playable JRPG adaptations with the incremental journal.
import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";

const read = path => JSON.parse(readFileSync(new URL("../../../" + path, import.meta.url), "utf8"));
const { quests: reference } = read("src/content/journal-authoring.json");
const quests = read("games/hollow/field/quests.json");
const areas = read("games/hollow/field/areas.json");
assert.deepEqual(Object.keys(quests).sort(), reference.map(q => q.id).sort());
const sites = Object.values(areas).flatMap(area => Object.keys(area.sites));
assert.equal(new Set(sites).size, sites.length, "Duplicate interaction site");
const steps = Object.values(quests).flatMap(q => q.steps);
const facts = new Set(steps.map(step => step.id));
assert.equal(facts.size, steps.length, "Duplicate discovery");
// The native Questify checks walk each graph and validate titles, objective
// text, discovery keys and reachability against the interaction records.
for (const [key,quest] of Object.entries(quests)) {
  assert.ok(quest.steps.length && existsSync(new URL("../../../games/hollow/field/quests/"+key+".tres",import.meta.url)),key);
  for (const id of quest.requires ?? []) assert.ok(facts.has(id), id);
  for (const step of quest.steps) {
    assert.ok(step.verb && step.note && sites.includes(step.site), step.id);
    if (step.to) assert.ok(areas[step.to], step.to);
    for (const id of step.needs ?? []) assert.ok(facts.has(id) && step.blocked, id);
    if (step.trial) {
      assert.ok(quest.steps.some(s => s.id === step.trial.clue));
      assert.ok(step.trial.options[step.trial.answer] && step.trial.lesson, step.id);
    }
  }
}
console.log(`Matched ${reference.length} quests, ${steps.length} objectives and ${Object.keys(areas).length} areas.`);

// A local story may offer a different trip or line without completing a
// Questify objective. A misspelled prerequisite would silently hide it.
const life = read("games/hollow/field/local_life.json");
const known = new Set([...facts, ...Object.values(areas).flatMap(area => Object.keys(area.observations ?? {}))]);
function register(id) {
  assert.match(id, /^[a-z][a-z0-9_]+$/);
  assert(!known.has(id) && !sites.includes(id), "Discovery already used: " + id);
  known.add(id);
}
for (const moment of life.moments) {
  register(moment.key);
  assert(sites.includes(moment.site) && moment.verb && moment.note && moment.minutes, moment.key);
}
for (const [step, branches] of Object.entries(life.outcomes)) {
  assert(facts.has(step) && branches.length, step);
  for (const branch of branches) if (branch.signal) register(branch.signal);
}
for (const id of life.memories) assert(known.has(id), "Unknown memory " + id);
for (const rule of [...life.moments, ...Object.values(life.outcomes).flat()]) {
  const label = rule.key ?? rule.note ?? rule.signal;
  for (const id of [...(rule.need ?? []), ...(rule.unless ?? [])]) {
    assert(known.has(id) && id !== rule.key, "Unknown or circular condition " + id);
  }
  if (rule.remember) assert(life.memories.includes(rule.remember), label);
  if (rule.hours) {
    assert(rule.hours.length === 2 && rule.hours[0] !== rule.hours[1], label);
    for (const hour of rule.hours) assert(Number.isInteger(hour) && hour >= 0 && hour < 24, label);
  }
}
for (const rule of [...steps, ...life.moments, ...Object.values(life.outcomes).flat()]) {
  if ("minutes" in rule) assert(Number.isInteger(rule.minutes) && rule.minutes > 0, rule.id ?? rule.key ?? rule.signal);
}
console.log("Local stories checked:", life.moments.length, "encounters and", life.memories.length, "memories.");
