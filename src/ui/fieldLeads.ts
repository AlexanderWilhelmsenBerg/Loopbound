import type { Game } from "../engine/Game";
import { allConditionsMet } from "../engine/conditions";
import { activeCatastropheDeadlineProjection, resolveDeadlineProjection } from "../engine/deadlines";
import { effectiveActionTimeSec, explorationActionId, resolveTravelEdgeTime } from "../engine/modifiers";
import { scrollQuests } from "../content/scrollQuests";
import { appointmentRestrictions } from "../content/scrollQuestTypes";
import { findKnownRoute } from "./knownRoute";

export interface FieldLead {
  actionId: string;
  title: string;
  place: string;
  firstLeg: string | null;
  seconds: number;
}

/** Advisory only: no clock, route or discovery changes. Use the same known map
 * as Routes and use the catastrophe time only if the player has earned it. */
export function pausedScrollWork(game: Game, hereOnly = false) {
  const { state, content } = game;
  if (state.loop.ended || game.forcedAction()) return [];
  return scrollQuests.flatMap(({ school, referral, appointment, observe, gather }) => {
    if (!allConditionsMet(state, content, referral)) return [];
    if (hereOnly && observe.regionId !== state.loop.currentRegionId) return [];
    if (state.flags[`magic_${school}_tier_2_known`]) return [];
    const prefix = `scroll_${school}`;
    const failed = state.loop.worldState[`${prefix}_wrong_this_loop`] === true;
    const repeatTrip = state.flags[`${prefix}_observed`] === true;
    const detour = !repeatTrip && state.loop.journalGainedThisLoop.includes(`topic_${prefix}_false_lead`);
    const pause = appointment && repeatTrip
      ? appointmentRestrictions(prefix, appointment).find(({ condition }) => allConditionsMet(state, content, [condition]))
      : undefined;
    const currentId = `act_${prefix}_${!repeatTrip ? "observe" : state.flags[`${prefix}_tried`] ? "reward" : "trial"}`;
    const gatherPlace = repeatTrip ? content.regions[gather.regionId]?.displayName : null;
    const preparation: string[] = [];
    if (pause) preparation.push(`${pause.scene} ${pause.plan}`);
    if (repeatTrip && gatherPlace && (pause?.status === "nextLoop" || !state.loop.resources[`${prefix}_supply`]?.gte(1))) {
      preparation.push(`${pause?.status === "nextLoop" ? "Next loop: " : ""}${gather.title} in ${gatherPlace} first.`);
    }
    if (repeatTrip && school === "transmutation" && !state.loop.worldState.scroll_transmutation_fracture_checked_this_loop) {
      preparation.push("At the quarry, inspect a cross-cut before attempting the scroll.");
    }
    if (repeatTrip && state.flags[`${prefix}_tried`] && (state.persistent.aptitude[school]?.level ?? 0) < 1) {
      preparation.unshift("Practise the first scroll to practical tier I before attempting the second.");
    }
    const place = content.regions[observe.regionId]?.displayName;
    const clue = (detour || failed) ? content.journalTopics[`topic_${prefix}_${detour ? "false_lead" : "wrong_approach"}`] : null;
    const next = content.actions[currentId]?.displayName;
    if ((!failed && !detour && !pause) || !place || !next) return [];
    return [{ school, place, next, preparation, paused: pause?.status, clue: clue && state.persistent.journal.topics.includes(clue.id) ? clue.entryText : null }];
  });
}

export function availableFieldLeads(game: Game, excludedSchools: readonly string[]): FieldLead[] {
  const { state, content } = game;
  const { loop } = state;
  if (loop.ended || loop.activeTask || game.forcedAction()) return [];
  const exactWorldEnd = activeCatastropheDeadlineProjection(state, content)?.targetSec;
  const candidates = new Map<string, { until: number; priority: number; followUp?: string[] }>();
  function stateAt(regionId: string) {
    return { ...state, loop: { ...loop, currentRegionId: regionId } };
  }
  function trip(from: string, to: string) {
    const path = findKnownRoute(stateAt(from), content, to);
    if (!path.length && from !== to) return { path, travel: Infinity };
    let travel = 0;
    for (const next of path) {
      const edge = content.regions[from]?.travelEdges.find(e => e.toRegionId === next);
      if (!edge || game.arrivalWarning(next)) return { path, travel: Infinity };
      travel += resolveTravelEdgeTime(state, content, edge, from).effectiveTimeSec;
      from = next;
    }
    return { path, travel };
  }
  function timeForFollowUp(start: string, actionIds: string[]) {
    let total = 0;
    for (const id of actionIds) {
      const action = content.actions[id];
      const method = action?.methods[0];
      if (!method || action.hidden || !allConditionsMet(stateAt(action.regionId), content, action.visibleIf)) return Infinity;
      total += trip(start, action.regionId).travel + effectiveActionTimeSec(stateAt(action.regionId), content, action, method);
      start = action.regionId;
    }
    return total;
  }
  for (const { school, referral, appointment } of scrollQuests) {
    if (!allConditionsMet(state, content, referral)) continue;
    const prefix = `scroll_${school}`;
    if (excludedSchools.includes(school) || state.flags[`magic_${school}_tier_2_known`] ||
      !state.flags[`${prefix}_lead`]) continue;
    if (!state.flags[`${prefix}_observed`]) {
      candidates.set(`act_${prefix}_observe`, { until: Infinity, priority: 0 });
      continue;
    }
    if (appointment && appointmentRestrictions(prefix, appointment).some(({ condition }) => allConditionsMet(state, content, [condition]))) continue;
    const kind = state.flags[`${prefix}_tried`] ? "reward" : "trial";
    if (kind === "reward" && (state.persistent.aptitude[school]?.level ?? 0) < 1) continue;
    const final = `act_${prefix}_${kind}`;
    const needsCut = school === "transmutation" && loop.worldState.scroll_transmutation_fracture_checked_this_loop !== true;
    const work = [...(needsCut ? ["act_scroll_transmutation_inspect_fracture"] : []), final];
    if (!(loop.resources[`${prefix}_supply`]?.gte(1))) work.unshift(`act_${prefix}_gather`);
    const [first, ...followUp] = work;
    const closeSec = appointment?.close ? appointment.close.hour * 3600 : Infinity;
    candidates.set(first, { until: closeSec > loop.inLoopClockSec ? closeSec : Infinity, priority: 0, followUp });
  }
  // Familiar alternatives don't assume an unlearned quest or hunt. They are
  // also useful when this is the only scroll lead the player has heard.
  if (state.flags.found_hollow_herbs && loop.resources.herbs?.lt(2)) {
    candidates.set("act_forage_herbs", { until: Infinity, priority: 1 });
  }
  if (state.flags.map_known_bandit_camp) {
    candidates.set("act_trace_camp_approach", { until: Infinity, priority: 1 });
  }
  candidates.set("act_learn_tracking_from_toren", { until: Infinity, priority: 2 });
  candidates.set("act_learn_quiet_footwork_from_serah", { until: Infinity, priority: 2 });
  candidates.set(explorationActionId("village_bellhollow"), { until: Infinity, priority: 3 });
  const learnedMarketRumors = state.persistent.journal.topics.includes("topic_amulet_lore") &&
    state.persistent.lore.includes("lore_bellhollow_bells");
  if (!learnedMarketRumors || (state.flags.bandit_wall_cleared && !state.persistent.lore.includes("lore_vane_kindness"))) {
    candidates.set("act_listen_gossip", { until: Infinity, priority: 3 });
  }
  const choices: Array<FieldLead & { priority: number }> = [];
  for (const [actionId, { until, priority, followUp }] of candidates) {
    const action = content.actions[actionId];
    const place = action && content.regions[action.regionId]?.displayName;
    if (!action || !place || action.hidden || !game.actionReady(action) ||
      (game.actionDoneThisLoop(actionId) && action.repeatable === false)) continue;
    const { path, travel } = trip(loop.currentRegionId, action.regionId);
    // Test authored requirements as if already in the destination, but never
    // assume an intervening encounter, new resource or missing access is solved.
    const there = stateAt(action.regionId);
    if (!allConditionsMet(there, content, action.visibleIf)) continue;
    const method = action.methods[0]; // Do not suggest a known wrong trial.
    if (!method || (method.discoveredIf !== undefined &&
      (!method.discoveredIf.length || !allConditionsMet(there, content, method.discoveredIf))) ||
      !allConditionsMet(there, content, method.requirements) || !game.canAffordMethod(method)) continue;
    const projection = method.completionDeadlineKnowledgeId
      ? resolveDeadlineProjection(state, content, method.completionDeadlineKnowledgeId)
      : null;
    const seconds = travel + effectiveActionTimeSec(there, content, action, method);
    const finish = loop.inLoopClockSec + seconds + timeForFollowUp(action.regionId, followUp ?? []);
    if (finish >= Math.min(until, exactWorldEnd ?? Infinity, projection?.stage === "exact" ? projection.targetSec ?? Infinity : Infinity)) continue;
    choices.push({ actionId, title: action.displayName, place, firstLeg: path.length > 1 ? content.regions[path[0]]?.displayName ?? null : null, seconds, priority });
  }
  return choices.sort((a, b) => a.priority - b.priority || a.seconds - b.seconds)
    .slice(0, 2)
    .map(({ actionId, title, place, firstLeg, seconds }) => ({ actionId, title, place, firstLeg, seconds }));
}
