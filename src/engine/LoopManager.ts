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

// ---------------------------------------------------------------------------
// LoopManager — the thing that makes this a time-loop game (spec §6).
// Pure functions so the reset/carryover model is unit-testable in isolation.
// ---------------------------------------------------------------------------

/** Build a brand-new LoopState strictly from persistent progress + content.
 *  This is the ONLY place a LoopState is constructed — never partially mutate
 *  an old one back to life (spec §5 "key rule"). */
export function createLoopState(state: Pick<GameState, "persistent" | "flags">, content: ContentIndex, loopNumber: number): LoopState {
  // Before the amulet is ever worn there is no loop to reset to, so loop 1
  // begins where the story begins — with Wren, in Orchard Row. Every loop
  // after that resets to the moment the clasp closed, in the Hollow.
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

  return {
    loopNumber,
    inLoopClockSec: 0,
    doomClock: { totalDurationSec: content.balance.doomClockTotalSec, elapsedSec: 0 },
    currentRegionId: startRegion,
    resources,
    generators: {},
    repsThisLoop: {},
    xpGainedThisLoop: xpGained,
    loreGainedThisLoop: [],
    journalGainedThisLoop: [],
    worldState: {},
    searchesThisLoop: {},
    takenThisLoop: {},
    unlockedActions: [],
    firedEvents: [],
    activeTask: null,
    pendingDialogue: null,
    notable: [],
    log: [],
    ended: null,
  };
}

/** Muscle Memory conversion (spec §6.4): reps this loop convert to points with
 *  a per-loop sqrt curve and a lifetime diminishing divisor so camping one
 *  action forever can't dominate. */
export function mmPointsForAction(
  reps: number,
  lifetimeRepsBefore: number,
  content: ContentIndex
): Decimal {
  if (reps <= 0) return D(0);
  const { repPointBase, lifetimeSoftCap } = content.balance.muscleMemory;
  const raw = repPointBase * Math.sqrt(reps);
  const diminished = raw / (1 + lifetimeRepsBefore / lifetimeSoftCap);
  // Round to 2dp with a token floor. A 0.1 floor flattened the whole lifetime
  // curve once an action passed ~1200 reps — every veteran action paid the same
  // as every other, which is exactly what the divisor exists to prevent.
  return D(Math.max(0.01, Math.round(diminished * 100) / 100));
}

const CAUSE_HEADLINES: Record<LoopEndCause, string> = {
  death: "You died.",
  voluntary_reset: "You let go of the loop.",
  objective_complete: "Objective complete.",
  doom_clock_expired: "The ritual completed. The world ended — and rewound.",
};

function flavorLine(loopNumber: number, cause: LoopEndCause): string {
  if (loopNumber <= 1) return "The amulet is cold against your chest. You are... back?";
  if (cause === "objective_complete") return "For once, the rewind feels like a choice.";
  if (loopNumber < 5) return "Every death is data. You remember everything.";
  if (loopNumber < 15) return "Your body forgets. Your hands don't.";
  if (loopNumber < 40) return "You've walked these woods more times than anyone alive.";
  return "How long has it been, really? The amulet never answers.";
}

/** Freeze the loop, compute end-of-loop rewards, mutate persistent progress,
 *  and return the LoopSummary for the prestige screen (spec §6.2). */
export function settleLoop(
  state: GameState,
  content: ContentIndex,
  cause: LoopEndCause,
  headline?: string
): LoopSummary {
  const loop = state.loop;

  // The time loop does not exist until the amulet is worn. A failed prologue is
  // therefore not Loop 2: it is another attempt at Loop 1, and absolutely
  // nothing learned/found before the amulet may become persistent progression.
  if (state.flags["wore_amulet_once"] !== true) {
    state.persistent = emptyPersistent();
    state.flags = {};
    state.meta.totalLoops = 0;
    loop.ended = { cause, headline: headline ?? CAUSE_HEADLINES[cause] };

    return {
      loopNumber: 1,
      cause,
      headline: headline ?? CAUSE_HEADLINES[cause],
      flavor: "The evening starts over. Without the amulet, nothing follows you back.",
      inLoopDurationSec: loop.inLoopClockSec,
      muscleMemory: { total: D(0), perAction: [] },
      aptitude: [],
      lore: [],
      journal: [],
      nextLoopNumber: 1,
    };
  }

  const p = state.persistent;

  const levelsBefore = {} as Record<SchoolId, number>;
  for (const s of ALL_SCHOOLS) levelsBefore[s] = p.aptitude[s].level;

  // 1) Muscle Memory points per distinct action performed this loop.
  let mmTotal = D(0);
  const perAction: LoopSummary["muscleMemory"]["perAction"] = [];
  for (const [repId, reps] of Object.entries(loop.repsThisLoop)) {
    const before = p.muscleMemory.lifetimeReps[repId] ?? 0;
    const pts = mmPointsForAction(reps, before, content);
    p.muscleMemory.lifetimeReps[repId] = before + reps;
    p.muscleMemory.points = p.muscleMemory.points.add(pts);
    mmTotal = mmTotal.add(pts);
    perAction.push({ repId, label: repLabel(repId), reps, points: pts });
  }
  perAction.sort((a, b) => b.points.cmp(a.points));

  // 2) Aptitude XP already accrued live during the loop (study/applied use);
  //    here we only snapshot per-school gains for the summary screen.
  const aptitude: LoopSummary["aptitude"] = ALL_SCHOOLS.filter((s) =>
    loop.xpGainedThisLoop[s].gt(0)
  ).map((s) => ({
    school: s,
    xp: loop.xpGainedThisLoop[s],
    levelBefore: levelsBefore[s],
    levelAfter: p.aptitude[s].level,
  }));

  // 3) Record the loop for stats & the "muscle memory" narrative payoff.
  const record: LoopRecord = {
    loopNumber: loop.loopNumber,
    cause,
    inLoopDurationSec: loop.inLoopClockSec,
    muscleMemoryGained: mmTotal.toString(),
    notable: [...loop.notable],
    endedAtReal: state.meta.lastSeenAt,
  };
  p.loopHistory.push(record);
  // loopHistoryCap is not in the validator's required-key list; without a
  // fallback, `length > undefined` is false and the "capped" buffer grows forever.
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
    muscleMemory: { total: mmTotal, perAction },
    aptitude,
    lore: [...loop.loreGainedThisLoop],
    journal: [...loop.journalGainedThisLoop],
    nextLoopNumber: loop.loopNumber + 1,
  };
}

function repLabel(repId: string): string {
  return repId
    .replace(/^rep_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Aptitude XP needed to go from `level` to `level + 1`. */
export function xpForNextLevel(level: number, content: ContentIndex): Decimal {
  const { xpBase, xpGrowth } = content.balance.aptitude;
  return D(xpBase).mul(D(xpGrowth).pow(level));
}

/** Whether a region is currently reachable on the route graph (spec §6.6). */
export function regionUnlocked(state: GameState, content: ContentIndex, regionId: string): boolean {
  const def = content.regions[regionId];
  if (!def) return false;
  if (def.startingRegion) return true;
  if (state.persistent.unlockedRegions.includes(regionId)) return true;
  if (def.unlockCondition && allConditionsMet(state, def.unlockCondition)) return true;
  return false;
}

/** Persistent flag used when dialogue, scouting, a map, a book, etc. teaches
 *  the protagonist that a region exists. It deliberately does not grant access. */
export function mapKnowledgeFlag(regionId: string): string {
  return `map_known_${regionId}`;
}

/** Whether the protagonist knows enough for a region to exist on the Routes
 *  screen. Knowledge is deliberately separate from access: a known road can
 *  still be blocked by its travel unlock conditions. */
export function regionKnown(state: GameState, content: ContentIndex, regionId: string): boolean {
  const def = content.regions[regionId];
  if (!def) return false;
  if (state.loop.currentRegionId === regionId) return true;
  if (def.mapKnownFromStart) return true;
  if (state.flags[mapKnowledgeFlag(regionId)] === true) return true;
  // Backward compatibility: old content that truly unlocked a route necessarily
  // taught the player where it was too.
  if (state.persistent.unlockedRegions.includes(regionId)) return true;
  if (def.startingRegion && state.flags["wore_amulet_once"] === true) return true;
  return false;
}