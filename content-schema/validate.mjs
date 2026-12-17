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
const candidate = process.env.LOOPBOUND_CANDIDATE_JSON === "1"
  ? JSON.parse(readFileSync(0, "utf8")) : null;
const errors = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const hasOwn = (record, key) => Object.prototype.hasOwnProperty.call(record, key);

function load(rel) {
  try {
    return candidate?.path === rel ? candidate.value : JSON.parse(readFileSync(join(root, rel), "utf8"));
  } catch (e) {
    err(rel, `unreadable/invalid JSON — ${e.message}`);
    return null;
  }
}

const TRIGGER_TYPES = new Set([
  "stateRestored", "loopStart", "location", "actionPerformed", "actionStarted", "actionCancelled", "travelStarted", "flagSet",
  "inLoopTimeAtLeast", "inLoopBoundary", "scheduledBoundary", "catastropheDeadlineReached",
  "resourceThreshold", "aptitudeAtLeast", "explorationAtLeast",
]);
const EFFECT_TYPES = new Set([
  "setFlag", "setLoopFlag", "showDialogue", "grantLore", "grantJournal",
  "unlockAction", "unlockRegion", "grantResource", "grantAptitudeXp",
  "grantMuscleMemory", "grantRecipe", "raiseSkillCeilingAtLeast", "teachMagicSense", "magicInstability", "transitionLoopState",
  "interruptActiveTask", "forceAction", "beginLoopClock", "scheduleBoundary", "endLoop", "log", "notable",
  "playMusicCue", "achievement",
]);
const CONDITION_TYPES = new Set([
  "flag", "loopFlag", "aptitudeAtLeast", "aptitudeBelow", "journalTopic",
  "loopNumberAtLeast", "resourceAtLeast", "journalTopicCountAtLeast",
  "loopState", "loreKnown", "region", "skillAtLeast", "skillKnown", "skillRankAtLeast", "skillRankBelow", "skillCeilingBelow", "skillCeilingAtLeast", "skillAtCurrentCeiling",
  "healthBelow", "needAbove",
]);
const SOURCE_TYPES = new Set(["instruction", "dedicatedStudy", "appliedUse", "passiveExposure"]);
const SCHOOLS = new Set([
  "evocation", "glyphs", "magitek", "manaControl", "life", "manaFusion", "transmutation",
]);

function checkConditions(file, where, conditions) {
  if (conditions === undefined) return;
  if (!Array.isArray(conditions)) {
    err(file, `${where}: conditions must be an array`);
    return;
  }

  const finiteAtLeast = (value, min, label, exclusive = false) => {
    const invalid =
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      (exclusive ? value <= min : value < min);
    if (invalid) {
      err(file, `${label} must be a finite number ${exclusive ? ">" : ">="} ${min}`);
      return false;
    }
    return true;
  };

  for (const [index, c] of conditions.entries()) {
    const at = `${where} condition[${index}]`;
    if (!c || typeof c !== "object" || Array.isArray(c)) {
      err(file, `${at}: must be a condition object`);
      continue;
    }
    if (!CONDITION_TYPES.has(c.type)) {
      err(file, `${at}: unknown condition type "${c.type}"`);
      continue;
    }

    if (c.type === "flag" || c.type === "loopFlag") {
      if (typeof c.flag !== "string" || c.flag.trim().length === 0) {
        err(file, `${at}: ${c.type} needs a non-empty flag`);
      }
      if (
        typeof c.equals !== "boolean" &&
        typeof c.equals !== "string" &&
        typeof c.equals !== "number"
      ) {
        err(file, `${at}: ${c.type} needs a scalar equals value`);
      }
    }

    if (c.type === "aptitudeAtLeast" || c.type === "aptitudeBelow") {
      if (typeof c.school !== "string" || !SCHOOLS.has(c.school)) {
        err(file, `${at}: unknown school "${c.school}"`);
      }
      finiteAtLeast(c.level, 0, `${at}: ${c.type} level`);
    }

    if (c.type === "journalTopic") {
      if (typeof c.topicId !== "string" || c.topicId.trim().length === 0) {
        err(file, `${at}: journalTopic needs a non-empty topicId`);
      }
      if (c.fromEarlierLoop !== undefined && typeof c.fromEarlierLoop !== "boolean") {
        err(file, `${at}: journalTopic fromEarlierLoop must be a boolean`);
      }
    }
    if (c.type === "loopState") {
      if (typeof c.machineId !== "string" || c.machineId.trim().length === 0) {
        err(file, `${at}: loopState needs a non-empty machineId`);
      }
      if (typeof c.state !== "string" || c.state.trim().length === 0) {
        err(file, `${at}: loopState needs a non-empty state`);
      }
    }
    if (c.type === "loreKnown") {
      if (typeof c.loreId !== "string" || c.loreId.trim().length === 0) {
        err(file, `${at}: loreKnown needs a non-empty loreId`);
      }
    }

    if (c.type === "loopNumberAtLeast") {
      finiteAtLeast(c.loop, 1, `${at}: loopNumberAtLeast loop`);
    }

    if (c.type === "resourceAtLeast") {
      if (typeof c.resourceId !== "string" || c.resourceId.trim().length === 0) {
        err(file, `${at}: resourceAtLeast needs a non-empty resourceId`);
      }
      finiteAtLeast(c.amount, 0, `${at}: resourceAtLeast amount`);
    }

    if (c.type === "journalTopicCountAtLeast") {
      if (typeof c.prefix !== "string" || c.prefix.length === 0) {
        err(file, `${at}: journalTopicCountAtLeast needs a non-empty prefix`);
      }
      if (c.prefix === "evidence_") {
        err(file, `${at}: evidence_ cannot be used as a technical proof count gate`);
      }
      finiteAtLeast(c.count, 0, `${at}: journalTopicCountAtLeast count`);
    }

    if (c.type === "region") {
      if (typeof c.regionId !== "string" || c.regionId.trim().length === 0) {
        err(file, `${at}: region needs a non-empty regionId`);
      }
    }

    if (
      c.type === "skillAtLeast" ||
      c.type === "skillKnown" ||
      c.type === "skillRankAtLeast" ||
      c.type === "skillRankBelow" ||
      c.type === "skillCeilingBelow" ||
      c.type === "skillCeilingAtLeast" ||
      c.type === "skillAtCurrentCeiling"
    ) {
      if (typeof c.skillId !== "string" || c.skillId.trim().length === 0) {
        err(file, `${at}: ${c.type} needs non-empty skillId`);
      }
    }

    if (c.type === "skillAtLeast") {
      if (
        typeof c.competence !== "number" ||
        !Number.isFinite(c.competence) ||
        c.competence <= 0
      ) {
        err(
          file,
          `${at}: skillAtLeast competence must be a finite number greater than zero`,
        );
      }
    }
    if ((c.type === "skillRankAtLeast" || c.type === "skillRankBelow") && !["Beginner", "Intermediate", "Expert", "Master", "Grandmaster"].includes(c.rank)) {
      err(file, `${at}: ${c.type} needs a defined Skill rank`);
    }

    if (c.type === "skillCeilingBelow" || c.type === "skillCeilingAtLeast") {
      const competenceMax = balance?.skillLearning?.competenceMax;
      if (finiteAtLeast(c.value, 0, `${at}: ${c.type} value`, true)) {
        if (Number.isFinite(competenceMax) && c.value > competenceMax) {
          err(
            file,
            `${at}: ${c.type} value must be <= skillLearning.competenceMax`,
          );
        }
      }
    }
    if (c.type === "healthBelow") {
      if (
        typeof c.value !== "number" ||
        !Number.isFinite(c.value) ||
        c.value < 0 ||
        c.value > 100
      ) {
        err(file, `${at}: healthBelow value must be finite and within 0..100`);
      }
    }
    if (c.type === "needAbove") {
      if (c.need !== "hydration" && c.need !== "satiety") {
        err(file, `${at}: needAbove need must be "hydration" or "satiety"`);
      }
      if (
        typeof c.value !== "number" ||
        !Number.isFinite(c.value) ||
        c.value < 0 ||
        c.value > 100
      ) {
        err(file, `${at}: needAbove value must be finite and within 0..100`);
      }
    }
  }
}

function checkRescueEffects(file, where, effects) {
  const list = effects ?? [];
  const preventsCoupling = list.some(
    (effect) =>
      effect?.type === "transitionLoopState" &&
      effect.machineId === "terminal_coupling" &&
      effect.to === "prevented"
  );
  if (!preventsCoupling) return;
  if (list.some((effect) => effect?.type === "endLoop")) {
    err(file, `${where}: successful rescue cannot end the loop`);
  }
  if (
    list.some(
      (effect) =>
        effect?.type === "setFlag" &&
        effect.flag === "campaignComplete" &&
        effect.value === true
    )
  ) {
    err(file, `${where}: successful rescue cannot set legacy campaignComplete`);
  }
}

function checkEffects(file, where, effects) {
  for (const e of effects ?? []) {
    if (!EFFECT_TYPES.has(e.type)) err(file, `${where}: unknown effect type "${e.type}"`);
    if (e.type === "magicInstability") {
      if (!Number.isSafeInteger(e.delta) || e.delta === 0 || Math.abs(e.delta) > 100) {
        err(file, `${where}: requires a non-zero integer magicInstability delta between -100 and 100`);
      }
      if (e.deathHeadline !== undefined && (typeof e.deathHeadline !== "string" || !e.deathHeadline.trim())) {
        err(file, `${where}: magicInstability deathHeadline must be non-blank`);
      }
    }
    if (e.type === "grantAptitudeXp") {
      if (!SCHOOLS.has(e.school)) err(file, `${where}: unknown school "${e.school}"`);
      if (!SOURCE_TYPES.has(e.sourceType)) err(file, `${where}: unknown sourceType "${e.sourceType}"`);
    }
    if (e.type === "transitionLoopState") {
      if (typeof e.machineId !== "string" || e.machineId.trim().length === 0) {
        err(file, `${where}: transitionLoopState needs non-empty machineId`);
      }
      if (typeof e.to !== "string" || e.to.trim().length === 0) {
        err(file, `${where}: transitionLoopState needs non-empty to state`);
      }
    }
    if (e.type === "interruptActiveTask") {
      if (
        e.actionId !== undefined &&
        (typeof e.actionId !== "string" || e.actionId.trim().length === 0)
      ) {
        err(file, `${where}: interruptActiveTask actionId must be non-empty when present`);
      }
      if (e.methodIds !== undefined) {
        if (
          !Array.isArray(e.methodIds) ||
          e.methodIds.length === 0 ||
          e.methodIds.some((id) => typeof id !== "string" || id.trim().length === 0)
        ) {
          err(file, `${where}: interruptActiveTask methodIds must be non-empty method ids when present`);
        }
      }
      if (
        e.logText !== undefined &&
        (typeof e.logText !== "string" || e.logText.trim().length === 0)
      ) {
        err(file, `${where}: interruptActiveTask logText must be non-blank when present`);
      }
    }
    if (e.type === "scheduleBoundary") {
      if (typeof e.boundaryId !== "string" || e.boundaryId.trim().length === 0) {
        err(file, `${where}: scheduleBoundary needs a non-empty boundaryId`);
      }
      if (typeof e.delaySec !== "number" || !Number.isFinite(e.delaySec) || e.delaySec < 0) {
        err(file, `${where}: scheduleBoundary delaySec must be finite and non-negative`);
      }
    }
    if (e.type === "forceAction") {
      if (e.autoStart !== undefined && typeof e.autoStart !== "boolean") err(file, `${where}: forceAction autoStart must be boolean`);
      if (typeof e.actionId !== "string" || e.actionId.trim().length === 0) {
        err(file, `${where}: forceAction needs a non-empty actionId`);
      }
      if (e.unavailableEndLoop !== undefined) {
        const fallback = e.unavailableEndLoop;
        if (!fallback || typeof fallback !== "object" || Array.isArray(fallback)) {
          err(file, `${where}: forceAction unavailableEndLoop must be an object when present`);
        } else {
          if (!["death", "voluntary_reset", "objective_complete", "doom_clock_expired"].includes(fallback.cause)) {
            err(file, `${where}: forceAction unavailableEndLoop has invalid cause`);
          }
          if (typeof fallback.headline !== "string" || fallback.headline.trim().length === 0) {
            err(file, `${where}: forceAction unavailableEndLoop headline must be non-blank`);
          }
        }
      }
    }
    if (e.type === "raiseSkillCeilingAtLeast") {
      const competenceMax = balance?.skillLearning?.instructionCap ?? balance?.skillLearning?.competenceMax;
      if (typeof e.skillId !== "string" || e.skillId.trim().length === 0) {
        err(file, `${where}: raiseSkillCeilingAtLeast needs non-empty skillId`);
      }
      if (
        typeof e.value !== "number" ||
        !Number.isFinite(e.value) ||
        e.value <= 0 ||
        (Number.isFinite(competenceMax) && e.value > competenceMax)
      ) {
        err(file, `${where}: raiseSkillCeilingAtLeast value must be finite, > 0 and within the instruction cap`);
      }
    }
  }
}

function checkPack(file, pack) {
  if (!pack) return;
  if (typeof pack.packId !== "string") err(file, "missing packId");
  if (typeof pack.version !== "number") err(file, "missing version");

  for (const skill of pack.skills ?? []) {
    const where = `skill ${String(skill?.id ?? "?")}`;
    if (!skill || typeof skill.id !== "string" || skill.id.trim().length === 0) err(file, `${where}: id must be a non-empty string`);
    if (typeof skill?.name !== "string" || skill.name.trim().length === 0) err(file, `${where}: name must be a non-blank string`);
    if (typeof skill?.description !== "string" || skill.description.trim().length === 0) err(file, `${where}: description must be a non-blank string`);
  }


  for (const machine of pack.loopStateMachines ?? []) {
    const where = `loopStateMachine ${String(machine?.id ?? "?")}`;
    if (!machine || typeof machine.id !== "string" || machine.id.trim().length === 0) {
      err(file, `${where}: id must be non-empty`);
      continue;
    }
    if (!Array.isArray(machine.states) || machine.states.length === 0) {
      err(file, `${where}: needs states[]`);
      continue;
    }
    const states = new Set(machine.states);
    if (states.size !== machine.states.length || [...states].some((state) => typeof state !== "string" || state.trim().length === 0)) {
      err(file, `${where}: states must be unique non-empty strings`);
    }
    if (!states.has(machine.initialState)) err(file, `${where}: initialState must be declared`);
    if (!Array.isArray(machine.transitions)) err(file, `${where}: needs transitions[]`);
    const transitionEdges = new Set();
    for (const edge of machine.transitions ?? []) {
      if (!states.has(edge?.from) || !states.has(edge?.to) || edge.from === edge.to) {
        err(file, `${where}: transition must reference distinct declared states`);
        continue;
      }
      const key = `${edge.from}->${edge.to}`;
      if (transitionEdges.has(key)) {
        err(file, `${where}: repeats transition ${key}`);
      } else {
        transitionEdges.add(key);
      }
    }
    if (machine.catastropheProfileByState !== undefined) {
      if (!machine.catastropheProfileByState || typeof machine.catastropheProfileByState !== "object" || Array.isArray(machine.catastropheProfileByState)) {
        err(file, `${where}: catastropheProfileByState must be an object`);
      } else {
        for (const state of states) {
          if (typeof machine.catastropheProfileByState[state] !== "string" || machine.catastropheProfileByState[state].trim().length === 0) {
            err(file, `${where}: state "${state}" needs a catastrophe profile id`);
          }
        }
      }
    }
  }

  for (const profile of pack.catastropheProfiles ?? []) {
    const where = `catastropheProfile ${String(profile?.id ?? "?")}`;
    if (!profile || typeof profile.id !== "string" || profile.id.trim().length === 0) err(file, `${where}: id must be non-empty`);
    if (typeof profile?.absoluteDeadlineSec !== "number" || !Number.isFinite(profile.absoluteDeadlineSec) || profile.absoluteDeadlineSec <= 0) {
      err(file, `${where}: absoluteDeadlineSec must be finite and > 0`);
    }
    if (profile?.id === "catastrophe_uncorrected" && profile.absoluteDeadlineSec !== 172800) {
      err(file, `${where}: must remain exactly 172800 seconds from loop start`);
    }
    if (profile?.id === "catastrophe_corrected" && profile.absoluteDeadlineSec !== 432000) {
      err(file, `${where}: must remain exactly 432000 seconds from loop start`);
    }
    if (typeof profile?.expiryHeadline !== "string" || profile.expiryHeadline.trim().length === 0) {
      err(file, `${where}: expiryHeadline must be non-blank`);
    }
  }

  for (const def of pack.deadlineKnowledge ?? []) {
    const where = `deadlineKnowledge ${String(def?.id ?? "?")}`;
    if (!def || typeof def.id !== "string" || def.id.trim().length === 0) err(file, `${where}: id must be non-empty`);
    if (def?.target?.type !== "catastropheProfile" && def?.target?.type !== "boundaryEvent") {
      err(file, `${where}: target must be catastropheProfile or boundaryEvent`);
    }
    checkConditions(file, `${where} appliesWhen`, def?.appliesWhen);
    checkConditions(file, `${where} unobservedWhen`, def?.unobservedWhen);
    if (
      def?.historicalWhenInactive !== undefined &&
      typeof def.historicalWhenInactive !== "boolean"
    ) {
      err(file, `${where}: historicalWhenInactive must be boolean when present`);
    }
    if (def?.exactPrefix !== undefined && typeof def.exactPrefix !== "string") {
      err(file, `${where}: exactPrefix must be a string when present`);
    }
    if (!Array.isArray(def?.stages) || def.stages.length === 0) {
      err(file, `${where}: needs stages[]`);
    }
    const stageIds = new Set();
    const stageRanks = new Set();
    for (const stage of def?.stages ?? []) {
      if (typeof stage.id !== "string" || stage.id.trim().length === 0 || stageIds.has(stage.id)) {
        err(file, `${where}: stage ids must be unique non-empty strings`);
      } else stageIds.add(stage.id);
      if (typeof stage.rank !== "number" || !Number.isFinite(stage.rank)) {
        err(file, `${where}/${stage.id}: rank must be finite`);
      } else if (stageRanks.has(stage.rank)) {
        err(file, `${where}: stage rank ${stage.rank} must be unique`);
      } else {
        stageRanks.add(stage.rank);
      }
      if (stage.precision !== "approximate" && stage.precision !== "exact") err(file, `${where}/${stage.id}: invalid precision`);
      if (!Array.isArray(stage.conditions) || stage.conditions.length === 0) err(file, `${where}/${stage.id}: conditions must be non-empty`);
      else checkConditions(file, `${where}/${stage.id}`, stage.conditions);
      if (stage.precision === "approximate" && (typeof stage.text !== "string" || stage.text.trim().length === 0)) {
        err(file, `${where}/${stage.id}: approximate stage needs authored text`);
      }
      if (stage.precision === "exact" && stage.text !== undefined) {
        err(file, `${where}/${stage.id}: exact stage cannot author text; exact target is engine-derived`);
      }
    }
  }

  for (const action of pack.actions ?? []) {
    const where = `action ${action.id}`;
    if (action.persistentWork !== undefined) {
      const work = action.persistentWork;
      if (!work || typeof work !== "object" || Array.isArray(work) ||
        typeof work.key !== "string" || !/^(work_[a-zA-Z0-9_]+|explore_[a-zA-Z0-9_]+)$/.test(work.key) ||
        !Number.isFinite(work.goal) || work.goal <= 0 ||
        !Number.isFinite(work.unitsPerAction) || work.unitsPerAction <= 0 ||
        work.unitsPerAction > work.goal) {
        err(file, `${where}: persistentWork needs a stable work_/explore_ key, positive finite goal and unitsPerAction <= goal`);
      }
      if (work && typeof work.key === "string" && (
        action.actionKind === "explore"
          ? work.key !== `explore_${action.regionId}` || work.goal !== 100
          : !work.key.startsWith("work_")
      )) err(file, `${where}: persistentWork must use a distinct work_ research key, or its exact region survey key at goal 100`);
      if (action.repeatable === false) err(file, `${where}: persistentWork actions must be repeatable`);
      if (work?.completionEffects !== undefined) {
        if (!Array.isArray(work.completionEffects)) {
          err(file, `${where}: persistentWork.completionEffects must be an array`);
        } else {
          checkEffects(file, `${where} persistentWork completion`, work.completionEffects);
          checkRescueEffects(file, `${where} persistentWork completion`, work.completionEffects);
        }
      }
    }
    if (!action.id || !action.displayName || !action.regionId) err(file, `${where}: missing id/displayName/regionId`);
    if (!Array.isArray(action.methods) || action.methods.length === 0) err(file, `${where}: needs methods[]`);
    checkConditions(file, where, action.visibleIf);
    const methodIds = new Set();
    for (const m of action.methods ?? []) {
      if (action.persistentWork && ((m.grants?.length ?? 0) > 0 || m.onceSolvedFlag)) {
        err(file, `${where}/${m.id}: work milestones and project completion must own rewards; methods cannot grant resources or onceSolved flags`);
      }
      if (typeof m.id !== "string" || m.id.trim().length === 0) {
        err(file, `${where}: method id must be a non-blank string`);
      } else if (methodIds.has(m.id)) {
        err(file, `${where}: duplicate method id "${m.id}"`);
      } else {
        methodIds.add(m.id);
      }
      if (!m.id || !m.primaryStat || !m.animationCategory) err(file, `${where}/${m.id}: missing id/primaryStat/animationCategory`);
      if (typeof m.baseTimeCostSec !== "number" || m.baseTimeCostSec <= 0) err(file, `${where}/${m.id}: bad baseTimeCostSec`);
      if (m.onceSolvedFlag && typeof m.onceSolvedTimeCostSec !== "number") err(file, `${where}/${m.id}: onceSolvedFlag needs onceSolvedTimeCostSec`);
      if (m.lockedHint !== undefined) {
        if (typeof m.lockedHint !== "string" || m.lockedHint.length === 0) err(file, `${where}/${m.id}: lockedHint must be a non-empty string`);
        if (!Array.isArray(m.requirements) || m.requirements.length === 0) err(file, `${where}/${m.id}: lockedHint needs requirements[] to be locked by`);
      }
      if (m.discoveredIf !== undefined) {
        if (!Array.isArray(m.discoveredIf) || m.discoveredIf.length === 0) {
          err(file, `${where}/${m.id}: discoveredIf must be a non-empty condition array; omit it for legacy behavior`);
        } else {
          checkConditions(file, `${where}/${m.id} discoveredIf`, m.discoveredIf);
        }
      }
      checkConditions(file, `${where}/${m.id} requirements`, m.requirements);
      for (const c of Array.isArray(m.requirements) ? m.requirements : []) {
        if (c?.unmetHint !== undefined && (typeof c.unmetHint !== "string" || !c.unmetHint.trim())) {
          err(file, `${where}/${m.id}: unmetHint must be a non-blank string`);
        }
      }
      if (Array.isArray(m.discoveredIf) && Array.isArray(m.requirements)) {
        const discoveryFlags = new Map(
          m.discoveredIf
            .filter((c) => (c.type === "flag" || c.type === "loopFlag") && typeof c.flag === "string")
            .map((c) => [`${c.type}:${c.flag}`, c.equals])
        );
        for (const c of m.requirements) {
          if ((c.type === "flag" || c.type === "loopFlag") && typeof c.flag === "string") {
            const key = `${c.type}:${c.flag}`;
            if (discoveryFlags.has(key) && discoveryFlags.get(key) !== c.equals) {
              err(file, `${where}/${m.id}: contradictory discovery/availability condition for "${c.flag}"`);
            }
          }
        }
      }
      if (m.danger !== undefined) {
        if (m.danger?.knownIf !== undefined) {
          if (!Array.isArray(m.danger.knownIf) || m.danger.knownIf.length === 0) err(file, `${where}/${m.id}: danger.knownIf must be non-empty`);
          else checkConditions(file, `${where}/${m.id} danger.knownIf`, m.danger.knownIf);
        }
        if (m.danger?.knownWarning !== undefined && (typeof m.danger.knownWarning !== "string" || !m.danger.knownWarning.trim())) err(file, `${where}/${m.id}: danger.knownWarning must be non-blank`);
        if (!m.danger || typeof m.danger !== "object" || Array.isArray(m.danger)) {
          err(file, `${where}/${m.id}: danger must be an object`);
        } else {
          if (
            typeof m.danger.healthDamagePerHour !== "number" ||
            !Number.isFinite(m.danger.healthDamagePerHour) ||
            m.danger.healthDamagePerHour <= 0
          ) {
            err(file, `${where}/${m.id}: danger.healthDamagePerHour must be finite and > 0`);
          }
          if (m.danger.disclosure !== "known" && m.danger.disclosure !== "onFirstLoss") {
            err(file, `${where}/${m.id}: danger.disclosure must be "known" or "onFirstLoss"`);
          }
          if (
            m.danger.deathHeadline !== undefined &&
            (typeof m.danger.deathHeadline !== "string" || m.danger.deathHeadline.trim().length === 0)
          ) {
            err(file, `${where}/${m.id}: danger.deathHeadline must be non-blank when present`);
          }
        }
      }
      if (m.practice !== undefined) {
        if (!m.practice || typeof m.practice !== "object" || Array.isArray(m.practice)) {
          err(file, `${where}/${m.id}: practice must be an object`);
        } else {
          if (typeof m.practice.repId !== "string" || m.practice.repId.trim().length === 0) {
            err(file, `${where}/${m.id}: practice.repId must be non-empty`);
          }
          if (
            typeof m.practice.repsPerLoopSec !== "number" ||
            !Number.isFinite(m.practice.repsPerLoopSec) ||
            m.practice.repsPerLoopSec <= 0
          ) {
            err(file, `${where}/${m.id}: practice.repsPerLoopSec must be finite and > 0`);
          }
          if (Object.prototype.hasOwnProperty.call(m.practice, "failure")) {
            err(file, `${where}/${m.id}: practice.failure is obsolete; use danger`);
          }
        }
      }
      if (m.skillRelationship !== undefined) {
        const relationship = m.skillRelationship;
        if (!relationship || typeof relationship !== "object" || Array.isArray(relationship)) {
          err(file, `${where}/${m.id}: skillRelationship must be an object`);
        } else {
          if (typeof relationship.skillId !== "string" || relationship.skillId.trim().length === 0) {
            err(file, `${where}/${m.id}: skillRelationship needs non-empty skillId`);
          }
          if (relationship.performance !== "time" && relationship.performance !== "none") {
            err(file, `${where}/${m.id}: skillRelationship performance must be "time" or "none"`);
          }
          if (relationship.doubleSpeedEvery !== undefined &&
            (relationship.performance !== "time" || !Number.isFinite(relationship.doubleSpeedEvery) || relationship.doubleSpeedEvery <= 0)) {
            err(file, `${where}/${m.id}: doubleSpeedEvery requires time performance and a finite positive interval`);
          }
          if (relationship.pursuitSecPerCompetence !== undefined &&
            (relationship.performance !== "none" || !Number.isFinite(relationship.pursuitSecPerCompetence) || relationship.pursuitSecPerCompetence <= 0)) {
            err(file, `${where}/${m.id}: pursuitSecPerCompetence requires a positive number and no time performance`);
          }
          if (relationship.practice !== undefined) {
            const practice = relationship.practice;
            if (!practice || typeof practice !== "object" || Array.isArray(practice)) {
              err(file, `${where}/${m.id}: skillRelationship practice must be an object`);
            } else {
              if (typeof practice.quality !== "number" || !Number.isFinite(practice.quality) || practice.quality <= 0) {
                err(file, `${where}/${m.id}: Skill practice quality must be a finite number greater than zero`);
              }
              if (typeof practice.challengeProfileId !== "string" || practice.challengeProfileId.trim().length === 0) {
                err(file, `${where}/${m.id}: Skill practice needs non-empty challengeProfileId`);
              }
            }
          }
        }
      }
      let instabilityDeclarations = 0;
      for (const grant of m.grants ?? []) {
        if (grant.type === "magicInstability" && (++instabilityDeclarations > 1 ||
          !Number.isSafeInteger(grant.delta) || grant.delta === 0 || Math.abs(grant.delta) > 100)) {
          err(file, `${where}/${m.id}: requires a single, non-zero integer magicInstability delta between -100 and 100`);
        }
        if (grant.type === "aptitudeXp" && !SOURCE_TYPES.has(grant.sourceType)) {
          err(file, `${where}/${m.id}: aptitudeXp grant missing/unknown sourceType`);
        }
        if (
          grant.type === "restoreHealth" &&
          (typeof grant.amount !== "number" || !Number.isFinite(grant.amount) || grant.amount <= 0)
        ) {
          err(file, `${where}/${m.id}: restoreHealth amount must be finite and > 0`);
        }
      }
    }
  }

  const correctedExpiryPriorities = {
    evt_catastrophe_corrected_observed: 300,
    evt_vane_acceleration_proven: 200,
    evt_act1_complete: 100,
  };
  const correctedExpiryIds = new Set(Object.keys(correctedExpiryPriorities));
  for (const evt of pack.storyEvents ?? []) {
    const where = `event ${String(evt?.id ?? "?")}`;
    if (typeof evt?.id !== "string" || evt.id.trim().length === 0) {
      err(file, `${where}: id must be a non-blank string`);
    }
    if (evt.hideActivity !== undefined && typeof evt.hideActivity !== "boolean") {
      err(file, `${where}: hideActivity must be boolean when present`);
    }
    if (evt.priority !== undefined && (typeof evt.priority !== "number" || !Number.isFinite(evt.priority))) {
      err(file, `${where}: priority must be finite when present`);
    }
    if (
      Object.prototype.hasOwnProperty.call(correctedExpiryPriorities, evt.id) &&
      evt.priority !== correctedExpiryPriorities[evt.id]
    ) {
      err(file, `${where}: must retain corrected-catastrophe priority ${correctedExpiryPriorities[evt.id]}`);
    }
    if (!evt.trigger || !TRIGGER_TYPES.has(evt.trigger.type)) err(file, `${where}: missing/unknown trigger`);
    if (
      correctedExpiryIds.has(evt.id) &&
      (evt.trigger?.type !== "catastropheDeadlineReached" ||
        evt.trigger?.profileId !== "catastrophe_corrected")
    ) {
      err(file, `${where}: must remain a catastropheDeadlineReached hook for catastrophe_corrected`);
    }
    if (evt.trigger?.type === "inLoopBoundary") {
      if (typeof evt.trigger.sec !== "number" || !Number.isFinite(evt.trigger.sec) || evt.trigger.sec < 0) {
        err(file, `${where}: inLoopBoundary sec must be finite and non-negative`);
      }
      if (evt.id === "evt_terminal_coupling_deadline" && evt.trigger.sec !== 129600) {
        err(file, `${where}: must remain exactly 129600 seconds`);
      }
      if (evt.id === "evt_old_catastrophe_window_passed" && evt.trigger.sec !== 172800) {
        err(file, `${where}: must remain exactly 172800 seconds`);
      }
    }
    if (!Array.isArray(evt.effects) || evt.effects.length === 0) err(file, `${where}: needs effects[]`);
    checkConditions(file, where, evt.conditions);
    checkEffects(file, where, evt.effects);
    checkRescueEffects(file, where, evt.effects);
  }

  for (const dlg of pack.dialogues ?? []) {
    const where = `dialogue ${dlg.id}`;
    if (!Array.isArray(dlg.lines) || dlg.lines.length === 0) err(file, `${where}: needs lines[]`);
    for (const line of dlg.lines ?? []) {
      if (typeof line.text !== "string") err(file, `${where}: line missing text`);
      for (const choice of line.choices ?? []) {
        checkEffects(file, `${where} choice "${choice.text}"`, choice.effects);
        checkRescueEffects(file, `${where} choice "${choice.text}"`, choice.effects);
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
    if (!region.startingRegion && !region.prologueStartingRegion && !Array.isArray(region.unlockCondition)) {
      err(file, `${where}: needs startingRegion, prologueStartingRegion or unlockCondition[]`);
    }
    checkConditions(file, where, region.unlockCondition);
    if (region.arrivalEncounter !== undefined) {
      if (!region.arrivalEncounter || typeof region.arrivalEncounter.actionId !== "string") err(file, `${where}: arrivalEncounter needs actionId`);
      if (region.arrivalEncounter?.safeIf !== undefined && (!Array.isArray(region.arrivalEncounter.safeIf) || !region.arrivalEncounter.safeIf.length)) err(file, `${where}: arrivalEncounter.safeIf must be non-empty`);
      else checkConditions(file, `${where} arrivalEncounter.safeIf`, region.arrivalEncounter?.safeIf);
    }
    if (region.exploration !== undefined) {
      const ex = region.exploration;
      if (typeof ex.sweepBaseTimeSec !== "number" || ex.sweepBaseTimeSec <= 0) {
        err(file, `${where}: exploration needs a positive sweepBaseTimeSec`);
      }
      checkConditions(file, `${where} exploration`, ex.visibleIf);
      if (!Array.isArray(ex.milestones) || ex.milestones.length === 0) {
        err(file, `${where}: exploration needs milestones[]`);
      }
      let previous = 0;
      for (const milestone of ex.milestones ?? []) {
        const mWhere = `${where} milestone ${milestone.id ?? "?"}`;
        if (milestone.backfillFromSurvey !== undefined && typeof milestone.backfillFromSurvey !== "boolean") {
          err(file, `${mWhere}: backfillFromSurvey must be boolean`);
        }
        if (!milestone.id || !milestone.title || !milestone.hint) {
          err(file, `${mWhere}: missing id/title/hint`);
        }
        if (typeof milestone.percent !== "number" || milestone.percent <= 0 || milestone.percent > 100) {
          err(file, `${mWhere}: percent must be within 1..100`);
        } else if (milestone.percent <= previous) {
          err(file, `${mWhere}: percent must be strictly ascending`);
        } else {
          previous = milestone.percent;
        }
        if (!Array.isArray(milestone.effects) || milestone.effects.length === 0) {
          err(file, `${mWhere}: needs effects[]`);
        }
        checkEffects(file, mWhere, milestone.effects);
        checkRescueEffects(file, mWhere, milestone.effects);
      }
      for (const hint of ex.tierHints ?? []) {
        if (typeof hint.atPercent !== "number" || typeof hint.text !== "string") {
          err(file, `${where}: bad exploration tierHint`);
        }
      }
    }
    for (const e of region.travelEdges ?? []) {
      if (
        typeof e.baseTimeCostSec !== "number" ||
        !Number.isFinite(e.baseTimeCostSec) ||
        e.baseTimeCostSec <= 0
      ) err(file, `${where}: bad edge time`);
      if (e.baseTimeOverride !== undefined) {
        const override = e.baseTimeOverride;
        const overrideWhere = `${where} edge to ${e.toRegionId ?? "?"} baseTimeOverride`;
        if (!override || typeof override !== "object" || Array.isArray(override)) {
          err(file, `${overrideWhere}: must be an object`);
        } else {
          if (!Array.isArray(override.conditions) || override.conditions.length === 0) {
            err(file, `${overrideWhere}: conditions must be a non-empty array`);
          } else {
            checkConditions(file, overrideWhere, override.conditions);
          }
          if (
            typeof override.baseTimeCostSec !== "number" ||
            !Number.isFinite(override.baseTimeCostSec) ||
            override.baseTimeCostSec <= 0
          ) {
            err(file, `${overrideWhere}: baseTimeCostSec must be finite and greater than zero`);
          }
          if (typeof override.activeLabel !== "string" || override.activeLabel.trim().length === 0) {
            err(file, `${overrideWhere}: activeLabel must be a non-blank string`);
          }
        }
      }
    }
  }

  for (const school of pack.schools ?? []) {
    if (school.nameKnownIf !== undefined) {
      if (!Array.isArray(school.nameKnownIf) || school.nameKnownIf.length === 0) err(file, `school ${school.id}: nameKnownIf must be non-empty`);
      else checkConditions(file, `school ${school.id} nameKnownIf`, school.nameKnownIf);
    }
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

  for (const topic of pack.journalTopics ?? []) {
    const where = `journalTopic ${topic.id}`;
    if (!topic.id || !topic.title || !topic.entryText) err(file, `${where}: missing id/title/entryText`);
    if (!JOURNAL_CATEGORIES.has(topic.category)) err(file, `${where}: unknown category "${topic.category}"`);
    if (topic.evidenceKind !== undefined && !["theory", "observed", "contradiction"].includes(topic.evidenceKind)) err(file, `${where}: invalid evidenceKind "${topic.evidenceKind}"`);
  }

  for (const lore of pack.loreFragments ?? []) {
    if (!lore.id || !lore.title || !lore.text) err(file, `lore ${lore.id}: missing id/title/text`);
  }

  for (const res of pack.resources ?? []) {
    const where = `resource ${res.id}`;
    if (!res.id || !res.displayName) err(file, `${where}: missing id/displayName`);
    if (res.survival !== undefined) {
      const survival = res.survival;
      if (!survival || typeof survival !== "object" || Array.isArray(survival)) {
        err(file, `${where}: survival metadata must be an object`);
      } else {
        if (survival.need !== "hydration" && survival.need !== "satiety") {
          err(file, `${where}: survival.need must be "hydration" or "satiety"`);
        }
        if (
          typeof survival.restoreAmount !== "number" ||
          !Number.isFinite(survival.restoreAmount) ||
          survival.restoreAmount <= 0 ||
          survival.restoreAmount > 100
        ) {
          err(file, `${where}: survival.restoreAmount must be finite, > 0 and <= 100`);
        }
        if (survival.usePolicy !== "routine" && survival.usePolicy !== "protected") {
          err(file, `${where}: survival.usePolicy must be "routine" or "protected"`);
        }
        if (survival.usePolicy === "routine") {
          if (
            typeof survival.routinePriority !== "number" ||
            !Number.isFinite(survival.routinePriority) ||
            !Number.isInteger(survival.routinePriority) ||
            survival.routinePriority < 0
          ) {
            err(file, `${where}: routine Survival supply needs non-negative integer routinePriority`);
          }
        } else if (survival.routinePriority !== undefined) {
          err(file, `${where}: protected Survival supply must omit routinePriority`);
        }
      }
    }
  }

  for (const npc of pack.npcs ?? []) {
    if (!npc.id || !npc.name) err(file, `npc ${npc.id}: missing id/name`);
    if (!NPC_ROLES.has(npc.role)) err(file, `npc ${npc.id}: unknown role "${npc.role}"`);
  }
}

function checkReferences(packs) {
  const all = (key) => packs.flatMap(([, p]) => p?.[key] ?? []);
  const ids = (key) => new Set(all(key).map((x) => x.id));
  const regions = ids("regions"), resources = ids("resources"), actions = ids("actions"), skills = ids("skills");
  const dialogues = ids("dialogues"), topics = ids("journalTopics"), lore = ids("loreFragments");
  const scheduledBoundaryIds = new Set(
    all("storyEvents")
      .filter((event) => event?.trigger?.type === "scheduledBoundary")
      .map((event) => event.trigger.boundaryId)
  );
  const generators = ids("generators"), deposits = ids("deposits");
  const loopStateMachines = ids("loopStateMachines"), catastropheProfiles = ids("catastropheProfiles");
  const deadlineKnowledge = ids("deadlineKnowledge");
  const machineById = new Map(all("loopStateMachines").map((machine) => [machine.id, machine]));
  const actionById = new Map(all("actions").map((action) => [action.id, action]));
  const allMethodIds = new Set(
    all("actions").flatMap((action) => (action.methods ?? []).map((method) => method.id))
  );
  const eventById = new Map(all("storyEvents").map((event) => [event.id, event]));
  const flags = new Set(packs.flatMap(([, pack]) => pack?.flagsDefined ?? []));

  const need = (set, id, file, where, kind) => {
    if (id !== undefined && !set.has(id)) err(file, `${where}: unknown ${kind} "${id}"`);
  };

  for (const [file, pack] of packs) {
    const refEffects = (where, effects) => {
      for (const e of effects ?? []) {
        if (e.type === "showDialogue") need(dialogues, e.dialogueId, file, where, "dialogue");
        if (e.type === "grantJournal") need(topics, e.topicId, file, where, "journalTopic");
        if (e.type === "grantLore") need(lore, e.loreId, file, where, "loreFragment");
        if (e.type === "unlockAction") need(actions, e.actionId, file, where, "action");
        if (e.type === "forceAction") need(actions, e.actionId, file, where, "action");
        if (e.type === "scheduleBoundary" && !scheduledBoundaryIds.has(e.boundaryId)) {
          err(file, `${where}: scheduleBoundary references unknown scheduled boundary "${e.boundaryId}"`);
        }
        if (e.type === "unlockRegion") need(regions, e.regionId, file, where, "region");
        if (e.type === "grantResource") need(resources, e.resourceId, file, where, "resource");
        if (e.type === "raiseSkillCeilingAtLeast") need(skills, e.skillId, file, where, "Skill");
        if (e.type === "setLoopFlag" && loopStateMachines.has(e.flag)) {
          err(file, `${where}: setLoopFlag cannot write loop state machine "${e.flag}"; use transitionLoopState`);
        }
        if (e.type === "transitionLoopState") {
          need(loopStateMachines, e.machineId, file, where, "loop state machine");
          const machine = machineById.get(e.machineId);
          if (machine && !machine.states?.includes(e.to)) err(file, `${where}: unknown state "${e.to}" on "${e.machineId}"`);
        }
        if (e.type === "interruptActiveTask") {
          if (e.actionId !== undefined) need(actions, e.actionId, file, where, "action");
          if (e.methodIds !== undefined && Array.isArray(e.methodIds)) {
            const action = e.actionId !== undefined ? actionById.get(e.actionId) : undefined;
            const allowed = action
              ? new Set((action.methods ?? []).map((method) => method.id))
              : allMethodIds;
            for (const methodId of e.methodIds) {
              if (!allowed.has(methodId)) {
                err(file, `${where}: unknown Method "${methodId}" for interruptActiveTask`);
              }
            }
          }
        }
      }
    };
    const refConditions = (where, node) => {
      if (Array.isArray(node)) {
        for (const child of node) refConditions(where, child);
        return;
      }
      if (!node || typeof node !== "object") return;
      if (node.type === "region") need(regions, node.regionId, file, where, "region");
      if (node.type === "journalTopic") need(topics, node.topicId, file, where, "journalTopic");
      if (node.type === "loreKnown") need(lore, node.loreId, file, where, "loreFragment");
      if (node.type === "loopState") {
        need(loopStateMachines, node.machineId, file, where, "loop state machine");
        const machine = machineById.get(node.machineId);
        if (machine && !machine.states?.includes(node.state)) err(file, `${where}: unknown state "${node.state}" on "${node.machineId}"`);
      }
      if (node.type === "resourceAtLeast") need(resources, node.resourceId, file, where, "resource");
      if (
        node.type === "skillAtLeast" ||
        node.type === "skillKnown" ||
        node.type === "skillRankAtLeast" ||
        node.type === "skillRankBelow" ||
        node.type === "skillCeilingBelow" ||
        node.type === "skillCeilingAtLeast" ||
        node.type === "skillAtCurrentCeiling"
      ) need(skills, node.skillId, file, where, "Skill");
      for (const value of Object.values(node)) refConditions(where, value);
    };
    for (const [key, label] of [
      ["actions", "action"], ["storyEvents", "event"], ["dialogues", "dialogue"],
      ["regions", "region"], ["generators", "generator"], ["schools", "school"],
    ]) {
      for (const item of pack?.[key] ?? []) refConditions(`${label} ${item.id} condition`, item);
    }

    for (const region of pack?.regions ?? []) {
      if (region.arrivalEncounter) {
        need(actions, region.arrivalEncounter.actionId, file, `region ${region.id} arrivalEncounter`, "action");
        const arrival = actionById.get(region.arrivalEncounter.actionId);
        if (arrival && arrival.regionId !== region.id) err(file, `region ${region.id}: arrival encounter must belong to destination`);
      }
      for (const e of region.travelEdges ?? []) need(regions, e.toRegionId, file, `region ${region.id}`, "region");
      for (const g of region.generatorsAvailable ?? []) need(generators, g, file, `region ${region.id}`, "generator");
      for (const milestone of region.exploration?.milestones ?? []) {
        refEffects(`region ${region.id} milestone ${milestone.id}`, milestone.effects);
      }
    }
    for (const action of pack?.actions ?? []) {
      need(regions, action.regionId, file, `action ${action.id}`, "region");
      need(deposits, action.depositId, file, `action ${action.id}`, "deposit");
      if (action.actionKind === "explore") {
        if (action.depositId !== undefined) {
          err(file, `action ${action.id}: explore actions do not own a deposit`);
        }
      } else if ((action.depositId === undefined) !== (action.actionKind === undefined)) {
        err(file, `action ${action.id}: depositId and actionKind must be set together`);
      }
      if (action.persistentWork?.completionEffects) {
        refEffects(`action ${action.id} work completion`, action.persistentWork.completionEffects);
      }
      if (action.actionKind !== undefined && !ACTION_KINDS.has(action.actionKind)) {
        err(file, `action ${action.id}: unknown actionKind "${action.actionKind}"`);
      }
      for (const m of action.methods ?? []) {
        const discoveryConditions = Array.isArray(m.discoveredIf) ? m.discoveredIf : [];
        const requirementConditions = Array.isArray(m.requirements) ? m.requirements : [];
        for (const condition of [...discoveryConditions, ...requirementConditions]) {
          if (condition?.type === "flag") {
            need(flags, condition.flag, file, `action ${action.id}/${m.id}`, "persistent flag");
          }
        }
        if (m.danger?.deathJournalTopicId !== undefined) {
          need(topics, m.danger.deathJournalTopicId, file, `action ${action.id}/${m.id} danger`, "death journal topic");
        }
        for (const c of m.costs ?? []) need(resources, c.resourceId, file, `action ${action.id}`, "resource");
        if (m.completionDeadlineKnowledgeId !== undefined) need(deadlineKnowledge, m.completionDeadlineKnowledgeId, file, `action ${action.id}/${m.id}`, "Deadline Knowledge");
        if (m.skillRelationship) {
          need(skills, m.skillRelationship.skillId, file, `action ${action.id}/${m.id}`, "Skill");
          const profileId = m.skillRelationship.practice?.challengeProfileId;
          const challengeProfiles = balance?.skillLearning?.challengeProfiles;
          if (
            profileId !== undefined &&
            (!challengeProfiles || typeof challengeProfiles !== "object" || !hasOwn(challengeProfiles, profileId))
          ) {
            err(file, `action ${action.id}/${m.id}: unknown Skill challenge profile "${profileId}"`);
          }
        }
        for (const gr of m.grants ?? []) {
          if (gr.type === "resource") need(resources, gr.resourceId, file, `action ${action.id}`, "resource");
          if (gr.type === "setLoopFlag" && loopStateMachines.has(gr.flag)) {
            err(
              file,
              `action ${action.id}/${m.id}: setLoopFlag cannot write loop state machine "${gr.flag}"; use transitionLoopState`
            );
          }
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
    for (const evt of pack?.storyEvents ?? []) {
      refEffects(`event ${evt.id}`, evt.effects);
      if (evt.trigger?.type === "location") need(regions, evt.trigger.regionId, file, `event ${evt.id}`, "region");
      if (evt.trigger?.type === "travelStarted") need(regions, evt.trigger.fromRegionId, file, `event ${evt.id}`, "region");
      if (evt.trigger?.type === "actionPerformed" || evt.trigger?.type === "actionStarted" || evt.trigger?.type === "actionCancelled") need(actions, evt.trigger.actionId, file, `event ${evt.id}`, "action");
      if (evt.trigger?.type === "resourceThreshold") need(resources, evt.trigger.resourceId, file, `event ${evt.id}`, "resource");
      if (evt.trigger?.type === "explorationAtLeast") need(regions, evt.trigger.regionId, file, `event ${evt.id}`, "region");
      if (evt.trigger?.type === "scheduledBoundary") {
        if (typeof evt.trigger.boundaryId !== "string" || evt.trigger.boundaryId.trim().length === 0) {
          err(file, `event ${evt.id}: scheduledBoundary boundaryId must be non-empty`);
        }
      }
      if (evt.trigger?.type === "catastropheDeadlineReached") {
        need(catastropheProfiles, evt.trigger.profileId, file, `event ${evt.id}`, "catastrophe profile");
        for (const effect of evt.effects ?? []) {
          if (effect.type === "transitionLoopState" || effect.type === "interruptActiveTask" || effect.type === "forceAction" || effect.type === "scheduleBoundary" || effect.type === "beginLoopClock" || effect.type === "endLoop") {
            err(file, `event ${evt.id}: catastropheDeadlineReached hooks cannot escape or mutate physical expiry`);
          }
        }
      }
    }
    for (const dlg of pack?.dialogues ?? []) {
      for (const line of dlg.lines ?? []) {
        for (const ch of line.choices ?? []) refEffects(`dialogue ${dlg.id}`, ch.effects);
      }
    }

    for (const machine of pack?.loopStateMachines ?? []) {
      for (const [state, profileId] of Object.entries(machine.catastropheProfileByState ?? {})) {
        if (!machine.states?.includes(state)) err(file, `loopStateMachine ${machine.id}: maps undeclared state "${state}"`);
        need(catastropheProfiles, profileId, file, `loopStateMachine ${machine.id} state ${state}`, "catastrophe profile");
      }
    }
    for (const def of pack?.deadlineKnowledge ?? []) {
      if (def.target?.type === "catastropheProfile") {
        need(catastropheProfiles, def.target.profileId, file, `deadlineKnowledge ${def.id}`, "catastrophe profile");
      }
      if (def.target?.type === "boundaryEvent") {
        const event = eventById.get(def.target.eventId);
        if (!event || event.trigger?.type !== "inLoopBoundary") {
          err(file, `deadlineKnowledge ${def.id}: target "${def.target.eventId}" is not an inLoopBoundary event`);
        }
      }
      refConditions(`deadlineKnowledge ${def.id} appliesWhen`, def.appliesWhen);
      refConditions(`deadlineKnowledge ${def.id} unobservedWhen`, def.unobservedWhen);
      for (const stage of def.stages ?? []) refConditions(`deadlineKnowledge ${def.id} stage ${stage.id}`, stage.conditions);
    }

    for (const school of pack?.schools ?? []) {
      for (const tier of school.tiers ?? []) {
        for (const a of tier.unlocksActions ?? []) need(actions, a, file, `school ${school.id} tier ${tier.tier}`, "action");
        for (const g of tier.unlocksGenerators ?? []) need(generators, g, file, `school ${school.id} tier ${tier.tier}`, "generator");
      }
    }
  }

  const starts = all("regions").filter((r) => r.startingRegion).length;
  if (starts !== 1) err("regions", `expected exactly 1 startingRegion, found ${starts}`);
  const prologues = all("regions").filter((r) => r.prologueStartingRegion).length;
  if (prologues > 1) err("regions", `at most 1 prologueStartingRegion, found ${prologues}`);
}

const JOURNAL_CATEGORIES = new Set(["intel", "lore", "people", "places"]);
const NPC_ROLES = new Set(["best_friend", "antagonist", "minor"]);
const ACTION_KINDS = new Set(["search", "gather", "explore"]);

const manifest = load("src/content/manifest.json");
const balance = load("src/content/balance.json");
if (balance) {
  for (const key of ["timeScale", "doomClockTotalSec", "offlineCapRealSec", "autosaveIntervalRealSec", "xpSourceMultipliers", "aptitude", "muscleMemory", "mastery", "skillLearning", "survival", "search", "exploration", "loopHistoryCap"]) {
    if (!(key in balance)) err("balance.json", `missing "${key}"`);
  }
  if (
    !balance.survival ||
    typeof balance.survival !== "object" ||
    Array.isArray(balance.survival)
  ) {
    err("balance.json", "survival must be a non-null object");
  } else {
    const survival = balance.survival;
    const exact = (value, expected, where) => {
      if (typeof value !== "number" || !Number.isFinite(value) || value !== expected) {
        err("balance.json", `${where} must remain the Slice 9 value ${expected}`);
      }
    };
    exact(survival.needMax, 100, "survival.needMax");
    for (const [need, expected] of Object.entries({
      hydration: { baseDrainPerHour: 3, autoUseThreshold: 40, zeroHealthDamagePerHour: 12 },
      satiety: { baseDrainPerHour: 2, autoUseThreshold: 35, zeroHealthDamagePerHour: 4 },
    })) {
      const cfg = survival[need];
      if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) {
        err("balance.json", `survival.${need} must be an object`);
        continue;
      }
      exact(cfg.baseDrainPerHour, expected.baseDrainPerHour, `survival.${need}.baseDrainPerHour`);
      exact(cfg.autoUseThreshold, expected.autoUseThreshold, `survival.${need}.autoUseThreshold`);
      exact(cfg.zeroHealthDamagePerHour, expected.zeroHealthDamagePerHour, `survival.${need}.zeroHealthDamagePerHour`);
    }
    const expectedMultipliers = {
      None: { hydration: 0.65, satiety: 0.75 },
      Light: { hydration: 1, satiety: 1 },
      Moderate: { hydration: 1.25, satiety: 1.15 },
      Heavy: { hydration: 1.6, satiety: 1.35 },
      Extreme: { hydration: 2.1, satiety: 1.6 },
    };
    const actual = survival.exertionMultipliers;
    if (!actual || typeof actual !== "object" || Array.isArray(actual)) {
      err("balance.json", "survival.exertionMultipliers must be an object");
    } else {
      const keys = Object.keys(actual).sort();
      const expectedKeys = Object.keys(expectedMultipliers).sort();
      if (keys.join("|") !== expectedKeys.join("|")) {
        err("balance.json", "survival.exertionMultipliers must define exactly None, Light, Moderate, Heavy and Extreme");
      }
      for (const [exertion, expected] of Object.entries(expectedMultipliers)) {
        const cfg = actual[exertion];
        if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) {
          err("balance.json", `survival.exertionMultipliers.${exertion} must be an object`);
          continue;
        }
        exact(cfg.hydration, expected.hydration, `survival.exertionMultipliers.${exertion}.hydration`);
        exact(cfg.satiety, expected.satiety, `survival.exertionMultipliers.${exertion}.satiety`);
      }
    }
  }

  const taskHardCapReps = balance.mastery?.task?.hardCapReps;
  if (typeof taskHardCapReps !== "number" || !Number.isFinite(taskHardCapReps) || taskHardCapReps <= 0) {
    err("balance.json", "mastery.task.hardCapReps must be a finite number greater than zero");
  }
  if (balance.skillLearning) {
    const learning = balance.skillLearning;
    const competenceMax = learning.competenceMax;
    if (typeof competenceMax !== "number" || !Number.isFinite(competenceMax) || competenceMax <= 0 || competenceMax > 100) {
      err("balance.json", "skillLearning.competenceMax must be a finite number > 0 and <= 100");
    }
    if (learning.instructionCap !== undefined && (!Number.isFinite(learning.instructionCap) || learning.instructionCap <= 0 || learning.instructionCap > competenceMax)) {
      err("balance.json", "skillLearning.instructionCap must be positive and no greater than competenceMax");
    }
    if (typeof learning.performancePerCompetence !== "number" || !Number.isFinite(learning.performancePerCompetence) || learning.performancePerCompetence < 0) {
      err("balance.json", "skillLearning.performancePerCompetence must be a finite number >= 0");
    }
    if (typeof learning.performanceMaxSpeed !== "number" || !Number.isFinite(learning.performanceMaxSpeed) || learning.performanceMaxSpeed < 1) {
      err("balance.json", "skillLearning.performanceMaxSpeed must be a finite number >= 1");
    }
    if (typeof learning.combinedProgressionMaxSpeed !== "number" || !Number.isFinite(learning.combinedProgressionMaxSpeed) || learning.combinedProgressionMaxSpeed < 1) {
      err("balance.json", "skillLearning.combinedProgressionMaxSpeed must be a finite number >= 1");
    }
    if (!learning.skills || typeof learning.skills !== "object" || Array.isArray(learning.skills)) {
      err("balance.json", "skillLearning.skills must be an object keyed by Skill ID");
    } else {
      for (const [skillId, tuning] of Object.entries(learning.skills)) {
        const where = `skillLearning.skills.${skillId}`;
        if (!tuning || typeof tuning !== "object" || Array.isArray(tuning)) {
          err("balance.json", `${where} must be an object`);
          continue;
        }
        if (typeof tuning.selfTaughtCeiling !== "number" || !Number.isFinite(tuning.selfTaughtCeiling) || tuning.selfTaughtCeiling <= 0 || (Number.isFinite(competenceMax) && tuning.selfTaughtCeiling > competenceMax)) {
          err("balance.json", `${where}.selfTaughtCeiling must be finite, > 0 and <= skillLearning.competenceMax`);
        }
        const intermediateThreshold = tuning.intermediateThreshold ?? 50;
        if (!Number.isFinite(intermediateThreshold) ||
          intermediateThreshold <= tuning.selfTaughtCeiling || intermediateThreshold > Math.min(competenceMax, 50)) {
          err("balance.json", `${where}.intermediateThreshold must be above selfTaughtCeiling and at most the default Intermediate milestone`);
        }
        if (typeof tuning.baseRatePerEffectiveHour !== "number" || !Number.isFinite(tuning.baseRatePerEffectiveHour) || tuning.baseRatePerEffectiveHour <= 0) {
          err("balance.json", `${where}.baseRatePerEffectiveHour must be a finite number greater than zero`);
        }
        if (typeof tuning.plateauSnap !== "number" || !Number.isFinite(tuning.plateauSnap) || tuning.plateauSnap < 0 || (Number.isFinite(competenceMax) && tuning.plateauSnap > competenceMax)) {
          err("balance.json", `${where}.plateauSnap must be finite, >= 0 and <= skillLearning.competenceMax`);
        }
      }
    }
    if (!learning.challengeProfiles || typeof learning.challengeProfiles !== "object" || Array.isArray(learning.challengeProfiles)) {
      err("balance.json", "skillLearning.challengeProfiles must be an object");
    } else {
      for (const [profileId, profile] of Object.entries(learning.challengeProfiles)) {
        const where = `skillLearning.challengeProfiles.${profileId}`;
        if (profile?.kind === "adaptive") continue;
        if (profile?.kind !== "fixedCapability") {
          err("balance.json", `${where}.kind must be "adaptive" or "fixedCapability"`);
          continue;
        }
        const masteryGroups = balance.mastery?.groups;
        if (
          typeof profile.masteryGroupId !== "string" ||
          !masteryGroups ||
          !hasOwn(masteryGroups, profile.masteryGroupId)
        ) {
          err("balance.json", `${where}.masteryGroupId "${profile.masteryGroupId}" is not a mastery group`);
        }
        const full = profile.fullRelevanceAtOrBelow;
        const zero = profile.zeroRelevanceAtOrAbove;
        if (typeof full !== "number" || !Number.isFinite(full) || full < 0) {
          err("balance.json", `${where}.fullRelevanceAtOrBelow must be a finite number >= 0`);
        }
        if (typeof zero !== "number" || !Number.isFinite(zero) || zero <= full) {
          err("balance.json", `${where}.zeroRelevanceAtOrAbove must be finite and greater than fullRelevanceAtOrBelow`);
        }
        for (const key of ["exactMasteryWeight", "broadMasteryWeight"]) {
          if (typeof profile[key] !== "number" || !Number.isFinite(profile[key]) || profile[key] < 0) {
            err("balance.json", `${where}.${key} must be a finite number >= 0`);
          }
        }
      }
    }
  }
  if (balance.exploration) {
    const ex = balance.exploration;
    if (typeof ex.sweepYieldPercent !== "number" || ex.sweepYieldPercent <= 0 || ex.sweepYieldPercent > 100) {
      err("balance.json", "exploration.sweepYieldPercent must be within 0..100");
    }
    if (typeof ex.timeGrowth !== "number" || ex.timeGrowth < 1) {
      err("balance.json", "exploration.timeGrowth must be a number >= 1");
    }
    if (typeof ex.crossLoopTimePenaltyDivisor !== "number" || ex.crossLoopTimePenaltyDivisor < 1) {
      err("balance.json", "exploration.crossLoopTimePenaltyDivisor must be a number >= 1");
    }
    const masteryGroups = balance.mastery?.groups;
    if (
      typeof ex.masteryGroupId !== "string" ||
      !masteryGroups ||
      !hasOwn(masteryGroups, ex.masteryGroupId)
    ) {
      err("balance.json", `exploration.masteryGroupId "${ex.masteryGroupId}" is not a mastery group`);
    }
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
    "src/content/story/wild-herbs.json",
    "src/content/story/local-errands.json",
    "src/content/story/forest-path.json",
  ],
};
const EXTRA_PACK_FILES = ["src/content/prologue-expansion.json"];
const seenIds = new Set();
const seenWorkKeys = new Set();
const loadedPacks = [];

function loadValidatedPack(file) {
  const pack = load(file);
  checkPack(file, pack);
  loadedPacks.push([file, pack]);
  for (const action of pack?.actions ?? []) {
    const key = action.persistentWork?.key;
    if (typeof key === "string") {
      if (seenWorkKeys.has(key)) err(file, `duplicate persistentWork key across actions: ${key}`);
      seenWorkKeys.add(key);
    }
  }
  for (const list of ["actions", "regions", "generators", "storyEvents", "dialogues", "journalTopics", "loreFragments", "deposits", "resources", "skills", "loopStateMachines", "catastropheProfiles", "deadlineKnowledge"]) {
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

const controllingMachines = loadedPacks.flatMap(([, pack]) =>
  (pack?.loopStateMachines ?? []).filter((machine) => machine.catastropheProfileByState !== undefined)
);
if (controllingMachines.length > 1) {
  err("content", `only one loopStateMachine may control catastrophe profiles; found ${controllingMachines.map((machine) => machine.id).join(", ")}`);
}

const authoredMachines = new Map(
  loadedPacks.flatMap(([, pack]) => (pack?.loopStateMachines ?? []).map((machine) => [machine.id, machine]))
);
const terminalCoupling = authoredMachines.get("terminal_coupling");
if (!terminalCoupling) {
  err("content", "terminal_coupling loopStateMachine is required");
} else {
  const states = new Set(terminalCoupling.states ?? []);
  if (
    (terminalCoupling.states ?? []).length !== 3 ||
    !["unresolved", "prevented", "coupled"].every((state) => states.has(state))
  ) {
    err("content", "terminal_coupling states must remain exactly unresolved, prevented, coupled");
  }
  if (terminalCoupling.initialState !== "unresolved") {
    err("content", "terminal_coupling initialState must remain unresolved");
  }
  const edges = new Set(
    (terminalCoupling.transitions ?? []).map((edge) => `${edge.from}->${edge.to}`)
  );
  if (
    (terminalCoupling.transitions ?? []).length !== 2 ||
    !edges.has("unresolved->prevented") ||
    !edges.has("unresolved->coupled")
  ) {
    err("content", "terminal_coupling transitions must remain exactly unresolved->prevented and unresolved->coupled");
  }
  const mapping = terminalCoupling.catastropheProfileByState ?? {};
  if (
    mapping.unresolved !== "catastrophe_uncorrected" ||
    mapping.prevented !== "catastrophe_corrected" ||
    mapping.coupled !== "catastrophe_uncorrected"
  ) {
    err("content", "terminal_coupling profile mapping must remain unresolved/coupled -> catastrophe_uncorrected and prevented -> catastrophe_corrected");
  }
}

const authoredEvents = new Map(
  loadedPacks.flatMap(([, pack]) => (pack?.storyEvents ?? []).map((event) => [event.id, event]))
);
for (const eventId of [
  "evt_catastrophe_corrected_observed",
  "evt_vane_acceleration_proven",
  "evt_act1_complete",
]) {
  const event = authoredEvents.get(eventId);
  if (!event) {
    err("content", `required corrected-catastrophe event is missing: ${eventId}`);
  } else if (
    event.trigger?.type !== "catastropheDeadlineReached" ||
    event.trigger?.profileId !== "catastrophe_corrected"
  ) {
    err("content", `${eventId} must remain a catastropheDeadlineReached hook for catastrophe_corrected`);
  }
}

const authoredProfiles = new Map(
  loadedPacks.flatMap(([, pack]) => (pack?.catastropheProfiles ?? []).map((profile) => [profile.id, profile]))
);
if (authoredProfiles.get("catastrophe_uncorrected")?.absoluteDeadlineSec !== 172800) {
  err("content", "catastrophe_uncorrected must exist at exactly 172800 seconds");
}
if (authoredProfiles.get("catastrophe_corrected")?.absoluteDeadlineSec !== 432000) {
  err("content", "catastrophe_corrected must exist at exactly 432000 seconds");
}
if (balance?.doomClockTotalSec !== 172800) {
  err("balance.json", "doomClockTotalSec must remain aligned with catastrophe_uncorrected at 172800 seconds");
}

checkReferences(loadedPacks);

if (balance?.skillLearning?.skills && typeof balance.skillLearning.skills === "object" && !Array.isArray(balance.skillLearning.skills)) {
  const authoredSkills = new Set(loadedPacks.flatMap(([, pack]) => (pack?.skills ?? []).map((skill) => skill.id)));
  for (const skillId of Object.keys(balance.skillLearning.skills)) {
    if (!skillId || !authoredSkills.has(skillId)) {
      err("balance.json", `skillLearning.skills.${skillId || "<blank>"} references unknown Skill`);
    }
  }
  for (const skillId of authoredSkills) {
    if (!hasOwn(balance.skillLearning.skills, skillId)) {
      err("balance.json", `missing skillLearning.skills.${skillId} tuning`);
    }
  }
}

if (errors.length > 0) {
  console.error(`✗ Content validation failed (${errors.length} error${errors.length === 1 ? "" : "s"}):`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log(`✓ Content valid: ${manifest?.packs.length ?? 0} packs, ${seenIds.size} content entries.`);
