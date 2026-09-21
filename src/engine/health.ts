import type { ActionMethod, MethodDangerDef } from "../model/content";
import type { GameState } from "../model/types";

export const MAX_HEALTH = 100;

export type HealthSeverity = "Healthy" | "Injured" | "Critical" | "Dead";

export function healthSeverity(health: number): HealthSeverity {
  if (health <= 0) return "Dead";
  if (health <= 25) return "Critical";
  if (health < MAX_HEALTH) return "Injured";
  return "Healthy";
}

export function formatHealth(health: number): string {
  if (health <= 0) return "0";
  if (health >= MAX_HEALTH) return "100";
  if (health < 0.1) return "<0.1";
  return (Math.floor(health * 10) / 10).toFixed(1);
}

export function isValidMethodDanger(value: unknown): value is MethodDangerDef {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const danger = value as Partial<MethodDangerDef>;
  return (
    typeof danger.healthDamagePerHour === "number" &&
    Number.isFinite(danger.healthDamagePerHour) &&
    danger.healthDamagePerHour > 0 &&
    (danger.disclosure === "known" || danger.disclosure === "onFirstLoss") &&
    (danger.deathHeadline === undefined ||
      (typeof danger.deathHeadline === "string" && danger.deathHeadline.trim().length > 0))
  );
}

/** Undefined means authored safe. A present but malformed danger block is invalid. */
export function resolvedMethodDanger(method: ActionMethod): MethodDangerDef | null | undefined {
  if (method.danger === undefined) return null;
  return isValidMethodDanger(method.danger) ? method.danger : undefined;
}

export function healthDamageForSeconds(ratePerHour: number, livedSec: number): number {
  if (!Number.isFinite(ratePerHour) || ratePerHour <= 0) return 0;
  if (!Number.isFinite(livedSec) || livedSec <= 0) return 0;
  return (ratePerHour * livedSec) / 3600;
}

export function secondsUntilHealthZero(health: number, ratePerHour: number): number {
  if (!Number.isFinite(health) || health <= 0) return 0;
  if (!Number.isFinite(ratePerHour) || ratePerHour <= 0) return Number.POSITIVE_INFINITY;
  return (health * 3600) / ratePerHour;
}

export interface HealthDamageResult {
  before: number;
  after: number;
  lost: number;
  firstLoss: boolean;
  severityBefore: HealthSeverity;
  severityAfter: HealthSeverity;
}

export function applyHealthDamage(
  state: GameState,
  danger: MethodDangerDef,
  livedSec: number
): HealthDamageResult {
  const before = Math.min(MAX_HEALTH, Math.max(0, state.loop.health));
  const severityBefore = healthSeverity(before);
  const damage = healthDamageForSeconds(danger.healthDamagePerHour, livedSec);
  const after = Math.min(MAX_HEALTH, Math.max(0, before - damage));
  const lost = before - after;
  state.loop.health = after;
  if (lost > 0 && danger.disclosure === "onFirstLoss") {
    state.loop.healthDisclosed = true;
  }
  return {
    before,
    after,
    lost,
    firstLoss: before === MAX_HEALTH && lost > 0,
    severityBefore,
    severityAfter: healthSeverity(after),
  };
}

export function restoreHealth(state: GameState, amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (state.loop.ended || state.loop.health <= 0) return 0;
  const before = Math.min(MAX_HEALTH, Math.max(0, state.loop.health));
  const after = Math.min(MAX_HEALTH, before + amount);
  state.loop.health = after;
  return after - before;
}
