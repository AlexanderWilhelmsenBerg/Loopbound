import type { ContentIndex, Effect, StoryEvent, XpSourceType } from "../model/content";
import type { GameState, LoopEndCause, SchoolId } from "../model/types";
import { allConditionsMet } from "./conditions";
import { canSetKnowledgeFlag } from "./magicTiers";
import { explorationProgress } from "./modifiers";
import { D } from "./num";
import { appendActivityLog, humanizeId } from "./activityLog";
import { raiseSkillCeilingAtLeast } from "./skills";
import { applyMagicInstability, rememberFatalWorking, teachMagicSense } from "./magicInstability";
import { beginLoopClock, boundaryEventSec, scheduleBoundary, transitionLoopState } from "./deadlines";

// ---------------------------------------------------------------------------
// EventEngine (spec §9.2) — a generic rules evaluator, never per-event code.
// New story beats are new JSON entries. Effects that need engine services
// (dialogue UI, ending the loop, XP with level-ups) are injected via
// EffectContext so this module stays pure and testable.
// ---------------------------------------------------------------------------

export type EffectPolicy = "normal" | "observationOnly";

export interface EffectContext {
  state: GameState;
  content: ContentIndex;
  /** Policy is part of the execution context so every nested event cascade inherits it. */
  effectPolicy?: EffectPolicy;
  showDialogue: (dialogueId: string) => void;
  endLoop: (cause: LoopEndCause, headline: string) => void;
  grantAptitudeXp: (
    school: SchoolId,
    amount: number,
    sourceType: XpSourceType,
    effectPolicy: EffectPolicy
  ) => void;
  grantResource: (resourceId: string, amount: number) => void;
  forceAction?: (actionId: string, unavailableEndLoop?: { cause: LoopEndCause; headline: string }, autoStart?: boolean) => void;
  toast: (text: string) => void;
  playMusicCue: (cueId: string) => void;
}

export type TriggerPayload =
  | { kind: "stateRestored" }
  | { kind: "loopStart" }
  | { kind: "location"; regionId: string }
  | { kind: "actionPerformed"; actionId: string }
  | { kind: "actionStarted"; actionId: string }
  | { kind: "actionCancelled"; actionId: string }
  | { kind: "travelStarted"; fromRegionId: string; toRegionId: string }
  | { kind: "flagSet"; flag: string }
  | { kind: "inLoopBoundary"; sec: number }
  | { kind: "scheduledBoundary"; boundaryId: string }
  | { kind: "catastropheDeadlineReached"; profileId: string }
  | { kind: "tick" };

function triggerMatches(state: GameState, event: StoryEvent, payload: TriggerPayload): boolean {
  const trigger = event.trigger;
  switch (payload.kind) {
    case "stateRestored":
      return trigger.type === "stateRestored";
    case "loopStart":
      return trigger.type === "loopStart";
    case "location":
      return trigger.type === "location" && trigger.regionId === payload.regionId;
    case "actionPerformed":
      return trigger.type === "actionPerformed" && trigger.actionId === payload.actionId;
    case "actionStarted":
      return trigger.type === "actionStarted" && trigger.actionId === payload.actionId;
    case "actionCancelled":
      return trigger.type === "actionCancelled" && trigger.actionId === payload.actionId;
    case "travelStarted":
      return trigger.type === "travelStarted" && trigger.fromRegionId === payload.fromRegionId;
    case "flagSet":
      return trigger.type === "flagSet" && trigger.flag === payload.flag;
    case "inLoopBoundary":
      return boundaryEventSec(state, event) === payload.sec;
    case "scheduledBoundary":
      return trigger.type === "scheduledBoundary" && trigger.boundaryId === payload.boundaryId;
    case "catastropheDeadlineReached":
      return trigger.type === "catastropheDeadlineReached" && trigger.profileId === payload.profileId;
    case "tick":
      if (trigger.type === "inLoopTimeAtLeast") return state.loop.inLoopClockSec >= trigger.sec;
      if (trigger.type === "resourceThreshold") {
        const r = state.loop.resources[trigger.resourceId];
        return !!r && r.gte(trigger.amount);
      }
      if (trigger.type === "aptitudeAtLeast") {
        return (state.persistent.aptitude[trigger.school]?.level ?? 0) >= trigger.level;
      }
      if (trigger.type === "explorationAtLeast") {
        return explorationProgress(state, trigger.regionId) >= trigger.percent;
      }
      return false;
    default:
      return false;
  }
}

function enforceAuthoredAptitudeCaps(ctx: EffectContext): void {
  for (const school of Object.values(ctx.content.schools)) {
    const aptitude = ctx.state.persistent.aptitude[school.id];
    if (!aptitude || school.tiers.length === 0) continue;
    const maxTier = Math.max(...school.tiers.map((tier) => tier.tier));
    if (aptitude.level <= maxTier) continue;

    aptitude.level = maxTier;
    const { xpBase, xpGrowth } = ctx.content.balance.aptitude;
    aptitude.xp = D(xpBase).mul(D(xpGrowth).pow(maxTier)).mul(0.999);

    const noticeKey = `mastery_cap_${school.id}`;
    if (ctx.state.loop.worldState[noticeKey] !== true) {
      ctx.state.loop.worldState[noticeKey] = true;
      const message = `${school.displayName} is already at its highest authored tier.`;
      ctx.toast(message);
      appendActivityLog(ctx.state, { kind: "skill", title: school.displayName, text: message });
    }

    const prefix = `${school.displayName} tier `;
    ctx.state.loop.notable = ctx.state.loop.notable.filter((entry) => {
      if (!entry.startsWith(prefix)) return true;
      const level = Number(entry.slice(prefix.length));
      return !Number.isFinite(level) || level <= maxTier;
    });
  }
}

const MAX_EVENT_DEPTH = 8;
let eventDepth = 0;

const OBSERVATION_ONLY_EFFECT_TYPES = new Set<Effect["type"]>([
  "setFlag",
  "setLoopFlag",
  "grantLore",
  "grantJournal",
  "unlockAction",
  "unlockRegion",
  "grantResource",
  "grantAptitudeXp",
  "raiseSkillCeilingAtLeast",
  "grantMuscleMemory",
  "grantRecipe",
  "log",
  "notable",
  "playMusicCue",
  "achievement",
]);

function effectAllowed(policy: EffectPolicy, effect: Effect): boolean {
  return policy === "normal" || OBSERVATION_ONLY_EFFECT_TYPES.has(effect.type);
}

/** Evaluate all story events against a trigger payload. Returns fired event ids. */
export function evaluateEvents(ctx: EffectContext, payload: TriggerPayload): string[] {
  const { state, content } = ctx;
  const effectPolicy = ctx.effectPolicy ?? "normal";
  if (state.loop.ended) return [];
  if (eventDepth >= MAX_EVENT_DEPTH) {
    console.warn("[events] max cascade depth reached; dropping nested evaluation", payload);
    return [];
  }

  if (payload.kind === "tick") enforceAuthoredAptitudeCaps(ctx);

  const fired: string[] = [];
  const candidates = content.storyEvents
    .filter((e) => triggerMatches(state, e, payload))
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.id.localeCompare(b.id));

  eventDepth += 1;
  try {
    for (const evt of candidates) {
      if (state.loop.ended) break;
      if (!evt.repeatable && state.loop.firedEvents.includes(evt.id)) continue;
      if (!allConditionsMet(state, content, evt.conditions)) continue;

      if (!evt.repeatable) state.loop.firedEvents.push(evt.id);
      if (evt.hideActivity !== true) {
        appendActivityLog(state, {
          kind: "event",
          title: evt.displayName ?? humanizeId(evt.id),
          text: `Event triggered: ${evt.displayName ?? humanizeId(evt.id)}`,
        });
      }
      applyEffects(ctx, evt.effects, evt.id);
      fired.push(evt.id);
    }
  } finally {
    eventDepth -= 1;
  }
  return fired;
}

export function applyEffects(
  ctx: EffectContext,
  effects: Effect[],
  sourceEventId: string
): void {
  const effectPolicy = ctx.effectPolicy ?? "normal";
  for (const eff of effects) {
    applyEffect(ctx, eff, sourceEventId, effectPolicy);
    if (ctx.state.loop.ended) break;
  }
}

/** Apply one volatile outcome (ordinary action settlement or a resolving
 * story choice). Fatal learning and endLoop live on the same path. */
export function resolveVolatileWorking(
  ctx: EffectContext,
  delta: number,
  source: string,
  interruptedAction?: GameState["loop"]["interruptedAction"],
  deathHeadline?: string,
): boolean {
  const { state, content } = ctx;
  if (!applyMagicInstability(state, delta)) return false;
  const lesson = rememberFatalWorking(state, content);
  if (lesson.first && content.journalTopics.knowledge_magic_recoil) {
    applyEffects(ctx, [{ type: "grantJournal", topicId: "knowledge_magic_recoil" }], source);
  }
  if (lesson.recognized && content.journalTopics.knowledge_magic_sense) {
    applyEffects(ctx, [{ type: "grantJournal", topicId: "knowledge_magic_sense" }], source);
  }
  if (lesson.recognized) {
    state.loop.notable.push("Magic Sense recognized. You remember the warning before the recoil.");
  } else if (lesson.first || lesson.improved) {
    state.loop.notable.push("You remember the pull turning back through you before the light took everything.");
  }
  if (interruptedAction) state.loop.interruptedAction = interruptedAction;
  state.loop.health = 0;
  ctx.endLoop("death", deathHeadline ?? "The working turns in on itself. Then everything is white.");
  return true;
}

function applyEffect(
  ctx: EffectContext,
  eff: Effect,
  sourceEventId: string,
  effectPolicy: EffectPolicy
): void {
  if (!effectAllowed(effectPolicy, eff)) {
    console.warn("[events] blocked non-observation effect", {
      sourceEventId,
      effectType: eff.type,
    });
    return;
  }

  const { state, content } = ctx;
  switch (eff.type) {
    case "setFlag":
      if (eff.value && !canSetKnowledgeFlag(state, content, eff.flag)) break;
      state.flags[eff.flag] = eff.value;
      evaluateEvents(ctx, { kind: "flagSet", flag: eff.flag });
      break;
    case "setLoopFlag":
      if (!content.loopStateMachines[eff.flag]) {
        state.loop.worldState[eff.flag] = eff.value;
      }
      break;
    case "showDialogue":
      ctx.showDialogue(eff.dialogueId);
      break;
    case "grantLore": {
      if (!state.persistent.lore.includes(eff.loreId)) {
        state.persistent.lore.push(eff.loreId);
        state.loop.loreGainedThisLoop.push(eff.loreId);
        const frag = content.loreFragments[eff.loreId];
        ctx.toast(`Lore: ${frag?.title ?? eff.loreId}`);
        appendActivityLog(state, {
          kind: "lore",
          title: frag?.title ?? humanizeId(eff.loreId),
          text: frag?.text ?? eff.loreId,
        });
      }
      break;
    }
    case "grantJournal": {
      const j = state.persistent.journal;
      if (!j.topics.includes(eff.topicId)) {
        j.topics.push(eff.topicId);
        j.discoveredVia[eff.topicId] = sourceEventId;
        j.discoveredIn[eff.topicId] = state.loop.currentRegionId;
        state.loop.journalGainedThisLoop.push(eff.topicId);
        const t = content.journalTopics[eff.topicId];
        ctx.toast(`Journal updated: ${t?.title ?? eff.topicId}`);
        appendActivityLog(state, {
          kind: "journal",
          title: t?.title ?? humanizeId(eff.topicId),
          text: t?.entryText ?? eff.topicId,
        });
      }
      break;
    }
    case "unlockAction":
      if (!state.loop.unlockedActions.includes(eff.actionId)) {
        state.loop.unlockedActions.push(eff.actionId);
      }
      break;
    case "unlockRegion":
      if (!state.persistent.unlockedRegions.includes(eff.regionId)) {
        state.persistent.unlockedRegions.push(eff.regionId);
        const r = content.regions[eff.regionId];
        ctx.toast(`Route discovered: ${r?.displayName ?? eff.regionId}`);
        appendActivityLog(state, {
          kind: "event",
          title: "Route discovered",
          text: r?.displayName ?? eff.regionId,
        });
      }
      break;
    case "grantResource":
      ctx.grantResource(eff.resourceId, eff.amount);
      break;
    case "grantAptitudeXp":
      ctx.grantAptitudeXp(eff.school, eff.amount, eff.sourceType, effectPolicy);
      break;
    case "magicInstability":
      resolveVolatileWorking(ctx, eff.delta, sourceEventId, undefined, eff.deathHeadline);
      break;
    case "teachMagicSense":
      if (teachMagicSense(state, content)) {
        state.loop.notable.push("Magic Sense: you can distinguish a strong working from an unstable one.");
      }
      break;
    case "raiseSkillCeilingAtLeast":
      raiseSkillCeilingAtLeast(state, content, eff.skillId, eff.value);
      break;
    case "transitionLoopState":
      transitionLoopState(state, content, eff.machineId, eff.to);
      break;
    case "interruptActiveTask": {
      const task = state.loop.activeTask;
      const hasSelector = eff.actionId !== undefined || eff.methodIds !== undefined;
      const actionMatches =
        task?.kind === "action" &&
        (eff.actionId === undefined || task.id === eff.actionId);
      const methodMatches =
        task?.kind === "action" &&
        (eff.methodIds === undefined ||
          (task.methodId !== undefined && eff.methodIds.includes(task.methodId)));
      const matches = !!task && (!hasSelector || (actionMatches && methodMatches));
      if (task && matches) {
        if (task.kind === "action") {
          state.loop.worldState["engine:lastInterruptedTask"] =
            `${task.id}|${task.methodId ?? ""}|${state.loop.inLoopClockSec}`;
        }
        state.loop.activeTask = null;
        state.loop.actionQueue = [];
        if (eff.logText) {
          appendActivityLog(state, { kind: "story", text: eff.logText });
        }
      }
      break;
    }
    case "forceAction":
      if (!ctx.forceAction) {
        console.warn("[events] forceAction requires an injected engine service", { sourceEventId });
        break;
      }
      ctx.forceAction(eff.actionId, eff.unavailableEndLoop, eff.autoStart);
      break;
    case "beginLoopClock":
      beginLoopClock(state, content);
      break;
    case "scheduleBoundary":
      scheduleBoundary(state, eff.boundaryId, eff.delaySec);
      break;
    case "gateAptitudeTier": {
      const aptitude = state.persistent.aptitude[eff.school];
      if (!aptitude || aptitude.level < eff.tier) break;

      aptitude.level = Math.max(0, eff.tier - 1);
      const { xpBase, xpGrowth } = content.balance.aptitude;
      const boundaryXp = D(xpBase).mul(D(xpGrowth).pow(aptitude.level));
      aptitude.xp = boundaryXp.mul(0.999);

      if (state.loop.activeTask?.kind === "study" && state.loop.activeTask.id === eff.school) {
        state.loop.activeTask = null;
      }

      const school = content.schools[eff.school];
      const tier = school?.tiers.find((candidate) => candidate.tier === eff.tier);
      const noticeKey = `knowledge_gate_${eff.school}_${eff.tier}`;
      if (state.loop.worldState[noticeKey] !== true) {
        state.loop.worldState[noticeKey] = true;
        const hint = tier?.knowledgeHint ?? `Find instruction for ${school?.displayName ?? eff.school} tier ${eff.tier}.`;
        ctx.toast(`Knowledge required: ${hint}`);
        appendActivityLog(state, {
          kind: "skill",
          title: "Knowledge required",
          text: `Practice has reached its limit. ${hint}`,
        });
      }

      const prefix = `${school?.displayName ?? eff.school} tier `;
      state.loop.notable = state.loop.notable.filter((entry) => {
        if (!entry.startsWith(prefix)) return true;
        const level = Number(entry.slice(prefix.length));
        return !Number.isFinite(level) || level < eff.tier;
      });
      break;
    }
    case "grantMuscleMemory":
      state.persistent.muscleMemory.points = state.persistent.muscleMemory.points.add(eff.points);
      ctx.toast(`+${eff.points} Muscle Memory`);
      break;
    case "grantRecipe":
      if (!state.persistent.knownRecipes.includes(eff.recipeId)) {
        state.persistent.knownRecipes.push(eff.recipeId);
      }
      break;
    case "endLoop":
      ctx.endLoop(eff.cause, eff.headline);
      break;
    case "log":
      appendActivityLog(state, { kind: "story", text: eff.text });
      break;
    case "notable":
      state.loop.notable.push(eff.text);
      appendActivityLog(state, { kind: "story", text: eff.text });
      break;
    case "playMusicCue":
      ctx.playMusicCue(eff.cueId);
      break;
    case "achievement":
      if (!state.persistent.achievements.includes(eff.id)) {
        state.persistent.achievements.push(eff.id);
        const title = humanizeId(eff.id);
        ctx.toast(`Achievement: ${title}`);
        appendActivityLog(state, { kind: "event", title: "Achievement", text: title });
      }
      break;
    default:
      break;
  }
}
