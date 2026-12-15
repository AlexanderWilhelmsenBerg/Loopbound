import type {
  CatastropheProfileDef,
  ContentIndex,
  DeadlineKnowledgeDef,
  LoopStateMachineDef,
  StoryEvent,
} from "../model/content";
import type { GameState } from "../model/types";
import { SHORT_CLOCK_PACING } from "../content/playtestPacing";
import { allConditionsMet } from "./conditions";
import { formatWorldTime } from "./worldTime";

const EPSILON = 1e-6;

const SCHEDULED_BOUNDARY_PREFIX = "engine:scheduledBoundary:";

/** Establish the playable loop’s origin after a timed opening scene. */
export function beginLoopClock(state: GameState, content: ContentIndex): void {
  const loop = state.loop;
  const priorElapsed = loop.inLoopClockSec;
  loop.inLoopClockSec = 0;
  loop.doomClock.elapsedSec = 0;
  // Strict cutoffs skipped during the opening can now resolve on loop time.
  loop.resolvedBoundaries = [];

  // Older saves may have played absolute loop events during the opening.
  // Only rearm the affected clock events. Keep the player's opening actions,
  // resources, and any discoveries recorded by those saves.
  const fired = new Set(loop.firedEvents);
  const stale = new Set<string>();
  for (const event of content.storyEvents) {
    if (!fired.has(event.id) || (event.trigger.type !== "inLoopBoundary" && event.trigger.type !== "inLoopTimeAtLeast") ||
      !event.conditions?.some((c) => c.type === "flag" && c.flag === "wore_amulet_once" && c.equals === true)) continue;

    stale.add(event.id);
    for (const effect of event.effects) {
      if (effect.type === "setLoopFlag") delete loop.worldState[effect.flag];
      if (effect.type !== "transitionLoopState") continue;
      const machine = content.loopStateMachines[effect.machineId];
      if (!machine) continue;
      loop.worldState[machine.id] = machine.initialState;
      const profile = profileForMachineState(state, content, machine, machine.initialState);
      if (profile) installProfile(state, profile);
    }
  }
  if (stale.size) loop.firedEvents = loop.firedEvents.filter((id) => !stale.has(id));

  for (const [key, due] of Object.entries(loop.worldState)) {
    if (key.startsWith(SCHEDULED_BOUNDARY_PREFIX) && typeof due === "number") {
      loop.worldState[key] = Math.max(0, due - priorElapsed);
    }
  }
}

export function scheduleBoundary(
  state: GameState,
  boundaryId: string,
  delaySec: number
): void {
  if (!boundaryId || !Number.isFinite(delaySec) || delaySec < 0) return;
  state.loop.worldState[`${SCHEDULED_BOUNDARY_PREFIX}${boundaryId}`] =
    state.loop.inLoopClockSec + delaySec;
}

function scheduledBoundarySec(state: GameState, boundaryId: string): number | null {
  const value = state.loop.worldState[`${SCHEDULED_BOUNDARY_PREFIX}${boundaryId}`];
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

export function dueScheduledBoundaryIds(
  state: GameState,
  content: ContentIndex
): string[] {
  const ids = new Set<string>();
  for (const event of content.storyEvents) {
    if (event.trigger.type !== "scheduledBoundary") continue;
    const sec = scheduledBoundarySec(state, event.trigger.boundaryId);
    if (sec !== null && sec <= state.loop.inLoopClockSec + EPSILON) {
      ids.add(event.trigger.boundaryId);
    }
  }
  return [...ids].sort((a, b) => {
    const aSec = scheduledBoundarySec(state, a) ?? Number.POSITIVE_INFINITY;
    const bSec = scheduledBoundarySec(state, b) ?? Number.POSITIVE_INFINITY;
    return aSec - bSec || a.localeCompare(b);
  });
}

export function clearScheduledBoundary(state: GameState, boundaryId: string): void {
  delete state.loop.worldState[`${SCHEDULED_BOUNDARY_PREFIX}${boundaryId}`];
}

function hasOwn(record: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

export type DeadlineKnowledgeStage = "unknown" | "approximate" | "exact" | "historical";

export interface DeadlineProjection {
  id: string;
  stage: DeadlineKnowledgeStage;
  /** Exact target is exposed only when exact Knowledge legitimately permits it. */
  targetSec: number | null;
  text: string | null;
  exact: boolean;
}

export function loopStateValue(
  state: GameState,
  content: ContentIndex,
  machineId: string
): string | null {
  const machine = content.loopStateMachines[machineId];
  if (!machine) return null;
  const value = state.loop.worldState[machineId];
  return typeof value === "string" && machine.states.includes(value)
    ? value
    : machine.initialState;
}

export function catastropheProfileForPacing(
  state: Pick<GameState, "meta">,
  content: ContentIndex,
  profileId: string
): CatastropheProfileDef | null {
  const profile = content.catastropheProfiles[profileId];
  if (!profile) return null;
  const shortSec = state.meta?.pacingPreset === "shortClock"
    ? SHORT_CLOCK_PACING.catastropheSeconds.get(profileId)
    : undefined;
  return shortSec === undefined ? profile : { ...profile, absoluteDeadlineSec: shortSec };
}

function profileForMachineState(
  state: Pick<GameState, "meta">,
  content: ContentIndex,
  machine: LoopStateMachineDef,
  stateValue: string
): CatastropheProfileDef | null {
  const profileId = machine.catastropheProfileByState?.[stateValue];
  return profileId ? catastropheProfileForPacing(state, content, profileId) : null;
}

function installProfile(state: GameState, profile: CatastropheProfileDef): void {
  state.loop.doomClock.profileId = profile.id;
  state.loop.doomClock.totalDurationSec = profile.absoluteDeadlineSec;
  state.loop.doomClock.elapsedSec = Math.min(
    Math.max(0, state.loop.doomClock.elapsedSec),
    profile.absoluteDeadlineSec
  );
}

/** Apply one authored state-machine edge. Same-state requests are idempotent;
 *  undeclared edges fail closed. Profile replacement is absolute and atomic. */
export function transitionLoopState(
  state: GameState,
  content: ContentIndex,
  machineId: string,
  to: string
): boolean {
  const machine = content.loopStateMachines[machineId];
  if (!machine || !machine.states.includes(to)) return false;
  const from = loopStateValue(state, content, machineId);
  if (!from) return false;

  if (from !== to) {
    const allowed = machine.transitions.some((edge) => edge.from === from && edge.to === to);
    if (!allowed) return false;
    state.loop.worldState[machineId] = to;
  }

  const profile = profileForMachineState(state, content, machine, to);
  if (profile) installProfile(state, profile);
  return true;
}

/** Repair content-coupled physical truth after deserialize. Legacy/malformed
 *  state can never manufacture a favourable state. */
export function repairPhysicalDeadlineState(state: GameState, content: ContentIndex): void {
  const loop = state.loop;
  if (!loop.resolvedBoundaries) loop.resolvedBoundaries = [];

  // Scheduled local boundaries are physical loop state. Malformed imported
  // timestamps fail closed at the current clock rather than silently erasing a threat.
  for (const [key, value] of Object.entries(loop.worldState)) {
    if (!key.startsWith(SCHEDULED_BOUNDARY_PREFIX)) continue;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      loop.worldState[key] = Math.max(0, loop.inLoopClockSec);
    }
  }

  const loopRecord = loop as unknown as Record<string, unknown>;
  const rawDoomValue = loopRecord.doomClock;
  const rawDoom =
    rawDoomValue && typeof rawDoomValue === "object" && !Array.isArray(rawDoomValue)
      ? (rawDoomValue as Record<string, unknown>)
      : {};
  const repairedElapsed =
    typeof rawDoom.elapsedSec === "number" && Number.isFinite(rawDoom.elapsedSec)
      ? Math.max(0, rawDoom.elapsedSec)
      : Number.isFinite(loop.inLoopClockSec)
        ? Math.max(0, loop.inLoopClockSec)
        : 0;

  if (rawDoomValue !== rawDoom) {
    loop.doomClock = {
      profileId: "",
      totalDurationSec: 0,
      elapsedSec: repairedElapsed,
    };
  } else {
    loop.doomClock.elapsedSec = repairedElapsed;
  }

  for (const machine of Object.values(content.loopStateMachines)) {
    const rawState = loop.worldState[machine.id];
    const stateValid = typeof rawState === "string" && machine.states.includes(rawState);
    const candidateState = stateValid ? rawState : machine.initialState;
    const expected = profileForMachineState(state, content, machine, candidateState);

    let consistent = stateValid;
    if (expected) {
      consistent =
        consistent &&
        rawDoom.profileId === expected.id &&
        rawDoom.totalDurationSec === expected.absoluteDeadlineSec;
    }

    if (!consistent) {
      loop.worldState[machine.id] = machine.initialState;
      const baseline = profileForMachineState(state, content, machine, machine.initialState);
      if (baseline) installProfile(state, baseline);
    } else {
      loop.worldState[machine.id] = candidateState;
      if (expected) installProfile(state, expected);
    }
  }

  // Content without a profile-owning state machine still gets a conservative
  // profile repair instead of trusting arbitrary imported clock values.
  const active = catastropheProfileForPacing(state, content, loop.doomClock.profileId);
  if (
    !active ||
    !Number.isFinite(active.absoluteDeadlineSec) ||
    active.absoluteDeadlineSec <= 0 ||
    loop.doomClock.totalDurationSec !== active.absoluteDeadlineSec
  ) {
    const baseline = Object.keys(content.catastropheProfiles)
      .map((id) => catastropheProfileForPacing(state, content, id)!)
      .sort((a, b) => a.absoluteDeadlineSec - b.absoluteDeadlineSec || a.id.localeCompare(b.id))[0];
    if (baseline) installProfile(state, baseline);
  }
}

export function activeCatastropheProfile(
  state: GameState,
  content: ContentIndex
): CatastropheProfileDef | null {
  const profile = catastropheProfileForPacing(state, content, state.loop.doomClock.profileId);
  if (!profile) return null;
  if (profile.absoluteDeadlineSec !== state.loop.doomClock.totalDurationSec) return null;
  return profile;
}

export function boundaryEventSec(state: GameState, event: StoryEvent): number | null {
  if (event.trigger.type !== "inLoopBoundary") return null;
  return (state.meta?.pacingPreset === "shortClock"
    ? SHORT_CLOCK_PACING.boundarySeconds.get(event.id)
    : undefined) ?? event.trigger.sec;
}

export function deadlineTargetSec(
  state: GameState,
  content: ContentIndex,
  def: DeadlineKnowledgeDef
): number | null {
  if (def.target.type === "catastropheProfile") {
    return catastropheProfileForPacing(state, content, def.target.profileId)?.absoluteDeadlineSec ?? null;
  }
  const eventId = def.target.eventId;
  const event = content.storyEvents.find((candidate) => candidate.id === eventId);
  return event ? boundaryEventSec(state, event) : null;
}

export function unresolvedStrictBoundaryEvents(
  state: GameState,
  content: ContentIndex
) {
  const resolved = new Set(state.loop.resolvedBoundaries ?? []);
  return content.storyEvents
    .filter(
      (event) =>
        event.trigger.type === "inLoopBoundary" &&
        !resolved.has(event.id)
    )
    .sort((a, b) => {
      const aSec = boundaryEventSec(state, a) ?? 0;
      const bSec = boundaryEventSec(state, b) ?? 0;
      return aSec - bSec || (b.priority ?? 0) - (a.priority ?? 0) || a.id.localeCompare(b.id);
    });
}

export function secondsUntilNextScheduledBoundary(
  state: GameState,
  content: ContentIndex
): number {
  let next = Number.POSITIVE_INFINITY;
  for (const event of content.storyEvents) {
    if (event.trigger.type !== "scheduledBoundary") continue;
    const sec = scheduledBoundarySec(state, event.trigger.boundaryId);
    if (sec === null) continue;
    next = Math.min(next, Math.max(0, sec - state.loop.inLoopClockSec));
  }
  return next;
}

/** Physical split point used by both live and offline progression. */
export function secondsUntilNextPhysicalBoundary(
  state: GameState,
  content: ContentIndex
): number {
  const doomLeft = Math.max(
    0,
    state.loop.doomClock.totalDurationSec - state.loop.doomClock.elapsedSec
  );
  let next = doomLeft;
  for (const event of unresolvedStrictBoundaryEvents(state, content)) {
    const sec = boundaryEventSec(state, event);
    if (sec === null) continue;
    const left = sec - state.loop.inLoopClockSec;
    if (left > EPSILON) next = Math.min(next, left);
    else if (left >= -EPSILON) return 0;
  }
  for (const event of content.storyEvents) {
    if (event.trigger.type !== "scheduledBoundary") continue;
    const sec = scheduledBoundarySec(state, event.trigger.boundaryId);
    if (sec === null) continue;
    const left = sec - state.loop.inLoopClockSec;
    if (left > EPSILON) next = Math.min(next, left);
    else if (left >= -EPSILON) return 0;
    else return 0;
  }
  return Math.max(0, next);
}

export function dueStrictBoundarySeconds(
  state: GameState,
  content: ContentIndex
): number[] {
  const due = new Set<number>();
  for (const event of unresolvedStrictBoundaryEvents(state, content)) {
    const sec = boundaryEventSec(state, event);
    if (sec !== null && sec <= state.loop.inLoopClockSec + EPSILON) due.add(sec);
  }
  return [...due].sort((a, b) => a - b);
}

export function markBoundaryResolvedAt(
  state: GameState,
  content: ContentIndex,
  sec: number
): void {
  const ledger = new Set(state.loop.resolvedBoundaries ?? []);
  for (const event of content.storyEvents) {
    const eventSec = boundaryEventSec(state, event);
    if (eventSec !== null && Math.abs(eventSec - sec) <= EPSILON) ledger.add(event.id);
  }
  state.loop.resolvedBoundaries = [...ledger];
}

export function resolveDeadlineProjection(
  state: GameState,
  content: ContentIndex,
  id: string
): DeadlineProjection {
  const def = content.deadlineKnowledge[id];
  if (!def) return { id, stage: "unknown", targetSec: null, text: null, exact: false };

  const targetActive =
    def.target.type === "catastropheProfile"
      ? state.loop.doomClock.profileId === def.target.profileId
      : true;
  const applicable =
    targetActive && allConditionsMet(state, content, def.appliesWhen);

  const matched = [...(def.stages ?? [])]
    .filter(
      (stage) =>
        Array.isArray(stage.conditions) &&
        stage.conditions.length > 0 &&
        allConditionsMet(state, content, stage.conditions)
    )
    .sort((a, b) => b.rank - a.rank || a.id.localeCompare(b.id))[0];

  if (!matched) {
    return { id, stage: "unknown", targetSec: null, text: null, exact: false };
  }

  const rawTarget = deadlineTargetSec(state, content, def);
  const approximateText = (state.meta?.pacingPreset === "shortClock"
    ? SHORT_CLOCK_PACING.approximateTiming.get(matched.id)
    : undefined) ?? matched.text;
  const exactText =
    rawTarget === null
      ? null
      : `${def.exactPrefix ? `${def.exactPrefix.trim()} ` : ""}${formatWorldTime(rawTarget)}`;

  const preserveApproximate = matched.precision === "approximate" &&
    !!def.unobservedWhen?.length && allConditionsMet(state, content, def.unobservedWhen);
  if (!applicable && !preserveApproximate) {
    if (!def.historicalWhenInactive) {
      return { id, stage: "unknown", targetSec: null, text: null, exact: false };
    }
    return {
      id,
      stage: "historical",
      targetSec:
        matched.precision === "exact" && rawTarget !== null ? rawTarget : null,
      text:
        matched.precision === "exact"
          ? exactText
          : typeof approximateText === "string"
            ? approximateText
            : null,
      exact: matched.precision === "exact" && rawTarget !== null,
    };
  }

  if (matched.precision === "exact" && rawTarget !== null && exactText) {
    return { id, stage: "exact", targetSec: rawTarget, text: exactText, exact: true };
  }
  if (matched.precision === "approximate" && typeof approximateText === "string") {
    return {
      id,
      stage: "approximate",
      targetSec: null,
      text: approximateText,
      exact: false,
    };
  }
  return { id, stage: "unknown", targetSec: null, text: null, exact: false };
}

export interface DeadlineCompletionFeasibility {
  known: boolean;
  succeeds: boolean | null;
  text: string | null;
}

/** Strict completion comparison exposed only through exact active Knowledge. */
export function resolveCompletionDeadlineFeasibility(
  state: GameState,
  content: ContentIndex,
  knowledgeId: string | undefined,
  resultingDurationSec: number
): DeadlineCompletionFeasibility {
  if (!knowledgeId || !Number.isFinite(resultingDurationSec) || resultingDurationSec < 0) {
    return { known: false, succeeds: null, text: null };
  }
  const projection = resolveDeadlineProjection(state, content, knowledgeId);
  if (projection.stage !== "exact" || !projection.exact || projection.targetSec === null) {
    return { known: false, succeeds: null, text: null };
  }
  const finishesBefore =
    state.loop.inLoopClockSec + resultingDurationSec < projection.targetSec;
  return {
    known: true,
    succeeds: finishesBefore,
    text: finishesBefore
      ? "Completes before the known deadline."
      : "Too late — completion would reach or pass the known deadline.",
  };
}

export function activeCatastropheDeadlineProjection(
  state: GameState,
  content: ContentIndex
): DeadlineProjection | null {
  const id = catastropheKnowledgeIdForProfile(content, state.loop.doomClock.profileId);
  if (!id) return null;
  return resolveDeadlineProjection(state, content, id);
}

export function catastropheKnowledgeIdForProfile(
  content: ContentIndex,
  profileId: string
): string | null {
  return (
    Object.values(content.deadlineKnowledge).find(
      (def) => def.target.type === "catastropheProfile" && def.target.profileId === profileId
    )?.id ?? null
  );
}

/** True only when every authored deadline that lands on this timestamp permits
 *  exact disclosure. Used by log/history/summary so hidden precision cannot
 *  leak through a secondary surface. */
export function canRevealExactDeadlineTimestamp(
  state: GameState,
  content: ContentIndex,
  sec: number
): boolean {
  const matching = Object.values(content.deadlineKnowledge).filter((def) => {
    const target = deadlineTargetSec(state, content, def);
    return target !== null && Math.abs(target - sec) <= EPSILON;
  });
  if (matching.length === 0) return true;
  return matching.every((def) => resolveDeadlineProjection(state, content, def.id).exact);
}

export function safeDeadlineTimestampText(
  state: GameState,
  content: ContentIndex,
  sec: number,
  exactFormatter: (value: number) => string
): string {
  return canRevealExactDeadlineTimestamp(state, content, sec)
    ? exactFormatter(sec)
    : "time known only approximately";
}

export function stateMachineHasState(
  content: ContentIndex,
  machineId: string,
  stateValue: string
): boolean {
  const machine = content.loopStateMachines[machineId];
  return !!machine && hasOwn(machine.catastropheProfileByState ?? {}, stateValue)
    ? machine.states.includes(stateValue)
    : !!machine && machine.states.includes(stateValue);
}
