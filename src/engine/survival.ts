import type {
  ActionExertion,
  ContentIndex,
  ResourceDef,
  SurvivalNeedId,
  SurvivalResourceDef,
} from "../model/content";
import type { GameState } from "../model/types";
import { appendActivityLog } from "./activityLog";
import { D, type Decimal } from "./num";

export type HydrationState =
  | "Hydrated"
  | "Thirsty"
  | "Dehydrated"
  | "Dehydrated — Health falling";

export type SatietyState =
  | "Fed"
  | "Hungry"
  | "Starving"
  | "Starving — Health falling";

export interface SurvivalUseEvent {
  need: SurvivalNeedId;
  resourceId: string;
  resourceName: string;
  before: number;
  after: number;
  remaining: Decimal;
  automatic: boolean;
}

export interface SurvivalProjection {
  hydration: number;
  satiety: number;
  hydrationRoutineUses: number;
  satietyRoutineUses: number;
  hydrationReachedZero: boolean;
  satietyReachedZero: boolean;
}

function maxNeed(content: ContentIndex): number {
  const max = content.balance.survival?.needMax;
  return Number.isFinite(max) && max > 0 ? max : 100;
}

export function formatNeed(value: number, max = 100): string {
  if (value <= 0) return "0";
  if (value >= max) return String(max);
  if (value < 0.1) return "<0.1";
  return (Math.floor(value * 10) / 10).toFixed(1);
}

export function hydrationState(value: number): HydrationState {
  if (value <= 0) return "Dehydrated — Health falling";
  if (value < 70 && value > 40) return "Thirsty";
  if (value <= 40) return "Dehydrated";
  return "Hydrated";
}

export function satietyState(value: number): SatietyState {
  if (value <= 0) return "Starving — Health falling";
  if (value < 70 && value > 40) return "Hungry";
  if (value <= 40) return "Starving";
  return "Fed";
}

export function isValidSurvivalResource(value: unknown): value is SurvivalResourceDef {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const candidate = value as Partial<SurvivalResourceDef>;
  if (candidate.need !== "hydration" && candidate.need !== "satiety") return false;
  if (
    typeof candidate.restoreAmount !== "number" ||
    !Number.isFinite(candidate.restoreAmount) ||
    candidate.restoreAmount <= 0
  ) {
    return false;
  }
  if (candidate.usePolicy !== "routine" && candidate.usePolicy !== "protected") return false;
  if (candidate.usePolicy === "routine") {
    return (
      typeof candidate.routinePriority === "number" &&
      Number.isFinite(candidate.routinePriority)
    );
  }
  return candidate.routinePriority === undefined;
}

/** Undefined means malformed authored metadata; null means no Survival behavior. */
export function resolvedSurvivalResource(
  resource: ResourceDef
): SurvivalResourceDef | null | undefined {
  if (resource.survival === undefined) return null;
  return isValidSurvivalResource(resource.survival) ? resource.survival : undefined;
}

export function needDrainRatePerHour(
  content: ContentIndex,
  need: SurvivalNeedId,
  exertion: ActionExertion
): number {
  const cfg = content.balance.survival;
  const multiplier = cfg.exertionMultipliers[exertion][need];
  return cfg[need].baseDrainPerHour * multiplier;
}

export function needLossForSeconds(
  content: ContentIndex,
  need: SurvivalNeedId,
  exertion: ActionExertion,
  livedSec: number
): number {
  if (!Number.isFinite(livedSec) || livedSec <= 0) return 0;
  return (needDrainRatePerHour(content, need, exertion) * livedSec) / 3600;
}

export function secondsUntilNeedValue(
  content: ContentIndex,
  need: SurvivalNeedId,
  exertion: ActionExertion,
  current: number,
  target: number
): number {
  if (!Number.isFinite(current) || current <= target) return Number.POSITIVE_INFINITY;
  const rate = needDrainRatePerHour(content, need, exertion);
  if (!Number.isFinite(rate) || rate <= 0) return Number.POSITIVE_INFINITY;
  return ((current - target) * 3600) / rate;
}

/** Next boundary that can change simulation policy: routine threshold or zero. */
export function secondsUntilSurvivalBoundary(
  state: GameState,
  content: ContentIndex,
  exertion: ActionExertion
): number {
  let seconds = Number.POSITIVE_INFINITY;
  for (const need of ["hydration", "satiety"] as const) {
    const current = state.loop[need];
    if (current <= 0) continue;
    const threshold = content.balance.survival[need].autoUseThreshold;
    const target = current > threshold ? threshold : 0;
    seconds = Math.min(
      seconds,
      secondsUntilNeedValue(content, need, exertion, current, target)
    );
  }
  return seconds;
}

export function applySurvivalDrain(
  state: GameState,
  content: ContentIndex,
  exertion: ActionExertion,
  livedSec: number
): void {
  const max = maxNeed(content);
  for (const need of ["hydration", "satiety"] as const) {
    const before = Math.min(max, Math.max(0, state.loop[need]));
    const after = Math.min(
      max,
      Math.max(0, before - needLossForSeconds(content, need, exertion, livedSec))
    );
    state.loop[need] = after;
  }
}

export function zeroNeedHealthDamageRate(state: GameState, content: ContentIndex): number {
  let rate = 0;
  if (state.loop.hydration <= 0) {
    rate += content.balance.survival.hydration.zeroHealthDamagePerHour;
  }
  if (state.loop.satiety <= 0) {
    rate += content.balance.survival.satiety.zeroHealthDamagePerHour;
  }
  return rate;
}

function routineCandidates(
  state: GameState,
  content: ContentIndex,
  need: SurvivalNeedId
): { resource: ResourceDef; survival: SurvivalResourceDef }[] {
  return Object.values(content.resources)
    .flatMap((resource) => {
      const survival = resolvedSurvivalResource(resource);
      if (
        !survival ||
        survival === undefined ||
        survival.need !== need ||
        survival.usePolicy !== "routine" ||
        !(state.loop.resources[resource.id] ?? D(0)).gte(1)
      ) {
        return [];
      }
      return [{ resource, survival }];
    })
    .sort(
      (a, b) =>
        (a.survival.routinePriority ?? 0) - (b.survival.routinePriority ?? 0) ||
        a.resource.id.localeCompare(b.resource.id)
    );
}

function activityText(event: SurvivalUseEvent): string {
  const needName = event.need === "hydration" ? "Hydration" : "Satiety";
  const mode = event.automatic ? "Automatic" : "Manual";
  const remaining = event.remaining.toNumber();
  return `${mode} · ${event.resourceName} ×1 · ${needName} ${formatNeed(event.before)} → ${formatNeed(event.after)} · ${formatNeed(remaining)} left`;
}

function automaticBatchText(events: SurvivalUseEvent[]): string {
  const first = events[0];
  const last = events[events.length - 1];
  const needName = first.need === "hydration" ? "Hydration" : "Satiety";
  const used = new Map<string, number>();
  for (const event of events) {
    used.set(event.resourceName, (used.get(event.resourceName) ?? 0) + 1);
  }
  const resources = [...used.entries()]
    .map(([name, count]) => `${name} ×${count}`)
    .join(", ");
  return `Automatic · ${resources} · ${needName} ${formatNeed(first.before)} → ${formatNeed(last.after)} · ${formatNeed(last.remaining.toNumber())} last-source stock left`;
}

function consumeResource(
  state: GameState,
  content: ContentIndex,
  resource: ResourceDef,
  survival: SurvivalResourceDef,
  automatic: boolean
): SurvivalUseEvent | null {
  const quantity = state.loop.resources[resource.id] ?? D(0);
  if (quantity.lt(1)) return null;

  const max = maxNeed(content);
  const before = Math.min(max, Math.max(0, state.loop[survival.need]));
  if (before >= max) return null;

  // Atomic synchronous mutation: no notify/save/log callback runs between these.
  const remaining = quantity.sub(1);
  const after = Math.min(max, before + survival.restoreAmount);
  state.loop.resources[resource.id] = remaining;
  state.loop[survival.need] = after;

  const event: SurvivalUseEvent = {
    need: survival.need,
    resourceId: resource.id,
    resourceName: resource.displayName,
    before,
    after,
    remaining,
    automatic,
  };
  return event;
}

/** Reconcile all eligible routine supplies. Calling repeatedly is idempotent. */
export function reconcileRoutineSupplies(
  state: GameState,
  content: ContentIndex,
  onlyNeed?: SurvivalNeedId
): SurvivalUseEvent[] {
  const events: SurvivalUseEvent[] = [];
  const needs = onlyNeed ? [onlyNeed] : (["hydration", "satiety"] as const);

  for (const need of needs) {
    const threshold = content.balance.survival[need].autoUseThreshold;
    while (state.loop[need] <= threshold) {
      const candidate = routineCandidates(state, content, need)[0];
      if (!candidate) break;
      const event = consumeResource(
        state,
        content,
        candidate.resource,
        candidate.survival,
        true
      );
      if (!event) break;
      events.push(event);
    }
    const needEvents = events.filter((event) => event.need === need);
    if (needEvents.length > 0) {
      appendActivityLog(state, {
        kind: "action",
        title: "Routine supply",
        text: automaticBatchText(needEvents),
      });
    }
  }
  return events;
}

export function manualUseSurvivalResource(
  state: GameState,
  content: ContentIndex,
  resourceId: string
): SurvivalUseEvent | null {
  const resource = content.resources[resourceId];
  if (!resource) return null;
  const survival = resolvedSurvivalResource(resource);
  if (!survival || survival === undefined) return null;
  const event = consumeResource(state, content, resource, survival, false);
  if (event) {
    appendActivityLog(state, {
      kind: "action",
      title: "Supply used",
      text: activityText(event),
    });
  }
  return event;
}

/** Ensure content-added resources are usable by old saves without minting partial units. */
export function ensureResourceDefaults(state: GameState, content: ContentIndex): void {
  for (const resource of Object.values(content.resources)) {
    const existing = state.loop.resources[resource.id];
    if (existing === undefined) {
      state.loop.resources[resource.id] = D(resource.startAmount ?? 0);
      continue;
    }
    const numeric = existing.toNumber();
    if (!Number.isFinite(numeric) || numeric < 0) {
      state.loop.resources[resource.id] = D(0);
    }
  }
}

function projectedRoutineSupplies(
  state: GameState,
  content: ContentIndex,
  need: SurvivalNeedId
): { restore: number; priority: number; id: string; quantity: number }[] {
  return Object.values(content.resources)
    .flatMap((resource) => {
      const survival = resolvedSurvivalResource(resource);
      if (!survival || survival.need !== need || survival.usePolicy !== "routine") return [];
      const quantity = Math.max(
        0,
        Math.floor((state.loop.resources[resource.id] ?? D(0)).toNumber())
      );
      if (quantity < 1) return [];
      return [{
        restore: survival.restoreAmount,
        priority: survival.routinePriority ?? 0,
        id: resource.id,
        quantity,
      }];
    })
    .sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
}

function projectNeed(
  state: GameState,
  content: ContentIndex,
  need: SurvivalNeedId,
  exertion: ActionExertion,
  durationSec: number
): { value: number; uses: number; reachedZero: boolean } {
  const max = maxNeed(content);
  const threshold = content.balance.survival[need].autoUseThreshold;
  const rate = needDrainRatePerHour(content, need, exertion) / 3600;
  let value = Math.min(max, Math.max(0, state.loop[need]));
  let remaining = Math.max(0, durationSec);
  let uses = 0;
  let reachedZero = value <= 0;
  const supplies = projectedRoutineSupplies(state, content, need);

  const consume = (): boolean => {
    if (value > threshold) return false;
    const candidate = supplies.find((supply) => supply.quantity >= 1);
    if (!candidate) return false;
    candidate.quantity -= 1;
    value = Math.min(max, value + candidate.restore);
    uses += 1;
    return true;
  };

  while (consume()) {
    // A restore may still leave the need at/below threshold.
  }

  if (rate <= 0 || remaining <= 0) {
    return { value, uses, reachedZero };
  }

  let guard = 0;
  while (remaining > 0 && value > 0 && guard++ < 128) {
    const target = value > threshold ? threshold : 0;
    const toBoundary = Math.max(0, (value - target) / rate);
    if (remaining < toBoundary || !Number.isFinite(toBoundary)) {
      value = Math.max(0, value - rate * remaining);
      remaining = 0;
      break;
    }

    value = target;
    remaining -= toBoundary;
    if (value <= 0) {
      reachedZero = true;
      break;
    }
    while (consume()) {
      // Deterministic priority ordering can consume repeatedly at one boundary.
    }
    if (value <= threshold && !supplies.some((supply) => supply.quantity >= 1)) {
      value = Math.max(0, value - rate * remaining);
      if (value <= 0) reachedZero = true;
      remaining = 0;
    }
  }

  return { value, uses, reachedZero };
}

export function projectSurvival(
  state: GameState,
  content: ContentIndex,
  exertion: ActionExertion,
  durationSec: number
): SurvivalProjection {
  const hydration = projectNeed(state, content, "hydration", exertion, durationSec);
  const satiety = projectNeed(state, content, "satiety", exertion, durationSec);
  return {
    hydration: hydration.value,
    satiety: satiety.value,
    hydrationRoutineUses: hydration.uses,
    satietyRoutineUses: satiety.uses,
    hydrationReachedZero: hydration.reachedZero,
    satietyReachedZero: satiety.reachedZero,
  };
}

export function qualitativeSurvivalAdvisory(
  state: GameState,
  content: ContentIndex,
  exertion: ActionExertion,
  durationSec: number,
  showHydration: boolean,
  showSatiety: boolean
): string | null {
  const projection = projectSurvival(state, content, exertion, durationSec);
  const messages: string[] = [];

  if (showHydration) {
    if (projection.hydrationReachedZero) {
      messages.push("Water will run out during this activity");
    } else if (projection.hydrationRoutineUses > 0) {
      messages.push("Water likely needed");
    } else if (state.loop.hydration >= 70 && projection.hydration < 70) {
      messages.push("Water recommended");
    }
  }

  if (showSatiety) {
    if (projection.satietyReachedZero) {
      messages.push("Food will run out during this activity");
    } else if (projection.satietyRoutineUses > 0) {
      messages.push("Food likely needed");
    } else if (state.loop.satiety >= 70 && projection.satiety < 70) {
      messages.push("Food recommended");
    }
  }

  return messages.length > 0 ? messages.join(" · ") : null;
}
