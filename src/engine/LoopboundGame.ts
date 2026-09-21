import { Game } from "./Game";
import type { ContentIndex } from "../model/content";
import type { SchoolId } from "../model/types";
import {
  actionMasteryBreakdown,
  clampExactPracticeGain,
  generatorLearned,
  travelPracticeRepId,
  TRAVEL_GROUP_REP,
} from "./modifiers";
import { appendActivityLog } from "./activityLog";
import { formatPositiveSkillGain } from "./skills";
import {
  applyHealthDamage,
  resolvedMethodDanger,
  secondsUntilHealthZero,
} from "./health";
import {
  abandonSkillPracticeEpisode,
  beginSkillPracticeEpisode,
  creditDangerousSkillPractice,
  creditSkillPractice,
  dangerousSkillPracticeStepLimit,
  resolveSkillPracticeEpisode,
  type ResolvedSkillPracticeEpisode,
} from "./skillPractice";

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

  override advanceLoop(loopDt: number): void {
    if (!Number.isFinite(loopDt) || loopDt <= 0) return;

    let remaining = loopDt;

    while (remaining > 0) {
      const task = this.state.loop.activeTask;

      // No chosen activity = no in-world time. Future hunger/thirst uses this
      // same lived-time path, so menu indecision never starves the character.
      if (!task) return;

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
          appendActivityLog(this.state, {
            kind: "system",
            title: "Action stopped",
            text: "This approach has invalid danger data and cannot execute.",
          });
          return;
        }

        const skillStepLimit = danger === null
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
        const healthBoundary =
          danger === null
            ? Number.POSITIVE_INFINITY
            : secondsUntilHealthZero(this.state.loop.health, danger.healthDamagePerHour);
        if (doomLeft <= 0) {
          // Let the canonical Game deadline path settle the loop without
          // crediting another instant of practice or Health damage.
          super.advanceLoop(0);
          return;
        }
        const step = Math.min(plannedStep, doomLeft, healthBoundary);

        if (!Number.isFinite(step) || step <= 0) {
          if (this.state.loop.health <= 0) {
            this.state.loop.interruptedAction = {
              actionLabel: action.displayName,
              methodLabel: method.label,
              reason: "health",
            };
            this.state.loop.activeTask = null;
            this.endLoop("death", danger?.deathHeadline ?? "Your body gives out.");
          }
          return;
        }

        const mastery = actionMasteryBreakdown(this.state, this.content, action, method);

        // Credit only the execution that was actually lived. This ordering is
        // intentional: lived practice teaches; zero Health only ends the attempt.
        const livedSkillStep = Math.min(step, Math.max(0, task.remainingLoopSec));
        if (livedSkillStep > 0) {
          if (danger) {
            creditDangerousSkillPractice(
              this.state,
              this.content,
              action,
              method,
              livedSkillStep
            );
          } else {
            creditSkillPractice(this.state, this.content, action, method, livedSkillStep);
          }
        }

        if (method.practice) {
          const taskGain = Math.max(0, method.practice.repsPerLoopSec * step);
          this.addPractice(mastery.taskRepId, taskGain);
          if (mastery.groupRepId) {
            const ratio = mastery.taskRepGain > 0
              ? mastery.groupRepGain / mastery.taskRepGain
              : this.content.balance.mastery.defaultGroupRepGain;
            this.addPractice(mastery.groupRepId, taskGain * Math.max(0, ratio));
          }
          // Keep the legacy broad ledger populated for save/export compatibility.
          if (method.practice.repId !== mastery.taskRepId) {
            this.addPractice(method.practice.repId, taskGain);
          }
        } else if (task.totalLoopSec > 0) {
          // Ordinary work — including dangerous non-practice Methods such as
          // Evocation — earns only the fraction genuinely lived.
          const fraction = Math.min(1, step / task.totalLoopSec);
          this.addPractice(mastery.taskRepId, mastery.taskRepGain * fraction);
          if (mastery.groupRepId) {
            this.addPractice(mastery.groupRepId, mastery.groupRepGain * fraction);
          }
        }

        if (danger) {
          const firstLossThisAttempt = (task.healthLostThisAttempt ?? 0) <= 0;
          const damage = applyHealthDamage(this.state, danger, step);
          if (damage.lost > 0) {
            task.healthLostThisAttempt = (task.healthLostThisAttempt ?? 0) + damage.lost;
            if (firstLossThisAttempt && danger.disclosure === "onFirstLoss") {
              this.state.loop.healthDisclosed = true;
            }
          }

          if (this.state.loop.health <= 0) {
            // Death wins even when zero Health and nominal completion occur at
            // the same instant. Advance only this lived interval; do not invoke
            // completion grants/events or simulate generators/tick events after it.
            this.state.loop.doomClock.elapsedSec = Math.min(
              this.state.loop.doomClock.totalDurationSec,
              this.state.loop.doomClock.elapsedSec + step
            );
            this.state.loop.inLoopClockSec = Math.min(
              this.state.loop.doomClock.totalDurationSec,
              this.state.loop.inLoopClockSec + step
            );
            task.remainingLoopSec = Math.max(0, task.remainingLoopSec - step);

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
            this.state.loop.activeTask = null;
            this.endLoop(
              "death",
              danger.deathHeadline ??
                "Your body fails before the attempt is complete. You remember what you lived."
            );
            return;
          }
        }

        const actionId = task.id;
        super.advanceLoop(step);
        remaining -= step;

        // Completion is detected by the task leaving the active slot. This also
        // catches repeatable harvesting/search actions, not only one-off actions
        // that write done_<id>.
        if (!this.state.loop.ended && this.state.loop.activeTask?.id !== actionId) {
          const skillEpisode = resolveSkillPracticeEpisode(
            this.state,
            this.content,
            action,
            method
          );
          this.recordSkillEpisode(skillEpisode);
          const now = actionMasteryBreakdown(this.state, this.content, action, method);
          appendActivityLog(this.state, {
            kind: "action",
            title: action.displayName,
            text: `Completed. ${now.taskSpeed.toFixed(2)}× task familiarity${now.groupId ? ` · ${now.groupSpeed.toFixed(2)}× ${this.content.balance.mastery.groups[now.groupId]?.displayName ?? now.groupId}` : ""}.`,
          });
        }
        if (this.state.loop.ended) return;
        continue;
      }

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
        const travelCfg = this.content.balance.mastery.groups.travel;
        this.addPractice(
          TRAVEL_GROUP_REP,
          travelCfg?.repGain ?? this.content.balance.mastery.defaultGroupRepGain
        );
      }

      if (this.state.loop.ended) return;
    }
  }

  /** Offline time only counts if the player deliberately left an activity in progress. */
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
      // Positive danger is deliberately live-only in Slice 8. A malformed
      // present danger block also fails closed instead of gaining offline time.
      if (method?.danger !== undefined) {
        this.state.meta.lastSeenAt = Date.now();
        return;
      }

      // Generic offline progression advances the task analytically. Mirror that
      // elapsed fraction into task/group familiarity so deliberate offline work
      // follows the same progression rules as live work.
      if (action && method && task.totalLoopSec > 0) {
        const before = task.remainingLoopSec;
        super.applyOfflineProgress();
        const after = this.state.loop.activeTask?.id === task.id
          ? this.state.loop.activeTask.remainingLoopSec
          : 0;
        const elapsed = Math.max(0, Math.min(before, before - after));
        const mastery = actionMasteryBreakdown(this.state, this.content, action, method);
        const fraction = Math.min(1, elapsed / task.totalLoopSec);
        creditSkillPractice(this.state, this.content, action, method, elapsed);
        this.addPractice(mastery.taskRepId, mastery.taskRepGain * fraction);
        if (mastery.groupRepId) this.addPractice(mastery.groupRepId, mastery.groupRepGain * fraction);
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
      appendActivityLog(this.state, {
        kind: "skill",
        title: "Self-taught limit reached",
        text: `Self-practice cannot currently improve broader ${name} further. New instruction or insight is required.`,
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
