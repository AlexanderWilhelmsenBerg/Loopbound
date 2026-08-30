import { Game } from "./Game";
import type { ContentIndex } from "../model/content";
import {
  masterySpeedMultiplier,
  TRAVEL_PRACTICE_REP,
} from "./modifiers";

/** Game-specific progression rules layered over the generic engine.
 *
 * The core Game remains content-agnostic. Loopbound itself adds two authored
 * rules here:
 *  - travelling repeatedly teaches routes/shortcuts;
 *  - dangerous continuous practice can kill before an action completes while
 *    still banking experience for the next loop.
 */
export class LoopboundGame extends Game {
  constructor(content: ContentIndex) {
    super(content);
  }

  override advanceLoop(loopDt: number): void {
    let remaining = loopDt;

    // Dangerous practice needs small simulation slices so a test-sized advance
    // cannot jump from "just started" straight through the failure wall.
    while (remaining > 0) {
      const task = this.state.loop.activeTask;
      const method =
        task?.kind === "action"
          ? this.content.actions[task.id]?.methods.find((candidate) => candidate.id === task.methodId) ??
            this.content.actions[task.id]?.methods[0]
          : undefined;

      if (!task || task.kind !== "action" || !method?.practice) {
        const beforeTravel = task?.kind === "travel" ? task.id : null;
        super.advanceLoop(remaining);
        if (
          beforeTravel &&
          !this.state.loop.ended &&
          this.state.loop.currentRegionId === beforeTravel
        ) {
          this.addPractice(TRAVEL_PRACTICE_REP, 1);
        }
        return;
      }

      const step = Math.min(30, remaining);
      const practice = method.practice;
      this.addPractice(practice.repId, practice.repsPerLoopSec * step);

      if (practice.failure) {
        const elapsedKey = `practice_elapsed:${task.id}:${method.id}`;
        const elapsed = Number(this.state.loop.worldState[elapsedKey] ?? 0) + step;
        this.state.loop.worldState[elapsedKey] = elapsed;

        const speed = masterySpeedMultiplier(this.state, practice.repId);
        const survival =
          practice.failure.baseSurvivalSec *
          Math.pow(speed, practice.failure.masteryExponent);

        // If the action still has more work than this slice, the failure wall
        // gets first say. When mastery eventually makes total action time shorter
        // than survival, super.advanceLoop completes it normally and victory
        // story events fire.
        if (elapsed >= survival && task.remainingLoopSec > step) {
          this.state.loop.activeTask = null;
          this.log(
            `You lasted ${Math.round(elapsed / 60)} minutes. ` +
              `Swordplay familiarity is now ${speed.toFixed(2)}×.`
          );
          this.endLoop("death", practice.failure.headline);
          return;
        }
      }

      super.advanceLoop(step);
      remaining -= step;
      if (this.state.loop.ended) return;
    }
  }

  /** A dangerous committed fight is intentionally learned in visible play.
   * Base offline fast-forward only subtracts task time and would therefore let
   * a backgrounded app skip straight through the sentry's death wall. Freeze
   * that one class of task while away; ordinary travel/study/generators keep
   * their normal offline behavior. */
  override applyOfflineProgress(): void {
    const task = this.state.loop.activeTask;
    if (task?.kind === "action") {
      const action = this.content.actions[task.id];
      const method =
        action?.methods.find((candidate) => candidate.id === task.methodId) ?? action?.methods[0];
      if (method?.practice?.failure) {
        this.state.meta.lastSeenAt = Date.now();
        return;
      }
    }
    super.applyOfflineProgress();
  }

  override cancelTask(): void {
    const task = this.state.loop.activeTask;
    if (task?.kind === "action") {
      const action = this.content.actions[task.id];
      const method = action?.methods.find((candidate) => candidate.id === task.methodId) ?? action?.methods[0];
      if (method?.committed) {
        this.toast("Too late to back out now.");
        return;
      }
    }
    super.cancelTask();
  }

  private addPractice(repId: string, amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.state.loop.repsThisLoop[repId] =
      (this.state.loop.repsThisLoop[repId] ?? 0) + amount;
  }
}
