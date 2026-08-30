import { Game } from "./Game";
import type { ContentIndex } from "../model/content";
import {
  generatorLearned,
  masterySpeedMultiplier,
  methodPracticeRepId,
  travelPracticeRepId,
} from "./modifiers";

/** Game-specific progression rules layered over the generic engine.
 *
 * Loopbound advances *lived* time, not wall-clock waiting time. The doom clock,
 * generators and (later) hunger/thirst all move only while the player has
 * deliberately committed to an activity: an action, journey or study session.
 * This keeps survival pressure attached to choices instead of menu idling.
 *
 * This layer also adds:
 *  - repeated journeys teach the terrain around their origin region;
 *  - ordinary practical work teaches itself even if content omitted a rep grant;
 *  - dangerous practice can kill before completion while still teaching the next loop;
 *  - construction is impossible until the character has actually learned it.
 */
export class LoopboundGame extends Game {
  constructor(content: ContentIndex) {
    super(content);
  }

  override advanceLoop(loopDt: number): void {
    if (!Number.isFinite(loopDt) || loopDt <= 0) return;

    let remaining = loopDt;

    while (remaining > 0) {
      const task = this.state.loop.activeTask;

      // No chosen activity = no in-world time. This is the central hook future
      // food/water drains should share: survival costs active lived seconds.
      if (!task) return;

      const method =
        task.kind === "action"
          ? this.content.actions[task.id]?.methods.find((candidate) => candidate.id === task.methodId) ??
            this.content.actions[task.id]?.methods[0]
          : undefined;

      if (task.kind === "action" && method) {
        const authoredRepGrant = (method.grants ?? []).some(
          (grant) => grant.type === "muscleMemoryReps"
        );
        const inferredRep = !authoredRepGrant && !method.practice
          ? methodPracticeRepId(method)
          : null;

        if (method.practice || inferredRep) {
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
            this.addPractice(inferredRep, step / task.totalLoopSec);
          }

          super.advanceLoop(step);
          remaining -= step;
          if (this.state.loop.ended) return;
          continue;
        }
      }

      // Study is open-ended. Finite actions/travel are clamped to their actual
      // remaining duration so an oversized tick cannot burn idle time *after*
      // the activity has completed.
      const step = task.kind === "study"
        ? remaining
        : Math.min(remaining, Math.max(0.001, task.remainingLoopSec));

      const travelOrigin = task.kind === "travel" ? this.state.loop.currentRegionId : null;
      const travelDestination = task.kind === "travel" ? task.id : null;

      super.advanceLoop(step);
      remaining -= step;

      if (
        travelOrigin &&
        travelDestination &&
        !this.state.loop.ended &&
        this.state.loop.currentRegionId === travelDestination
      ) {
        this.addPractice(travelPracticeRepId(travelOrigin), 1);
      }

      if (this.state.loop.ended) return;
    }
  }

  /** Offline time only counts if the player deliberately left an activity in
   * progress. Simply closing the app while idle cannot burn the doom clock or,
   * later, food/water. Dangerous committed combat still waits for live play. */
  override applyOfflineProgress(): void {
    const task = this.state.loop.activeTask;
    if (!task) {
      this.state.meta.lastSeenAt = Date.now();
      return;
    }

    if (task.kind === "action") {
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

  override canBuyGenerator(genId: string): boolean {
    return generatorLearned(this.state, this.content, genId) && super.canBuyGenerator(genId);
  }

  override buyGenerator(genId: string): boolean {
    if (!generatorLearned(this.state, this.content, genId)) return false;
    return super.buyGenerator(genId);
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

  /** Wearing the amulet binds persistence; it does not itself finish Loop 1.
   * The first bound loop must end in a real death before Loop 2 can exist. */
  override voluntaryReset(): void {
    if (
      this.state.loop.loopNumber === 1 &&
      this.state.flags["wore_amulet_once"] === true &&
      !this.state.loop.ended
    ) {
      this.toast("The first loop is bound. You do not yet know how to let go voluntarily.");
      return;
    }
    super.voluntaryReset();
  }

  private addPractice(repId: string, amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.state.loop.repsThisLoop[repId] =
      (this.state.loop.repsThisLoop[repId] ?? 0) + amount;
  }
}
