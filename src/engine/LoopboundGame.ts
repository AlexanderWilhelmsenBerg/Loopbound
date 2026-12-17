import { applyEffects } from "./EventEngine";
import { magicInstabilityDelta } from "./magicInstability";
import { Game } from "./Game";
import { D } from "./num";
import {
  resolveActionSemantics,
  type ActionExertion,
  type ContentIndex,
  type MethodDangerDef,
} from "../model/content";
import type { ActiveTask, SchoolId } from "../model/types";
import {
  actionMasteryBreakdown,
  clampExactPracticeGain,
  creditFieldFamiliarity,
  generatorLearned,
  travelPracticeRepId,
  TRAVEL_GROUP_REP,
} from "./modifiers";
import { appendActivityLog } from "./activityLog";
import { formatPositiveSkillGain, getSkillLearningSnapshot } from "./skills";
import {
  healthDamageForSeconds,
  resolvedMethodDanger,
  secondsUntilHealthZero,
} from "./health";
import {
  applySurvivalDrain,
  secondsUntilSurvivalBoundary,
  zeroNeedHealthDamageRate,
} from "./survival";
import {
  abandonSkillPracticeEpisode,
  beginSkillPracticeEpisode,
  creditDangerousSkillPractice,
  creditSkillPractice,
  dangerousSkillPracticeStepLimit,
  resolveSkillPracticeEpisode,
  type ResolvedSkillPracticeEpisode,
} from "./skillPractice";

const PASSIVE_MANA_PER_MINUTE = 0.15;
const PASSIVE_MANA_RESERVE = 12;

function renewedLearningAcknowledgementKey(skillId: string): string {
  return `presentation:skill:${skillId}:renewed-learning-acknowledged`;
}

/** Game-specific progression rules layered over the generic engine.
 *
 * Loopbound advances lived time, not wall-clock waiting time. Mastery is also
 * lived: time spent performing an action teaches that exact task strongly and
 * its broad family slowly, even when the attempt ends in failure.
 */
export class LoopboundGame extends Game {
  constructor(content: ContentIndex) {
    super(content);
  }

  /** A mastered Breath form builds a small reserve during lived time.
   * Overchanneling and wells can still fill beyond the passive ceiling. */
  protected override tickGenerators(loopDt: number): void {
    const { loop, persistent } = this.state;
    if ((persistent.aptitude.manaControl?.level ?? 0) >= 1 && this.content.resources.mana) {
      const mana = loop.resources.mana ?? D(0);
      if (mana.lt(PASSIVE_MANA_RESERVE)) {
        loop.resources.mana = mana.add(Math.min(
          PASSIVE_MANA_RESERVE - mana.toNumber(),
          (loopDt / 60) * PASSIVE_MANA_PER_MINUTE,
        ));
      }
    }
    super.tickGenerators(loopDt);
  }

  /** Base-engine breadcrumbs also belong in the rich transcript. */
  override log(text: string): void {
    appendActivityLog(this.state, { kind: "system", text });
  }

  override performAction(actionId: string, methodId?: string): boolean {
    const action = this.content.actions[actionId];
    const ok = super.performAction(actionId, methodId);
    if (ok && action) {
      const method = action.methods.find((candidate) => candidate.id === this.state.loop.activeTask?.methodId) ?? action.methods[0];
      if (method) beginSkillPracticeEpisode(this.state, this.content, action, method);
      appendActivityLog(this.state, {
        kind: "action",
        title: action.displayName,
        text: action.description
          ? `Started: ${this.template(action.description)}`
          : `Started ${this.template(action.displayName)}${method ? ` — ${method.label}` : ""}.`,
      });
    }
    return ok;
  }

  override travelTo(regionId: string): boolean {
    const from = this.content.regions[this.state.loop.currentRegionId];
    const to = this.content.regions[regionId];
    const ok = super.travelTo(regionId);
    if (ok) {
      appendActivityLog(this.state, {
        kind: "travel",
        title: "Travel",
        text: `${from?.displayName ?? "Here"} → ${to?.displayName ?? regionId}`,
      });
    }
    return ok;
  }

  override startStudy(school: SchoolId): boolean {
    const ok = super.startStudy(school);
    if (ok) {
      const def = this.content.schools[school];
      appendActivityLog(this.state, {
        kind: "action",
        title: def?.displayName ?? school,
        text: `Started studying: ${def?.studyActionLabel ?? school}`,
      });
    }
    return ok;
  }

  private consumeBoundaryInterruption(actionId: string, methodId?: string): boolean {
    const marker = this.state.loop.worldState["engine:lastInterruptedTask"];
    if (typeof marker !== "string") return false;
    const [markedAction, markedMethod, markedAt] = marker.split("|");
    const matches =
      markedAction === actionId &&
      markedMethod === (methodId ?? "") &&
      Math.abs(Number(markedAt) - this.state.loop.inLoopClockSec) <= 1e-6;
    if (matches) delete this.state.loop.worldState["engine:lastInterruptedTask"];
    return matches;
  }

  private taskExertion(task: NonNullable<typeof this.state.loop.activeTask>): ActionExertion {
    if (task.kind === "action") {
      const action = this.content.actions[task.id];
      const method =
        action?.methods.find((candidate) => candidate.id === task.methodId) ?? action?.methods[0];
      return action ? resolveActionSemantics(action, method).exertion : "None";
    }
    if (task.kind === "travel") {
      const edge = this.content.regions[this.state.loop.currentRegionId]?.travelEdges.find(
        (candidate) => candidate.toRegionId === task.id
      );
      return edge ? resolveActionSemantics(edge).exertion : "None";
    }
    const school = this.content.schools[task.id as SchoolId];
    return resolveActionSemantics(school?.studySemantics ?? {}).exertion;
  }

  private survivalDeathHeadline(): string {
    const { hydration, satiety } = this.state.loop;
    if (hydration <= 0 && satiety <= 0) return "Thirst and hunger overwhelm your body.";
    if (hydration <= 0) return "Dehydration overwhelms your body.";
    if (satiety <= 0) return "Starvation overwhelms your body.";
    return "Your body gives out.";
  }

  private logSurvivalBoundary(
    need: "hydration" | "satiety",
    before: number,
    afterDrain: number,
    afterReconcile: number
  ): void {
    const loop = this.state.loop;
    const disclosed = need === "hydration" ? loop.hydrationDisclosed : loop.satietyDisclosed;
    if (!disclosed) return;

    const keyPrefix = `survival:${need}:`;
    if (before >= 70 && afterDrain < 70 && loop.worldState[`${keyPrefix}below70`] !== true) {
      loop.worldState[`${keyPrefix}below70`] = true;
      appendActivityLog(loop === this.state.loop ? this.state : this.state, {
        kind: "system",
        title: need === "hydration" ? "Thirst" : "Hunger",
        text:
          need === "hydration"
            ? "Thirst is starting to matter. A longer route will need water."
            : "Hunger is starting to matter. Longer expeditions need provisions.",
      });
    }
    const threshold = this.content.balance.survival[need].autoUseThreshold;
    if (
      before > threshold &&
      afterDrain <= threshold &&
      afterReconcile <= threshold &&
      loop.worldState[`${keyPrefix}low`] !== true
    ) {
      loop.worldState[`${keyPrefix}low`] = true;
      appendActivityLog(this.state, {
        kind: "system",
        title: need === "hydration" ? "Dehydrated" : "Starving",
        text:
          need === "hydration"
            ? "Hydration is low enough that routine water will be used automatically."
            : "Satiety is low enough that routine provisions will be used automatically.",
      });
    }
    if (before > 0 && afterDrain <= 0 && loop.worldState[`${keyPrefix}zero`] !== true) {
      loop.worldState[`${keyPrefix}zero`] = true;
      appendActivityLog(this.state, {
        kind: "system",
        title: need === "hydration" ? "Dehydration" : "Starvation",
        text:
          need === "hydration"
            ? "Hydration is depleted. Further lived time will reduce Health."
            : "Satiety is depleted. Further lived time will reduce Health.",
      });
    }
  }

  /** Apply needs and all continuous Health pressure for exactly one lived
   * segment. The caller chose the segment so no policy-changing boundary lies
   * inside it. */
  private applyLivedSurvival(
    exertion: ActionExertion,
    livedSec: number,
    danger: MethodDangerDef | null,
    task: NonNullable<typeof this.state.loop.activeTask>
  ): number {
    const loop = this.state.loop;
    const hydrationBefore = loop.hydration;
    const satietyBefore = loop.satiety;
    const deprivationRate = zeroNeedHealthDamageRate(this.state, this.content);
    const dangerRate = danger?.healthDamagePerHour ?? 0;

    applySurvivalDrain(this.state, this.content, exertion, livedSec);
    const hydrationAfterDrain = loop.hydration;
    const satietyAfterDrain = loop.satiety;

    const damage = healthDamageForSeconds(deprivationRate + dangerRate, livedSec);
    const beforeHealth = loop.health;
    const healthBoundary = secondsUntilHealthZero(beforeHealth, deprivationRate + dangerRate);
    // Completion and physical boundaries use the same microsecond tolerance.
    // Clamp an exact fatal tie instead of leaving floating-point positive dust.
    loop.health = livedSec >= healthBoundary - 1e-6 ? 0 : Math.max(0, beforeHealth - damage);
    const lost = beforeHealth - loop.health;

    if (lost > 0) {
      task.healthLostThisAttempt = (task.healthLostThisAttempt ?? 0) + lost;
      if (deprivationRate > 0 || danger?.disclosure === "onFirstLoss") {
        loop.healthDisclosed = true;
      }
    }

    // Health disclosure can make the needs legitimately visible at this exact
    // state transition.
    this.discloseSurvivalFromCurrentState();

    // Threshold crossing reconciliation is synchronous with the drain boundary.
    // Log the low-threshold state only if it still exists after routine stock is
    // applied; otherwise the single supply-use event is the truthful transition.
    this.reconcileRoutineSurvivalSupplies();
    const hydrationAfterReconcile = loop.hydration;
    const satietyAfterReconcile = loop.satiety;
    this.discloseSurvivalFromCurrentState();
    this.logSurvivalBoundary(
      "hydration",
      hydrationBefore,
      hydrationAfterDrain,
      hydrationAfterReconcile
    );
    this.logSurvivalBoundary(
      "satiety",
      satietyBefore,
      satietyAfterDrain,
      satietyAfterReconcile
    );

    if (deprivationRate > 0 && lost > 0) {
      const pressureKey = `survival:health-pressure:${loop.hydration <= 0 ? "h" : ""}${loop.satiety <= 0 ? "s" : ""}`;
      if (loop.worldState[pressureKey] !== true) {
        loop.worldState[pressureKey] = true;
        appendActivityLog(this.state, {
          kind: "system",
          title: "Health pressure",
          text:
            loop.hydration <= 0 && loop.satiety <= 0
              ? "Dehydration and starvation are reducing Health."
              : loop.hydration <= 0
                ? "Dehydration is reducing Health."
                : "Starvation is reducing Health.",
        });
      }
    }
    return lost;
  }

  private advanceFatalInterval(
    task: NonNullable<typeof this.state.loop.activeTask>,
    step: number
  ): void {
    const loop = this.state.loop;
    loop.doomClock.elapsedSec = Math.min(
      loop.doomClock.totalDurationSec,
      loop.doomClock.elapsedSec + step
    );
    loop.inLoopClockSec = Math.min(
      loop.doomClock.totalDurationSec,
      loop.inLoopClockSec + step
    );
    if (task.kind !== "study") {
      task.remainingLoopSec = Math.max(0, task.remainingLoopSec - step);
      if (task.kind === "action") this.accruePersistentWork(task, step);
    }
  }

  override advanceLoop(loopDt: number, onlyTask?: ActiveTask): void {
    if (!Number.isFinite(loopDt) || loopDt <= 0) return;

    let remaining = loopDt;

    while (remaining > 0) {
      this.settleDuePhysicalBoundaries();
      if (this.state.loop.ended) return;
      const task = this.state.loop.activeTask;
      if (onlyTask && task !== onlyTask) return;

      // No chosen activity = no in-world time. Survival is lived-time pressure,
      // never a wall-clock timer.
      if (!task) return;

      // Safe offline simulation deliberately leaves a completed task at zero
      // remaining so its completion-only grants resolve on the next live tick.
      // Resolve that pending completion without charging another lived instant.
      if (task.kind !== "study" && task.remainingLoopSec <= 0) {
        const action = task.kind === "action" ? this.content.actions[task.id] : undefined;
        const method = action
          ? action.methods.find((candidate) => candidate.id === task.methodId) ?? action.methods[0]
          : undefined;
        const travelOrigin = task.kind === "travel" ? this.state.loop.currentRegionId : null;
        const travelDestination = task.kind === "travel" ? task.id : null;

        super.advanceLoop(0);

        if (action && method && !this.state.loop.ended) {
          const interrupted = this.consumeBoundaryInterruption(action.id, method.id);
          this.recordSkillEpisode(
            resolveSkillPracticeEpisode(this.state, this.content, action, method)
          );
          if (!interrupted) {
            const now = actionMasteryBreakdown(this.state, this.content, action, method);
            appendActivityLog(this.state, {
              kind: "action",
              title: action.displayName,
              text: `Completed. ${now.taskSpeed.toFixed(2)}× task familiarity${now.groupId ? ` · ${now.groupSpeed.toFixed(2)}× ${this.content.balance.mastery.groups[now.groupId]?.displayName ?? now.groupId}` : ""}.`,
            });
            this.continueQueue();
          }
        }
        if (
          travelOrigin &&
          travelDestination &&
          !this.state.loop.ended &&
          this.state.loop.currentRegionId === travelDestination
        ) {
          this.addPractice(travelPracticeRepId(travelOrigin), 1);
          const travelCfg = this.content.balance.mastery.groups.travel;
          this.addPractice(
            TRAVEL_GROUP_REP,
            travelCfg?.repGain ?? this.content.balance.mastery.defaultGroupRepGain
          );
        }
        if (this.state.loop.ended) return;
        continue;
      }

      // This also handles saves/edits that arrive at a threshold with routine
      // stock already carried. It is idempotent when there is nothing to use.
      this.reconcileRoutineSurvivalSupplies();
      this.discloseSurvivalFromCurrentState();

      const exertion = this.taskExertion(task);
      const action = task.kind === "action" ? this.content.actions[task.id] : undefined;
      const method = action
        ? action.methods.find((candidate) => candidate.id === task.methodId) ?? action.methods[0]
        : undefined;

      if (task.kind === "action" && action && method) {
        const danger = resolvedMethodDanger(method);
        if (danger === undefined) {
          // Runtime/editable content is not trusted. A malformed authored danger
          // block cannot silently become a safe action.
          abandonSkillPracticeEpisode(this.state, this.content, action, method);
          this.state.loop.activeTask = null;
          this.state.loop.actionQueue = [];
          appendActivityLog(this.state, {
            kind: "system",
            title: "Action stopped",
            text: "This approach has invalid danger data and cannot execute.",
          });
          return;
        }

        const skillStepLimit =
          danger === null
            ? Number.POSITIVE_INFINITY
            : dangerousSkillPracticeStepLimit(this.state, this.content, action, method);
        const plannedStep = Math.min(
          30,
          remaining,
          Math.max(0.001, task.remainingLoopSec),
          skillStepLimit
        );
        const doomLeft = Math.max(
          0,
          this.state.loop.doomClock.totalDurationSec - this.state.loop.doomClock.elapsedSec
        );
        const healthRate =
          (danger?.healthDamagePerHour ?? 0) +
          zeroNeedHealthDamageRate(this.state, this.content);
        const healthBoundary = secondsUntilHealthZero(this.state.loop.health, healthRate);
        const survivalBoundary = secondsUntilSurvivalBoundary(
          this.state,
          this.content,
          exertion
        );

        if (doomLeft <= 0) {
          super.advanceLoop(0);
          return;
        }

        const step = Math.min(
          plannedStep,
          doomLeft,
          this.physicalBoundaryLeftSec(),
          healthBoundary,
          survivalBoundary
        );

        if (!Number.isFinite(step) || step <= 0) {
          if (this.state.loop.health <= 0) {
            this.state.loop.interruptedAction = {
              actionLabel: action.displayName,
              methodLabel: method.label,
              reason: "health",
            };
            this.state.loop.activeTask = null;
            this.endLoop("death", danger?.deathHeadline ?? this.survivalDeathHeadline());
          }
          return;
        }

        const mastery = actionMasteryBreakdown(this.state, this.content, action, method);

        // Credit only execution genuinely lived before the Health boundary.
        const livedSkillStep = Math.min(step, Math.max(0, task.remainingLoopSec));
        if (livedSkillStep > 0) {
          creditFieldFamiliarity(this.state, this.content, action, method, livedSkillStep / task.totalLoopSec);
          if (danger) {
            // An explicitly authored fatal observation is learned once.
            // Methods without one retain normal lived practice on later attempts.
            if (
              !danger.deathJournalTopicId ||
              !this.state.persistent.journal.topics.includes(danger.deathJournalTopicId)
            ) {
              creditDangerousSkillPractice(this.state, this.content, action, method, livedSkillStep);
            }
          } else {
            creditSkillPractice(this.state, this.content, action, method, livedSkillStep);
          }
        }

        if (method.practice) {
          const taskGain = Math.max(0, method.practice.repsPerLoopSec * step);
          this.addPractice(mastery.taskRepId, taskGain);
          if (mastery.groupRepId) {
            const ratio =
              mastery.taskRepGain > 0
                ? mastery.groupRepGain / mastery.taskRepGain
                : this.content.balance.mastery.defaultGroupRepGain;
            this.addPractice(mastery.groupRepId, taskGain * Math.max(0, ratio));
          }
          if (method.practice.repId !== mastery.taskRepId) {
            this.addPractice(method.practice.repId, taskGain);
          }
        } else if (task.totalLoopSec > 0) {
          const fraction = Math.min(1, step / task.totalLoopSec);
          this.addPractice(mastery.taskRepId, mastery.taskRepGain * fraction);
          if (mastery.groupRepId) {
            this.addPractice(mastery.groupRepId, mastery.groupRepGain * fraction);
          }
        }

        this.applyLivedSurvival(exertion, step, danger, task);

        if (this.state.loop.health <= 0) {
          // Death wins an exact completion tie. Lived needs/practice still count,
          // but completion grants/events do not.
          this.advanceFatalInterval(task, step);

          const skillEpisode = resolveSkillPracticeEpisode(
            this.state,
            this.content,
            action,
            method
          );
          this.recordSkillEpisode(skillEpisode);
          this.state.loop.interruptedAction = {
            actionLabel: action.displayName,
            methodLabel: method.label,
            reason: "health",
          };
          appendActivityLog(this.state, {
            kind: "action",
            title: action.displayName,
            text: `${method.label} ended before completion when your Health reached zero. You remember the execution you lived.`,
          });
          if (danger?.deathJournalTopicId) {
            applyEffects(this.ctx(), [{ type: "grantJournal", topicId: danger.deathJournalTopicId }], method.id);
          }
          this.state.loop.activeTask = null;
          this.endLoop(
            "death",
            danger?.deathHeadline ??
              this.survivalDeathHeadline()
          );
          return;
        }

        super.advanceLoop(step);
        remaining -= step;

        if (!this.state.loop.ended && this.state.loop.activeTask !== task) {
          const interrupted = this.consumeBoundaryInterruption(action.id, method.id);
          const skillEpisode = resolveSkillPracticeEpisode(
            this.state,
            this.content,
            action,
            method
          );
          this.recordSkillEpisode(skillEpisode);
          if (!interrupted) {
            const now = actionMasteryBreakdown(this.state, this.content, action, method);
            appendActivityLog(this.state, {
              kind: "action",
              title: action.displayName,
              text: `Completed. ${now.taskSpeed.toFixed(2)}× task familiarity${now.groupId ? ` · ${now.groupSpeed.toFixed(2)}× ${this.content.balance.mastery.groups[now.groupId]?.displayName ?? now.groupId}` : ""}.`,
            });
            this.continueQueue();
          }
        }
        if (this.state.loop.ended) return;
        continue;
      }

      const plannedStep =
        task.kind === "study"
          ? remaining
          : Math.min(remaining, Math.max(0.001, task.remainingLoopSec));
      const doomLeft = Math.max(
        0,
        this.state.loop.doomClock.totalDurationSec - this.state.loop.doomClock.elapsedSec
      );
      const healthRate = zeroNeedHealthDamageRate(this.state, this.content);
      const healthBoundary = secondsUntilHealthZero(this.state.loop.health, healthRate);
      const survivalBoundary = secondsUntilSurvivalBoundary(
        this.state,
        this.content,
        exertion
      );
      if (doomLeft <= 0) {
        super.advanceLoop(0);
        return;
      }
      const step = Math.min(
        plannedStep,
        doomLeft,
        this.physicalBoundaryLeftSec(),
        this.magicPracticeBoundaryLeftSec(task),
        healthBoundary,
        survivalBoundary
      );
      if (!Number.isFinite(step) || step <= 0) return;

      const travelOrigin = task.kind === "travel" ? this.state.loop.currentRegionId : null;
      const travelDestination = task.kind === "travel" ? task.id : null;

      this.applyLivedSurvival(exertion, step, null, task);

      if (this.state.loop.health <= 0) {
        this.advanceFatalInterval(task, step);
        this.state.loop.activeTask = null;
        this.endLoop("death", this.survivalDeathHeadline());
        return;
      }

      super.advanceLoop(step);
      remaining -= step;

      if (
        travelOrigin &&
        travelDestination &&
        !this.state.loop.ended &&
        this.state.loop.currentRegionId === travelDestination
      ) {
        this.addPractice(travelPracticeRepId(travelOrigin), 1);
        const travelCfg = this.content.balance.mastery.groups.travel;
        this.addPractice(
          TRAVEL_GROUP_REP,
          travelCfg?.repGain ?? this.content.balance.mastery.defaultGroupRepGain
        );
      }

      if (this.state.loop.ended) return;
    }
  }

  /** Offline time only counts while a deliberately selected safe activity can
   *  actually advance. Completion-only rewards remain deferred until the next
   *  live tick, preserving the Slice-8 recovery contract while needs still use
   *  the exact same lived-time boundaries as live play. */
  override applyOfflineProgress(): void {
    const now = Date.now();
    const initialTask = this.state.loop.activeTask;
    if (!initialTask) {
      this.state.meta.lastSeenAt = now;
      return;
    }
    if (!this.state.meta.protagonistGender || this.state.loop.ended || this.summary) return;

    const pending = this.state.loop.pendingDialogue;
    if (this.confirmationPending || (pending && this.content.dialogues[pending.id]?.pausesSim) ||
      Number.isFinite(this.magicPracticeBoundaryLeftSec(initialTask))) {
      this.state.meta.lastSeenAt = now;
      return;
    }

    if (initialTask.kind === "action") {
      const action = this.content.actions[initialTask.id];
      const method =
        action?.methods.find((candidate) => candidate.id === initialTask.methodId) ??
        action?.methods[0];
      const danger = method ? resolvedMethodDanger(method) : undefined;
      // Dangerous work and malformed danger data remain live-only.
      if (!method || danger !== null || (magicInstabilityDelta(method) ?? 0) > 0) {
        this.state.meta.lastSeenAt = now;
        return;
      }
    }

    const awayRealSec = Math.max(0, (now - this.state.meta.lastSeenAt) / 1000);
    if (!Number.isFinite(awayRealSec)) {
      this.state.meta.lastSeenAt = now;
      return;
    }
    if (awayRealSec < 10) return;

    const capped = Math.min(awayRealSec, this.content.balance.offlineCapRealSec);
    const doomLeft = Math.max(
      0,
      this.state.loop.doomClock.totalDurationSec - this.state.loop.doomClock.elapsedSec
    );
    let remaining = Math.min(capped * this.content.balance.timeScale, doomLeft);
    if (initialTask.kind !== "study") {
      remaining = Math.min(remaining, Math.max(0, initialTask.remainingLoopSec));
    }
    if (remaining <= 0) {
      this.state.meta.lastSeenAt = now;
      return;
    }

    const beforeClock = this.state.loop.inLoopClockSec;

    while (remaining > 0 && !this.state.loop.ended) {
      this.settleDuePhysicalBoundaries();
      if (this.state.loop.ended) break;
      const task = this.state.loop.activeTask;
      if (!task || task !== initialTask) break;
      if (task.kind !== "study" && task.remainingLoopSec <= 0) break;

      this.reconcileRoutineSurvivalSupplies();
      this.discloseSurvivalFromCurrentState();

      const exertion = this.taskExertion(task);
      const action = task.kind === "action" ? this.content.actions[task.id] : undefined;
      const method = action
        ? action.methods.find((candidate) => candidate.id === task.methodId) ?? action.methods[0]
        : undefined;

      const taskLeft =
        task.kind === "study" ? Number.POSITIVE_INFINITY : Math.max(0, task.remainingLoopSec);
      const currentDoomLeft = Math.max(
        0,
        this.state.loop.doomClock.totalDurationSec - this.state.loop.doomClock.elapsedSec
      );
      const healthRate = zeroNeedHealthDamageRate(this.state, this.content);
      const step = Math.min(
        30,
        remaining,
        taskLeft,
        currentDoomLeft,
        this.physicalBoundaryLeftSec(),
        secondsUntilHealthZero(this.state.loop.health, healthRate),
        secondsUntilSurvivalBoundary(this.state, this.content, exertion)
      );
      if (!Number.isFinite(step) || step <= 0) break;

      if (action && method) {
        creditFieldFamiliarity(this.state, this.content, action, method, step / task.totalLoopSec);
        creditSkillPractice(this.state, this.content, action, method, step);
        const mastery = actionMasteryBreakdown(this.state, this.content, action, method);
        if (method.practice) {
          const taskGain = Math.max(0, method.practice.repsPerLoopSec * step);
          this.addPractice(mastery.taskRepId, taskGain);
          if (mastery.groupRepId) {
            const ratio =
              mastery.taskRepGain > 0
                ? mastery.groupRepGain / mastery.taskRepGain
                : this.content.balance.mastery.defaultGroupRepGain;
            this.addPractice(mastery.groupRepId, taskGain * Math.max(0, ratio));
          }
          if (method.practice.repId !== mastery.taskRepId) {
            this.addPractice(method.practice.repId, taskGain);
          }
        } else if (task.totalLoopSec > 0) {
          const fraction = Math.min(1, step / task.totalLoopSec);
          this.addPractice(mastery.taskRepId, mastery.taskRepGain * fraction);
          if (mastery.groupRepId) {
            this.addPractice(mastery.groupRepId, mastery.groupRepGain * fraction);
          }
        }
      }

      this.applyLivedSurvival(exertion, step, null, task);

      this.state.loop.doomClock.elapsedSec = Math.min(
        this.state.loop.doomClock.totalDurationSec,
        this.state.loop.doomClock.elapsedSec + step
      );
      this.state.loop.inLoopClockSec = Math.min(
        this.state.loop.doomClock.totalDurationSec,
        this.state.loop.inLoopClockSec + step
      );

      if (task.kind !== "study") {
        task.remainingLoopSec = Math.max(0, task.remainingLoopSec - step);
        if (task.kind === "action") this.accruePersistentWork(task, step);
      }
      remaining -= step;

      if (this.state.loop.health <= 0) {
        if (action && method) {
          this.recordSkillEpisode(
            resolveSkillPracticeEpisode(this.state, this.content, action, method)
          );
          this.state.loop.interruptedAction = {
            actionLabel: action.displayName,
            methodLabel: method.label,
            reason: "health",
          };
        }
        this.state.loop.activeTask = null;
        this.endLoop("death", this.survivalDeathHeadline());
        break;
      }

      this.settleDuePhysicalBoundaries();
      if (this.state.loop.ended || this.state.loop.activeTask !== task) break;

      this.tickGenerators(step);

      // A finite action/travel may reach zero remaining offline, but its
      // completion grant/event is intentionally left pending for live play.
      if (task.kind !== "study" && task.remainingLoopSec <= 0) break;
    }

    const advanced = Math.max(0, this.state.loop.inLoopClockSec - beforeClock);
    this.state.meta.lastSeenAt = now;
    if (advanced > 0) {
      this.offlineReport = { awayRealSec: capped, loopSecAdvanced: advanced };
    }
  }

  override canBuyGenerator(genId: string): boolean {
    return generatorLearned(this.state, this.content, genId) && super.canBuyGenerator(genId);
  }

  override buyGenerator(genId: string): boolean {
    if (!generatorLearned(this.state, this.content, genId)) return false;
    return super.buyGenerator(genId);
  }

  override cancelTask(): void {
    // Forced encounter tasks cannot be cancelled. Check before touching the
    // Skill episode so a rejected cancel attempt does not abandon lived practice.
    if (this.forcedActionId()) return;
    const task = this.state.loop.activeTask;
    if (task?.kind === "action") {
      const action = this.content.actions[task.id];
      const method = action?.methods.find((candidate) => candidate.id === task.methodId) ?? action?.methods[0];
      if (method?.committed) {
        this.toast("Too late to back out now.");
        return;
      }
      if (action && method) {
        abandonSkillPracticeEpisode(this.state, this.content, action, method);
      }
    }
    super.cancelTask();
  }

  private recordSkillEpisode(result: ResolvedSkillPracticeEpisode | null): void {
    if (!result) return;
    const name = this.content.skills[result.skillId]?.name ?? result.skillId;
    if (result.recognizedNow) {
      appendActivityLog(this.state, {
        kind: "skill",
        title: "New learning",
        text: `${name} recognized — repeated practice is becoming broader transferable technique. It is separate from familiarity with one exact task.`,
      });
    } else if (result.gain > 0) {
      appendActivityLog(this.state, {
        kind: "skill",
        title: `${name} improved`,
        text: `Meaningful practice added ${formatPositiveSkillGain(result.gain)} broader competence.`,
      });
      const baseline = this.content.balance.skillLearning.skills[result.skillId]?.selfTaughtCeiling;
      const acknowledgementKey = renewedLearningAcknowledgementKey(result.skillId);
      if (
        typeof baseline === "number" &&
        Number.isFinite(baseline) &&
        result.ceiling > baseline &&
        this.state.persistent.progress[acknowledgementKey] !== 1
      ) {
        appendActivityLog(this.state, {
          kind: "skill",
          title: "Learning renewed",
          text: "Practice is teaching you again.",
        });
        // Presentation-only memory: never consulted by Skill, ceiling, relevance,
        // Serah/content gates or lesson completion.
        this.state.persistent.progress[acknowledgementKey] = 1;
      }
    }
    if (result.reason === "selfTaughtLimit") {
      const lesson = getSkillLearningSnapshot(this.state, this.content, result.skillId);
      const rank = lesson?.rank;
      const completedRank = rank && rank !== "Beginner";
      const coached = !completedRank && lesson && lesson.ceiling > result.ceiling;
      const nextTeacher = lesson?.progress.awaitingTeacher ? " Advancing calls for a teacher of the next rank." : "";
      appendActivityLog(this.state, {
        kind: "skill",
        title: completedRank ? (result.gain > 0 ? `${name} · ${rank} reached` : "Training limit reached")
          : coached ? "Coached practice needed" : "Self-taught limit reached",
        text: completedRank
          ? `You have completed your current ${name} training.${nextTeacher}`
          : coached ? "Continue the coached practice to progress beyond the self-taught limit."
            : `Self-practice cannot currently improve broader ${name} further. New instruction or insight is required.`,
      });
    } else if (result.reason === "challengeIrrelevant") {
      appendActivityLog(this.state, {
        kind: "skill",
        title: `No new ${name} insight`,
        text: `This opponent is no longer challenging enough to improve your broader technique.`,
      });
    }
  }

  /** Wearing the amulet binds persistence; it does not itself finish Loop 1. */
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
    const granted = clampExactPracticeGain(
      this.state,
      repId,
      amount,
      this.content.balance.mastery.task
    );
    if (granted <= 0) return;
    this.state.loop.repsThisLoop[repId] =
      (this.state.loop.repsThisLoop[repId] ?? 0) + granted;
  }
}
