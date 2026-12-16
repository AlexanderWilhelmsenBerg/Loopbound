import { Decimal, D } from "./num";
import type { ContentIndex } from "../model/content";
import type {
  GameState,
  LoopEndCause,
  LoopRecord,
  LoopState,
  LoopSummary,
  SchoolId,
} from "../model/types";
import { ALL_SCHOOLS, emptyPersistent } from "../model/types";
import { allConditionsMet } from "./conditions";
import { catastropheProfileForPacing } from "./deadlines";
import { collectJournalChanges } from "./journalHistory";

// ---------------------------------------------------------------------------
// LoopManager
// ---------------------------------------------------------------------------

export function createLoopState(
  state: Pick<GameState, "persistent" | "flags" | "meta">,
  content: ContentIndex,
  loopNumber: number
): LoopState {
  const prologueRegion = !state.flags["wore_amulet_once"]
    ? Object.values(content.regions).find((r) => r.prologueStartingRegion)?.id
    : undefined;
  const startRegion =
    prologueRegion ??
    Object.values(content.regions).find((r) => r.startingRegion)?.id ??
    Object.keys(content.regions)[0];

  const resources: Record<string, Decimal> = {};
  for (const r of Object.values(content.resources)) {
    resources[r.id] = D(r.startAmount ?? 0);
  }

  const xpGained = {} as Record<SchoolId, Decimal>;
  for (const s of ALL_SCHOOLS) xpGained[s] = D(0);

  const worldState: LoopState["worldState"] = {};
  for (const machine of Object.values(content.loopStateMachines)) {
    worldState[machine.id] = machine.initialState;
  }
  const initialProfile = Object.values(content.loopStateMachines)
    .map((machine) => machine.catastropheProfileByState?.[machine.initialState])
    .filter((id): id is string => typeof id === "string")
    .map((id) => catastropheProfileForPacing(state, content, id))
    .find((profile) => !!profile);
  const initialProfileId = initialProfile?.id ?? "catastrophe_uncorrected";
  const initialDeadline = initialProfile?.absoluteDeadlineSec ?? content.balance.doomClockTotalSec;

  return {
    loopNumber,
    inLoopClockSec: 0,
    health: 100,
    hydration: 100,
    satiety: 100,
    healthDisclosed: false,
    hydrationDisclosed: false,
    satietyDisclosed: false,
    doomClock: { profileId: initialProfileId, totalDurationSec: initialDeadline, elapsedSec: 0 },
    currentRegionId: startRegion,
    resources,
    generators: {},
    repsThisLoop: {},
    xpGainedThisLoop: xpGained,
    loreGainedThisLoop: [],
    journalGainedThisLoop: [],
    worldState,
    searchesThisLoop: {},
    sweepsThisLoop: {},
    surveyAttempts: {},
    takenThisLoop: {},
    unlockedActions: [],
    firedEvents: [],
    resolvedBoundaries: [],
    activeTask: null,
    actionQueue: [],
    pendingDialogue: null,
    notable: [],
    log: [],
    interruptedAction: null,
    ended: null,
  };
}

/** Legacy helper retained for old tests/imports. Spendable Memory points are no
 * longer awarded; experience itself is the progression currency. */
export function mmPointsForAction(
  _reps: number,
  _lifetimeRepsBefore: number,
  _content: ContentIndex
): Decimal {
  return D(0);
}

const CAUSE_HEADLINES: Record<LoopEndCause, string> = {
  death: "You died.",
  voluntary_reset: "You let go of the loop.",
  objective_complete: "Objective complete.",
  doom_clock_expired: "The world ends — and rewinds.",
};

function flavorLine(loopNumber: number, cause: LoopEndCause): string {
  if (loopNumber <= 1) return "The amulet is cold against your chest. You are... back?";
  if (cause === "objective_complete") return "For once, the rewind feels like a choice.";
  if (loopNumber < 5) return "Every meaningful attempt can teach. You remember what you lived.";
  if (loopNumber < 15) return "Your body forgets. Your hands don't.";
  if (loopNumber < 40) return "You've walked these woods more times than anyone alive.";
  return "How long has it been, really? The amulet never answers.";
}

export function settleLoop(
  state: GameState,
  content: ContentIndex,
  cause: LoopEndCause,
  headline?: string
): LoopSummary {
  const loop = state.loop;

  // No amulet means no persistence and no advancement beyond Loop 1.
  if (state.flags["wore_amulet_once"] !== true) {
    state.persistent = emptyPersistent();
    state.flags = {};
    state.meta.totalLoops = 0;
    loop.ended = { cause, headline: headline ?? CAUSE_HEADLINES[cause] };

    return {
      loopNumber: 1,
      cause,
      headline: headline ?? CAUSE_HEADLINES[cause],
      flavor: "The day starts over. Without the amulet, nothing follows you back.",
      inLoopDurationSec: loop.inLoopClockSec,
      muscleMemory: { total: D(0), perAction: [] },
      aptitude: [],
      lore: [],
      journal: [],
      newLearning: [],
      nextLoopNumber: 1,
    };
  }

  const p = state.persistent;
  const levelsBefore = {} as Record<SchoolId, number>;
  for (const s of ALL_SCHOOLS) levelsBefore[s] = p.aptitude[s].level;

  // Practice is banked directly. There is no second conversion into points and
  // no tree to spend them on: if you fought, walked, searched or gathered, the
  // next loop simply remembers that experience.
  let totalPractice = D(0);
  const perAction: LoopSummary["muscleMemory"]["perAction"] = [];
  for (const [repId, reps] of Object.entries(loop.repsThisLoop)) {
    if (!Number.isFinite(reps) || reps <= 0) continue;
    const before = p.muscleMemory.lifetimeReps[repId] ?? 0;
    p.muscleMemory.lifetimeReps[repId] = before + reps;
    totalPractice = totalPractice.add(reps);
    perAction.push({ repId, label: repLabel(repId), reps, points: D(0) });
  }
  perAction.sort((a, b) => b.reps - a.reps);

  // Old saves can carry unspent points/upgrades; they remain deserializable but
  // are not part of the current progression model.
  p.muscleMemory.points = D(0);

  const aptitude: LoopSummary["aptitude"] = ALL_SCHOOLS.filter((s) =>
    loop.xpGainedThisLoop[s].gt(0)
  ).map((s) => ({
    school: s,
    xp: loop.xpGainedThisLoop[s],
    levelBefore: levelsBefore[s],
    levelAfter: p.aptitude[s].level,
  }));

  const record: LoopRecord = {
    loopNumber: loop.loopNumber,
    cause,
    inLoopDurationSec: loop.inLoopClockSec,
    muscleMemoryGained: totalPractice.toString(),
    notable: [...loop.notable],
    endedAtReal: state.meta.lastSeenAt,
    catastropheProfileId: loop.doomClock.profileId,
    journalChanges: collectJournalChanges(loop),
  };
  p.loopHistory.push(record);
  const historyCap = content.balance.loopHistoryCap ?? 60;
  if (p.loopHistory.length > historyCap) {
    p.loopHistory.splice(0, p.loopHistory.length - historyCap);
  }

  state.meta.totalLoops += 1;
  loop.ended = { cause, headline: headline ?? CAUSE_HEADLINES[cause] };

  return {
    loopNumber: loop.loopNumber,
    cause,
    headline: headline ?? CAUSE_HEADLINES[cause],
    flavor: flavorLine(loop.loopNumber, cause),
    inLoopDurationSec: loop.inLoopClockSec,
    muscleMemory: { total: totalPractice, perAction },
    aptitude,
    lore: [...loop.loreGainedThisLoop],
    journal: [...loop.journalGainedThisLoop],
    newLearning: loop.log
      .filter((entry) => entry.kind === "skill" && entry.title === "New learning")
      .map((entry) => ({ title: entry.title ?? "New learning", text: entry.text })),
    interruptedAction: loop.interruptedAction ?? undefined,
    nextLoopNumber: loop.loopNumber + 1,
    catastropheProfileId: loop.doomClock.profileId,
  };
}

function repLabel(repId: string): string {
  return repId
    .replace(/^rep_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function xpForNextLevel(level: number, content: ContentIndex): Decimal {
  const { xpBase, xpGrowth } = content.balance.aptitude;
  return D(xpBase).mul(D(xpGrowth).pow(level));
}

export function regionUnlocked(state: GameState, content: ContentIndex, regionId: string): boolean {
  const def = content.regions[regionId];
  if (!def) return false;
  if (def.startingRegion) return true;
  if (state.persistent.unlockedRegions.includes(regionId)) return true;
  // No authored condition means no gate. Treating a missing condition as
  // "locked forever" silently stranded any region an author left ungated.
  return allConditionsMet(state, content, def.unlockCondition);
}

export function mapKnowledgeFlag(regionId: string): string {
  return `map_known_${regionId}`;
}

export function regionKnown(state: GameState, content: ContentIndex, regionId: string): boolean {
  const def = content.regions[regionId];
  if (!def) return false;
  if (state.loop.currentRegionId === regionId) return true;
  if (def.mapKnownFromStart) return true;
  if (state.flags[mapKnowledgeFlag(regionId)] === true) return true;
  if (state.persistent.unlockedRegions.includes(regionId)) return true;
  if (def.startingRegion && state.flags["wore_amulet_once"] === true) return true;
  return false;
}
