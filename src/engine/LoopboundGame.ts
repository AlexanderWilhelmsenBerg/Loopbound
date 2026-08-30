import { Game } from "./Game";
import type { ContentIndex } from "../model/content";
import {
  masterySpeedMultiplier,
  methodPracticeRepId,
  TRAVEL_PRACTICE_REP,
} from "./modifiers";

/** Game-specific progression rules layered over the generic engine.
 *
 * The core Game remains content-agnostic. Loopbound itself adds:
 *  - repeated journeys teach routes/shortcuts;
 *  - ordinary practical work teaches itself even if content omitted an explicit rep grant;
 *  - dangerous practice can kill before completion while still teaching the next loop.
 */
export class LoopboundGame extends Game {
  constructor(content: ContentIndex) {
    super(content);
  }

  override advanceLoop(loopDt: number): void {
    let remaining = loopDt;

    while (remaining > 0) {
      const task = this.state.loop.activeTask;
      const method =
        task?.kind === "action"
          ? this.content.actions[task.id]?.methods.find((candidate) => candidate.id === task.methodId) ??
            this.content.actions[task.id]?.methods[0]
          : undefined;

      if (task?.kind === "action" && method) {
        const authoredRepGrant = (method.grants ?? []).some(
          (grant) => grant.type === "muscleMemoryReps"
        );
        const inferredRep = !authoredRepGrant && !method.practice
          ? methodPracticeRepId(method)
          : null;

        if (method.practice || inferredRep) {
          // Never credit time beyond the instant the task actually completes.
          const step = Math.min(30, remaining, Math.max(0.001, task.remainingLoopSec));

          if (method.practice) {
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
          } else if (inferredRep && task.totalLoopSec > 0) {
            // A full action is one practice repetition; partial work earns the
            // matching fraction. This applies to future authored physical work
            // even when no explicit legacy rep grant was supplied.
            this.addPractice(inferredRep, step / task.totalLoopSec);
          }

          super.advanceLoop(step);
          remaining -= step;
          if (this.state.loop.ended) return;
          continue;
        }
      }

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
  }

  /** Dangerous committed combat cannot be bypassed by backgrounding the app. */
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
