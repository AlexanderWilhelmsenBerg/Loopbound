import type { ContentIndex, Effect, StoryEvent, Trigger, XpSourceType } from "../model/content";
import type { GameState, LoopEndCause, SchoolId } from "../model/types";
import { allConditionsMet } from "./conditions";
import { D } from "./num";

// ---------------------------------------------------------------------------
// EventEngine (spec §9.2) — a generic rules evaluator, never per-event code.
// New story beats are new JSON entries. Effects that need engine services
// (dialogue UI, ending the loop, XP with level-ups) are injected via
// EffectContext so this module stays pure and testable.
// ---------------------------------------------------------------------------

export interface EffectContext {
  state: GameState;
  content: ContentIndex;
  showDialogue: (dialogueId: string) => void;
  endLoop: (cause: LoopEndCause, headline: string) => void;
  grantAptitudeXp: (school: SchoolId, amount: number, sourceType: XpSourceType) => void;
  toast: (text: string) => void;
  playMusicCue: (cueId: string) => void;
}

export type TriggerPayload =
  | { kind: "loopStart" }
  | { kind: "location"; regionId: string }
  | { kind: "actionPerformed"; actionId: string }
  | { kind: "flagSet"; flag: string }
  | { kind: "tick" } // evaluates inLoopTimeAtLeast + resourceThreshold + aptitudeAtLeast
  ;

function triggerMatches(state: GameState, trigger: Trigger, payload: TriggerPayload): boolean {
  switch (payload.kind) {
    case "loopStart":
      return trigger.type === "loopStart";
    case "location":
      return trigger.type === "location" && trigger.regionId === payload.regionId;
    case "actionPerformed":
      return trigger.type === "actionPerformed" && trigger.actionId === payload.actionId;
    case "flagSet":
      return trigger.type === "flagSet" && trigger.flag === payload.flag;
    case "tick":
      if (trigger.type === "inLoopTimeAtLeast") return state.loop.inLoopClockSec >= trigger.sec;
      if (trigger.type === "resourceThreshold") {
        const r = state.loop.resources[trigger.resourceId];
        return !!r && r.gte(trigger.amount);
      }
      if (trigger.type === "aptitudeAtLeast") {
        return (state.persistent.aptitude[trigger.school]?.level ?? 0) >= trigger.level;
      }
      return false;
    default:
      return false;
  }
}

/** XP is an implementation detail, not permission to create tiers content does
 * not define. Field-use XP can arrive in huge bursts, so enforce the authored
 * ceiling before event candidates are gathered whenever level-up evaluation runs. */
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
      log(ctx.state, message);
    }

    const prefix = `${school.displayName} tier `;
    ctx.state.loop.notable = ctx.state.loop.notable.filter((entry) => {
      if (!entry.startsWith(prefix)) return true;
      const level = Number(entry.slice(prefix.length));
      return !Number.isFinite(level) || level <= maxTier;
    });
  }
}

/** Effects can re-enter evaluateEvents (setFlag, and grantAptitudeXp on a
 *  level-up). Non-repeatable events are self-limiting because firedEvents is
 *  written before their effects run, but a repeatable event that grants XP for
 *  the school its own aptitudeAtLeast trigger watches would recurse forever. */
const MAX_EVENT_DEPTH = 8;
let eventDepth = 0;

/** Evaluate all story events against a trigger payload. Returns fired event ids. */
export function evaluateEvents(ctx: EffectContext, payload: TriggerPayload): string[] {
  const { state, content } = ctx;
  if (state.loop.ended) return [];
  if (eventDepth >= MAX_EVENT_DEPTH) {
    console.warn("[events] max cascade depth reached; dropping nested evaluation", payload);
    return [];
  }

  if (payload.kind === "tick") enforceAuthoredAptitudeCaps(ctx);

  const fired: string[] = [];
  const candidates = content.storyEvents
    .filter((e) => triggerMatches(state, e.trigger, payload))
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

  eventDepth += 1;
  try {
    for (const evt of candidates) {
      if (state.loop.ended) break; // an endLoop effect stops the cascade
      if (!evt.repeatable && state.loop.firedEvents.includes(evt.id)) continue;
      if (!allConditionsMet(state, evt.conditions)) continue;

      if (!evt.repeatable) state.loop.firedEvents.push(evt.id);
      applyEffects(ctx, evt.effects, evt.id);
      fired.push(evt.id);
    }
  } finally {
    eventDepth -= 1;
  }
  return fired;
}

export function applyEffects(ctx: EffectContext, effects: Effect[], sourceEventId: string): void {
  for (const eff of effects) {
    applyEffect(ctx, eff, sourceEventId);
    // Stop if the loop ended for ANY reason — including transitively via a
    // setFlag -> nested evaluateEvents -> endLoop chain — so later effects
    // never run against (or open dialogue over) an already-ended loop.
    if (ctx.state.loop.ended) break;
  }
}

function log(state: GameState, text: string) {
  state.loop.log.push({ atLoopSec: state.loop.inLoopClockSec, text });
  if (state.loop.log.length > 120) state.loop.log.splice(0, state.loop.log.length - 120);
}

function applyEffect(ctx: EffectContext, eff: Effect, sourceEventId: string): void {
  const { state, content } = ctx;
  switch (eff.type) {
    case "setFlag":
      state.flags[eff.flag] = eff.value;
      // Flag changes can themselves trigger events (chained beats).
      evaluateEvents(ctx, { kind: "flagSet", flag: eff.flag });
      break;
    case "setLoopFlag":
      state.loop.worldState[eff.flag] = eff.value;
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
        log(state, `Journal — ${t?.title ?? eff.topicId}`);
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
      }
      break;
    case "grantResource": {
      const cur = state.loop.resources[eff.resourceId] ?? D(0);
      state.loop.resources[eff.resourceId] = cur.add(eff.amount);
      break;
    }
    case "grantAptitudeXp":
      ctx.grantAptitudeXp(eff.school, eff.amount, eff.sourceType);
      break;
    case "gateAptitudeTier": {
      const aptitude = state.persistent.aptitude[eff.school];
      if (!aptitude || aptitude.level < eff.tier) break;

      // Practice is allowed to fill the bar, but the actual tier is knowledge:
      // when the engine tries to cross without the lesson/spell, put the player
      // immediately back at the boundary and stop an open study session.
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
        log(state, `Practice has reached its limit. ${hint}`);
      }

      // Game.grantAptitudeXp announces a level before the event cascade runs.
      // Remove that provisional milestone from the loop record: the tier did
      // not actually stick without the missing knowledge.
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
      log(state, eff.text);
      break;
    case "notable":
      state.loop.notable.push(eff.text);
      log(state, eff.text);
      break;
    case "playMusicCue":
      ctx.playMusicCue(eff.cueId);
      break;
    case "achievement":
      if (!state.persistent.achievements.includes(eff.id)) {
        state.persistent.achievements.push(eff.id);
        ctx.toast(`Achievement: ${eff.id.replace(/_/g, " ")}`);
      }
      break;
    default:
      // Unknown effect types fail soft (forward-compat with newer packs).
      break;
  }
}
