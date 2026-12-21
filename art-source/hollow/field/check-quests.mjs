// Compare the independent, playable JRPG adaptations with the incremental journal.
import { readFileSync } from "node:fs";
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
for (const quest of Object.values(quests)) {
  assert.ok(quest.title && quest.steps.length);
  for (const id of quest.requires ?? []) assert.ok(facts.has(id), id);
  for (const step of quest.steps) {
    assert.ok(step.verb && step.goal && step.note && sites.includes(step.site), step.id);
    if (step.to) assert.ok(areas[step.to], step.to);
    for (const id of step.needs ?? []) assert.ok(facts.has(id) && step.blocked, id);
    if (step.trial) {
      assert.ok(quest.steps.slice(0, quest.steps.indexOf(step)).some(s => s.id === step.trial.clue));
      assert.ok(step.trial.options[step.trial.answer] && step.trial.lesson, step.id);
    }
  }
}
console.log(`Matched ${reference.length} quests, ${steps.length} objectives and ${Object.keys(areas).length} areas.`);
