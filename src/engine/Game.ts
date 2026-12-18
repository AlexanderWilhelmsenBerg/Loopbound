import { BANDIT_RAID_ACTION, BANDIT_WATCH_TOPIC, campWatchWindow, fitsCampWatchWindow } from "./campWatch";
import { compoundActions, type CompoundActionDef } from "../content/compoundActions";
import { D, Decimal } from "./num";
import type {
  ActionDef,
  ActionMethod,
  ContentIndex,
  Dialogue,
  ExplorationMilestone,
  Grant,
  ActionExertion,
  SurvivalNeedId,
  XpSourceType,
} from "../model/content";
import { resolveActionSemantics } from "../model/content";
import { taskRemembered } from "./taskMemory";
import { recordCompletedAction } from "../content/rememberedTasks";
import type {
  ActiveTask,
  GameState,
  LoopEndCause,
  LoopSummary,
  SchoolId,
} from "../model/types";
import { emptyPersistent, MAX_QUEUED_ACTIONS } from "../model/types";
import { allConditionsMet, conditionMet } from "./conditions";
import { canSetKnowledgeFlag, meetsStudyPrerequisites, reconcileMagicForms } from "./magicTiers";
import { creditIntermediateCourse, getOrdinarySkillPracticeCeiling, getSkillCompetence, hasSkillTechnique, intermediateCourseSkill, reconcileLearnedSkillRanks } from "./skills";
import {
  applyEffects,
  evaluateEvents,
  resolveVolatileWorking,
  type EffectContext,
  type EffectPolicy,
} from "./EventEngine";
import { createLoopState, regionKnown, regionUnlocked, settleLoop, xpForNextLevel } from "./LoopManager";
import { findKnownRoute } from "./knownRoute";
import {
  canSearchAgain,
  clampExactPracticeGain,
  canSweepAgain,
  depositCap,
  depositDiscoveredBySearch,
  depositRemaining,
  effectiveActionTimeSec,
  focusedTrainingSpeed,
  resolveTravelEdgeTime,
  explorationMilestoneKey,
  explorationProgress,
  persistentWorkProgress,
  persistentWorkRemaining,
  pausedSurveyAttempt,
  validActionPersistentWork,
  isExactPracticeRepId,
  milestoneResolved,
  xpMultiplier,
  yieldMultiplier,
} from "./modifiers";
import { appendActivityLog } from "./activityLog";
import {
  PRACTICE_EXERCISE_SEC,
  advanceMagicPractice,
  clearMagicPractice,
  magicInstabilityDelta,
  magicPracticeStrain,
  magicPracticeTimeLeft,
} from "./magicInstability";
import {
  resolvedMethodDanger,
  restoreHealth as restoreLoopHealth,
} from "./health";
import {
  ensureResourceDefaults,
  formatNeed,
  manualUseSurvivalResource,
  projectSurvival,
  qualitativeSurvivalAdvisory,
  reconcileRoutineSupplies,
  resolvedSurvivalResource,
  type SurvivalProjection,
  type SurvivalUseEvent,
} from "./survival";
import { deserializeGameState, SAVE_VERSION, serializeGameState } from "./serialize";
import {
  activeCatastropheProfile,
  clearScheduledBoundary,
  dueScheduledBoundaryIds,
  dueStrictBoundarySeconds,
  markBoundaryResolvedAt,
  repairPhysicalDeadlineState,
  secondsUntilNextPhysicalBoundary,
  secondsUntilNextScheduledBoundary,
} from "./deadlines";
import type { SaveAdapter } from "../platform/saveAdapter";

const SAVE_KEY = "loopbound-save-v1";
const FAMILIAR_TRAVEL_VISITS = 3;

export interface FamiliarTravelPlan {
  /** Stops between the current area and requested destination. */
  viaRegionIds: string[];
  /** Current route estimate with normal practice applied after each leg. */
  effectiveTimeSec: number;
}
const TICK_MS = 100; // single authoritative game clock (spec §4)

export interface ActiveDialogue {
  def: Dialogue;
  lineIndex: number;
}

export interface Toast {
  id: number;
  text: string;
}

export interface OfflineReport {
  awayRealSec: number;
  loopSecAdvanced: number;
}

/** Throw unless `state` is shaped well enough to run the simulation. Any JSON
 *  parses; only this decides whether we are willing to install it as the live
 *  state. repair() has already had its chance to fill gaps by the time we run. */
function assertUsableState(state: GameState | null | undefined): asserts state is GameState {
  if (!state || typeof state !== "object") throw new Error("save is not an object");
  if (!state.meta || typeof state.meta !== "object") throw new Error("save has no meta");
  if (!Number.isFinite(state.meta.lastSeenAt)) throw new Error("save has no usable meta.lastSeenAt");
  if (!state.loop || typeof state.loop !== "object") throw new Error("save has no loop state");
  if (!state.loop.doomClock || !Number.isFinite(state.loop.doomClock.elapsedSec)) {
    throw new Error("save has no usable doom clock");
  }
  if (!state.persistent || !state.persistent.muscleMemory) throw new Error("save has no persistent progress");
}

/** The single game engine instance. Mutates `state` in place on the game
 *  clock; UI subscribes via `subscribe` + `rev` (useSyncExternalStore). */
export class Game {
  state!: GameState;
  content: ContentIndex;
  summary: LoopSummary | null = null;
  activeDialogue: ActiveDialogue | null = null;
  dialogueQueue: string[] = [];
  toasts: Toast[] = [];
  lastManualFoodUse: { loop: GameState["loop"] } | null = null;
  offlineReport: OfflineReport | null = null;
  currentMusicCue = "";
  rev = 0;

  private adapter: SaveAdapter | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  protected confirmationPending = false;
  private lastTickReal = 0;
  private sinceAutosaveSec = 0;
  private toastSeq = 0;
  private listeners = new Set<() => void>();
  /** Dialogue lines already written to this loop's transcript, keyed
   *  `dialogueId:lineIndex`. enqueueDialogue() queues a conversation that is
   *  already running rather than dropping it, so the same exchange can be
   *  entered twice; without this the log prints a scene the player read once.
   *
   *  The key carries no play counter, which assumes no dialogue is meant to be
   *  *read* twice in one loop. That holds for shipped content: every
   *  non-repeatable event fires at most once per loop, and the one repeatable
   *  event that shows dialogue (evt_backfire) ends the loop on its only choice.
   *  A scene authored to replay within a loop would need a counter here.
   *
   *  Runtime-only: the transcript is saved with the loop, so a restored save
   *  must not replay, and a restored dialogue resumes without re-logging. */
  private loggedDialogueLines = new Set<string>();
  private saveChain: Promise<void> = Promise.resolve();
  private pendingSaveWipe: Promise<boolean> | null = null;

  constructor(content: ContentIndex) {
    this.content = content;
  }

  // ---- boot ----------------------------------------------------------------

  async init(adapter: SaveAdapter): Promise<void> {
    this.adapter = adapter;
    const raw = await adapter.load(SAVE_KEY).catch(() => null);
    if (raw) {
      try {
        if (this.adoptState(deserializeGameState(raw), { offline: true })) await this.save();
      } catch (err) {
        console.error("[save] corrupt save, starting fresh", err);
        this.state = this.freshState();
      }
    } else {
      this.state = this.freshState();
    }
    this.notify();
  }

  /** Install a loaded/imported state, resolving edge states a raw save can be
   *  in. Shared by init() and importSave() so both handle: (a) saved on the
   *  summary screen (loop ended, rewards already banked by settleLoop — start
   *  the next loop, and do NOT charge away-time against a loop the player
   *  never saw), and (b) a dialogue open at save time (restore it, so
   *  choice-gated effects like unlockAction/endLoop are never lost).
   *  Returns whether a task was retired so boot can persist that repair. */
  private adoptState(state: GameState, opts: { offline: boolean }): boolean {
    // Deadline/profile state is content-coupled and intentionally repairable.
    // A missing/malformed doomClock must not cause a long-running save to be
    // discarded before the conservative unresolved/uncorrected repair can run.
    if (!state || typeof state !== "object" || !state.loop || typeof state.loop !== "object") {
      throw new Error("save has no loop state");
    }
    repairPhysicalDeadlineState(state, this.content);

    // Validate BEFORE committing. Assigning first and throwing later left the
    // engine holding an unusable object, and onInterval() touches this.state
    // outside its try/catch — that meant a bad import froze the game until reload.
    assertUsableState(state);
    reconcileLearnedSkillRanks(state, this.content);
    for (const school of Object.values(this.content.schools)) reconcileMagicForms(state, this.content, school.id);
    this.state = state;
    this.summary = null;
    this.activeDialogue = null;
    this.dialogueQueue = [];
    this.loggedDialogueLines.clear();
    ensureResourceDefaults(this.state, this.content);
    const task = state.loop.activeTask;
    const retiredTask = !state.loop.ended && !!task && !this.supportsSavedTask(task, state.loop.currentRegionId);
    if (task?.familiarTravel && !this.validFamiliarTravelRest(task, state.loop.currentRegionId)) {
      delete task.familiarTravel;
    }
    if (!retiredTask && !state.loop.ended && task?.kind === "action") {
      const action = this.content.actions[task.id];
      const method = action.methods.find(m => m.id === task.methodId) ?? action.methods[0];
      if (!meetsStudyPrerequisites(state, this.content, method)) {
        state.loop.activeTask = null;
        this.log("That lesson needs more practice. Master the earlier form in Schools first.");
      }
    }
    if (retiredTask) {
      state.loop.activeTask = null;
      this.log("This build does not have your previous activity. The clock stopped while you were away.");
    }
    this.discloseSurvivalFromCurrentState();

    if (state.loop.ended) {
      // Settlement already banked retained progression. Keep the ended body
      // intact behind the summary; only Begin Next Loop creates a fresh body.
      this.summary = state.pendingSummary ?? null;
      state.meta.lastSeenAt = Date.now();
    } else if (state.loop.health <= 0) {
      // Present-but-malformed/negative Health repairs to zero. Resolve that as
      // canonical death before offline time or another action can execute.
      this.endLoop("death", "Your body gives out.");
      return retiredTask;
    } else {
      const task = state.loop.activeTask;
      if (task?.kind === "study" && !this.canStudyNextTier(task.id as SchoolId)) {
        state.loop.activeTask = null;
        this.log("You have practised the forms you know. Find another lesson to continue.");
      }
      for (const school of Object.values(this.content.schools)) {
        if (!this.canStudyNextTier(school.id)) clearMagicPractice(state, school.id);
      }
      // Restored saves settle already-due catastrophe/strict boundaries before
      // any offline or resumed gameplay can grant a same-timestamp completion.
      this.settleDuePhysicalBoundaries();
      if (this.state.loop.ended) return retiredTask;
      // Only an active living body may reconcile imported threshold stock.
      // Ended saves stay frozen behind their summary and malformed Health-zero
      // saves settle death before any physical inventory can be spent.
      this.reconcileRoutineSurvivalSupplies();
      // Content reconciles physical access from older mid-loop saves before any action or offline work.
      evaluateEvents(this.ctx(), { kind: "stateRestored" });
      if (this.state.loop.ended) return retiredTask;
      if (opts.offline && !retiredTask) this.applyOfflineProgress();
    }

    const pending = state.loop.pendingDialogue;
    if (pending && !this.activeDialogue) {
      const def = this.content.dialogues[pending.id];
      if (def) {
        this.activeDialogue = { def, lineIndex: Math.min(pending.lineIndex, def.lines.length - 1) };
        this.dialogueQueue = pending.queue.filter((id) => this.content.dialogues[id]);
        this.rememberDialogueSpeaker();
      } else {
        state.loop.pendingDialogue = null;
      }
    }
    const queue = state.loop.actionQueue;
    if (queue.length && (state.loop.ended || this.forcedActionId() ||
      !(state.loop.activeTask?.kind === "action" || (!task && this.activeDialogue)) ||
      queue.some(entry => {
        const action = this.content.actions[entry.actionId];
        return action?.regionId !== state.loop.currentRegionId ||
          !action.methods.some(method => method.id === entry.methodId);
      }))) {
      state.loop.actionQueue = [];
      this.log("This plan no longer fits the current loop. The task queue was cleared.");
    }
    return retiredTask;
  }

  private supportsSavedTask(task: NonNullable<GameState["loop"]["activeTask"]>, regionId: string): boolean {
    switch (task.kind) {
      case "action": {
        const action = Object.prototype.hasOwnProperty.call(this.content.actions, task.id)
          ? this.content.actions[task.id]
          : undefined;
        return !!action?.methods.length && (!task.methodId || action.methods.some((method) => method.id === task.methodId));
      }
      case "travel":
        return Object.prototype.hasOwnProperty.call(this.content.regions, task.id) &&
          this.content.regions[regionId]?.travelEdges.some((edge) => edge.toRegionId === task.id) === true;
      case "study":
        return Object.prototype.hasOwnProperty.call(this.content.schools, task.id);
    }
  }

  freshState(): GameState {
    const now = Date.now();
    const state: GameState = {
      version: SAVE_VERSION,
      meta: {
        createdAt: now,
        lastSeenAt: now,
        totalLoops: 0,
        totalPlaytimeSec: 0,
        protagonistGender: null,
        pacingPreset: "standard",
      },
      persistent: emptyPersistent(),
      pendingSummary: null,
      flags: {},
      loop: null as never,
      settings: {
        bladeStyle: "steel",
        musicVolume: 0.7,
        sfxVolume: 0.8,
        reduceMotion: false,
        reduceAudio: false,
        colorblindSafe: false,
        textScale: 1,
      },
    };
    state.loop = createLoopState(state, this.content, 1);
    return state;
  }

  start(): void {
    if (this.timer) return;
    this.lastTickReal = Date.now();
    this.timer = setInterval(() => this.onInterval(), TICK_MS);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  // ---- subscription (useSyncExternalStore) ---------------------------------

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  notify(): void {
    this.rev += 1;
    for (const fn of this.listeners) fn();
  }

  // ---- effect context for the event engine ---------------------------------

  protected ctx(effectPolicy: EffectPolicy = "normal"): EffectContext {
    return {
      state: this.state,
      content: this.content,
      effectPolicy,
      showDialogue: (id) => this.enqueueDialogue(id),
      endLoop: (cause, headline) => this.endLoop(cause, headline),
      grantAptitudeXp: (school, amount, sourceType, nestedEffectPolicy) =>
        this.grantAptitudeXp(school, amount, sourceType, false, nestedEffectPolicy),
      grantResource: (resourceId, amount) => {
        this.addResource(resourceId, amount);
      },
      forceAction: (actionId, unavailableEndLoop, autoStart) => this.forceAction(actionId, unavailableEndLoop, autoStart),
      toast: (text) => this.toast(text),
      playMusicCue: (cueId) => {
        this.currentMusicCue = cueId; // AudioManager hook — pre-rendered loops post-MVP (spec §11.6)
      },
    };
  }

  toast(text: string): void {
    const id = ++this.toastSeq;
    this.toasts.push({ id, text });
    if (this.toasts.length > 4) this.toasts.shift();
    this.notify();
    setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.notify();
    }, 4000);
  }

  // ---- game clock -----------------------------------------------------------

  private lastTickError = "";

  private onInterval(): void {
    const now = Date.now();
    // Clamp both directions: >2s hiccups don't fast-forward, and a backwards
    // system-clock step (NTP/timezone) must never rewind the simulation.
    const rawDt = Math.max(0, (now - this.lastTickReal) / 1000);
    const realDt = Math.min(2, rawDt);
    this.lastTickReal = now;
    // Only bank `lastSeenAt` for time we actually simulated. A throttled
    // background tab fires this at ~1Hz (then ~1/min), and advancing lastSeenAt
    // for the discarded remainder told applyOfflineProgress the player had been
    // present the whole time — so the unsimulated minutes were lost outright.
    this.state.meta.lastSeenAt = rawDt > realDt ? this.state.meta.lastSeenAt + realDt * 1000 : now;

    if (this.simPaused()) {
      this.autosaveTick(realDt, false);
      return;
    }

    this.state.meta.totalPlaytimeSec += realDt;
    const ordinaryLoopDt = realDt * this.content.balance.timeScale;
    const task = this.state.loop.activeTask;
    const speed = focusedTrainingSpeed(this.content, task);
    try {
      if (speed > 1 && task?.kind === "action" && task.remainingLoopSec > 0) {
        this.advanceLoop(Math.min(ordinaryLoopDt * speed, task.remainingLoopSec), task);
      } else {
        this.advanceLoop(ordinaryLoopDt);
      }
    } catch (err) {
      // Fail soft (spec §4): a bad content condition/effect must not kill the
      // clock, freeze the UI, or stop autosaving. Log once per distinct error.
      const msg = err instanceof Error ? err.message : String(err);
      if (msg !== this.lastTickError) {
        this.lastTickError = msg;
        console.error("[tick] simulation error (continuing):", err);
      }
    }
    this.autosaveTick(realDt, true);
    this.notify();
  }

  setConfirmationPending(pending: boolean): void {
    this.confirmationPending = pending;
  }

  simPaused(): boolean {
    if (this.confirmationPending) return true;
    if (!this.state.meta.protagonistGender) return true; // character select
    if (this.summary) return true; // loop-summary prestige screen
    if (this.state.loop.ended) return true;
    if (this.activeDialogue && this.activeDialogue.def.pausesSim) return true;
    return false;
  }

  /** Resolve physical boundaries already reached by the authoritative clock.
   *  Ordering is deliberate: catastrophe expiry beats strict in-loop boundaries,
   *  and both beat completion. */
  protected settleDuePhysicalBoundaries(): boolean {
    const loop = this.state.loop;
    if (loop.ended) return true;

    if (loop.doomClock.elapsedSec >= loop.doomClock.totalDurationSec - 1e-6) {
      loop.doomClock.elapsedSec = loop.doomClock.totalDurationSec;
      loop.inLoopClockSec = Math.min(loop.inLoopClockSec, loop.doomClock.totalDurationSec);
      const profile = activeCatastropheProfile(this.state, this.content);
      if (profile) {
        try {
          evaluateEvents(this.ctx("observationOnly"), {
            kind: "catastropheDeadlineReached",
            profileId: profile.id,
          });
        } catch (err) {
          // Observation/narrative content is subordinate to the physical clock.
          // Malformed authored hooks must never let a due catastrophe fail open.
          console.error("[deadline] catastrophe observation failed; enforcing expiry", err);
        }
        if (!this.state.loop.ended) {
          this.endLoop("doom_clock_expired", profile.expiryHeadline);
        }
      } else {
        this.endLoop("doom_clock_expired", "The world ends — and rewinds.");
      }
      return true;
    }

    for (const sec of dueStrictBoundarySeconds(this.state, this.content)) {
      // Mark the timestamp resolved whether its conditions pass or fail: a strict
      // boundary is an instant, not a late-firing threshold.
      evaluateEvents(this.ctx(), { kind: "inLoopBoundary", sec });
      markBoundaryResolvedAt(this.state, this.content, sec);
      if (this.state.loop.ended) return true;
    }
    for (const boundaryId of dueScheduledBoundaryIds(this.state, this.content)) {
      // Scheduled local boundaries are also instants. Clear the schedule even
      // when authored conditions no-op so an old encounter cannot fire late.
      evaluateEvents(this.ctx(), { kind: "scheduledBoundary", boundaryId });
      clearScheduledBoundary(this.state, boundaryId);
      if (this.state.loop.ended) return true;
    }
    return false;
  }

  protected physicalBoundaryLeftSec(): number {
    return secondsUntilNextPhysicalBoundary(this.state, this.content);
  }

  protected magicPracticeBoundaryLeftSec(task: ActiveTask | null): number {
    return task?.kind === "study" && Object.prototype.hasOwnProperty.call(this.content.schools, task.id)
      ? magicPracticeTimeLeft(this.state, this.content, task.id as SchoolId)
      : Number.POSITIVE_INFINITY;
  }

  /** Advance in-loop time with deterministic physical-boundary partitioning.
   *  The same ordering is used when called with zero to settle an offline
   *  completion that landed exactly on a boundary. */
  advanceLoop(loopDt: number, onlyTask?: ActiveTask): void {
    if (!Number.isFinite(loopDt) || loopDt < 0) return;
    const loop = this.state.loop;
    let remaining = loopDt;
    let firstPass = true;

    while ((firstPass || remaining > 1e-6) && !loop.ended) {
      firstPass = false;

      this.settleDuePhysicalBoundaries();
      if (loop.ended) return;

      let task = loop.activeTask;
      if (onlyTask && task !== onlyTask) return;
      if (task && task.kind !== "study" && task.remainingLoopSec <= 1e-6) {
        const completedTask = task;
        const completedFrom = loop.currentRegionId;
        loop.activeTask = null;
        this.completeTask(completedTask);
        if (loop.ended) return;
        if (completedTask.kind === "travel") {
          evaluateEvents(this.ctx(), { kind: "tick" });
          this.finishTravelArrival(completedTask, completedFrom);
          if (remaining <= 1e-6 || loop.ended) return;
        }
        task = loop.activeTask;
        if (onlyTask && task !== onlyTask) return;
      }

      if (remaining <= 1e-6) {
        evaluateEvents(this.ctx(), { kind: "tick" });
        return;
      }

      const physicalLeft = this.physicalBoundaryLeftSec();
      const taskLeft =
        task && task.kind !== "study"
          ? Math.max(0, task.remainingLoopSec)
          : Number.POSITIVE_INFINITY;
      const step = Math.min(
        remaining,
        physicalLeft,
        this.magicPracticeBoundaryLeftSec(task),
        taskLeft > 1e-6 ? taskLeft : Number.POSITIVE_INFINITY
      );

      if (!Number.isFinite(step) || step <= 1e-6) {
        // Either a boundary or a zero-remaining task became due between loop
        // iterations. The next pass resolves it without advancing time.
        if (physicalLeft <= 1e-6) {
          this.settleDuePhysicalBoundaries();
          if (loop.ended) return;
          continue;
        }
        if (task && task.kind !== "study" && task.remainingLoopSec <= 1e-6) continue;
        return;
      }

      loop.doomClock.elapsedSec = Math.min(
        loop.doomClock.totalDurationSec,
        loop.doomClock.elapsedSec + step
      );
      loop.inLoopClockSec = Math.min(
        loop.doomClock.totalDurationSec,
        loop.inLoopClockSec + step
      );

      if (task && task.kind !== "study") {
        task.remainingLoopSec = Math.max(0, task.remainingLoopSec - step);
        if (task.kind === "action") this.accruePersistentWork(task, step);
      }
      remaining -= step;
      if (loop.ended) return;

      // Physical boundaries are settled before an exact-tie completion.
      this.settleDuePhysicalBoundaries();
      if (loop.ended) return;

      if (task?.kind === "study" && loop.activeTask === task) {
        this.accrueStudy(task, step);
        if (loop.ended) return;
      }

      let completedFrom: string | undefined;
      if (
        task &&
        task.kind !== "study" &&
        loop.activeTask === task &&
        task.remainingLoopSec <= 1e-6
      ) {
        if (task.kind === "travel") completedFrom = loop.currentRegionId;
        loop.activeTask = null;
        this.completeTask(task);
        if (loop.ended) return;
      }

      this.tickGenerators(step);
      // Legacy threshold/tick events intentionally remain post-completion.
      evaluateEvents(this.ctx(), { kind: "tick" });
      if (completedFrom !== undefined && task) this.finishTravelArrival(task, completedFrom);
    }
  }

  protected tickGenerators(loopDt: number): void {
    const loop = this.state.loop;
    for (const [genId, inst] of Object.entries(loop.generators)) {
      if (inst.owned <= 0) continue;
      const def = this.content.generators[genId];
      if (!def) continue;
      const boost =
        def.boost && inst.boostUntilLoopSec > loop.inLoopClockSec ? def.boost.multiplier : 1;

      // Converters idle (proportionally) when inputs run dry.
      let frac = 1;
      for (const input of def.inputs ?? []) {
        const need = input.ratePerSec * inst.owned * loopDt;
        if (need <= 0) continue;
        const have = loop.resources[input.resourceId] ?? D(0);
        frac = Math.min(frac, Math.min(1, have.div(need).toNumber()));
      }
      if (frac <= 0) continue;
      for (const input of def.inputs ?? []) {
        const need = input.ratePerSec * inst.owned * loopDt * frac;
        loop.resources[input.resourceId] = (loop.resources[input.resourceId] ?? D(0)).sub(need);
      }
      for (const out of def.outputs) {
        const amount =
          out.ratePerSec *
          inst.owned *
          loopDt *
          frac *
          boost *
          yieldMultiplier(this.state, this.content, out.resourceId);
        this.addResource(out.resourceId, amount);
      }
    }
  }

  private accrueStudy(task: ActiveTask, loopDt: number): void {
    const school = task.id as SchoolId;
    if (!Object.prototype.hasOwnProperty.call(this.content.schools, school)) return;
    const def = this.content.schools[school];
    const apt = this.aptitudeFor(school);
    apt.studyTimeInvestedSec += loopDt;
    if (!advanceMagicPractice(this.state, this.content, school, loopDt)) return;
    if (resolveVolatileWorking(this.ctx(), magicPracticeStrain(this.state, school), `practice:${school}`, {
      actionLabel: def.displayName,
      methodLabel: task.label,
      reason: "health",
    }, "The working keeps drawing after you let go. The current turns through your body.")) return;
    const amount = def.studyXpPerLoopSec * PRACTICE_EXERCISE_SEC;
    this.grantAptitudeXp(school, amount, "dedicatedStudy", true);
  }

  /** Aptitude ledger for a school, created on demand. A content pack that adds
   *  a school the save predates must not throw here: the tick guard would
   *  swallow it and silently stop generators and timed events for good. */
  private aptitudeFor(school: SchoolId) {
    let apt = this.state.persistent.aptitude[school];
    if (!apt) {
      apt = { level: 0, xp: D(0), studyTimeInvestedSec: 0 };
      this.state.persistent.aptitude[school] = apt;
    }
    return apt;
  }

  /** All aptitude XP flows through here: sourceType multipliers (§7.7) and
   *  level-ups with their content triggers. */
  grantAptitudeXp(
    school: SchoolId,
    amount: number,
    sourceType: XpSourceType,
    quiet = false,
    effectPolicy: EffectPolicy = "normal"
  ): void {
    const apt = this.aptitudeFor(school);
    if (!this.canStudyNextTier(school)) return;
    const mult =
      (this.content.balance.xpSourceMultipliers[sourceType] ?? 1) *
      xpMultiplier(this.state, this.content, school);
    let gained = D(amount).mul(mult);
    apt.xp = apt.xp.add(gained);

    let leveled = false;
    let next = xpForNextLevel(apt.level, this.content);
    if (apt.xp.gte(next)) reconcileMagicForms(this.state, this.content, school);
    while (apt.xp.gte(next)) {
      apt.xp = apt.xp.sub(next);
      apt.level += 1;
      clearMagicPractice(this.state, school);
      leveled = true;
      const name = this.content.schools[school]?.displayName ?? school;
      this.toast(`${name} reached tier ${apt.level}!`);
      this.state.loop.notable.push(`${name} tier ${apt.level}`);
      if (!this.canStudyNextTier(school)) {
        gained = gained.sub(apt.xp);
        apt.xp = D(0);
        if (this.state.loop.activeTask?.kind === "study" && this.state.loop.activeTask.id === school) {
          this.state.loop.activeTask = null;
        }
        break;
      }
      next = xpForNextLevel(apt.level, this.content);
    }
    this.state.loop.xpGainedThisLoop[school] = (
      this.state.loop.xpGainedThisLoop[school] ?? D(0)
    ).add(gained);
    if (!quiet && !leveled && sourceType !== "dedicatedStudy") {
      this.log(`+${gained.toFixed(0)} ${school} aptitude (${sourceType})`);
    }
    if (leveled) evaluateEvents(this.ctx(effectPolicy), { kind: "tick" });
  }

  log(text: string): void {
    appendActivityLog(this.state, { text });
  }

  // ---- actions ---------------------------------------------------------------

  /** A content-authored forced action is loop-local physical state. It survives
   *  save/load through worldState, resets with the loop, and keeps the engine
   *  generic: events choose the action; the engine only enforces focus. */
  protected forcedActionId(): string | null {
    const value = this.state.loop.worldState["engine:forcedActionId"];
    return typeof value === "string" && value.length > 0 ? value : null;
  }

  /** Presentation-safe view of an authored forced encounter. UI uses this
   *  instead of peeking at engine worldState keys. */
  forcedAction(): ActionDef | null {
    const id = this.forcedActionId();
    return id ? this.content.actions[id] ?? null : null;
  }

  private forceAction(
    actionId: string,
    unavailableEndLoop?: { cause: LoopEndCause; headline: string },
    autoStart = false
  ): void {
    const loop = this.state.loop;
    if (loop.ended || loop.health <= 0) return;
    if (loop.activeTask?.kind === "action" && loop.activeTask.id === actionId) {
      loop.actionQueue = [];
      loop.worldState["engine:forcedActionId"] = actionId;
      return;
    }

    const action = this.content.actions[actionId];
    const actionStartable =
      !!action &&
      action.regionId === loop.currentRegionId &&
      !(action.repeatable === false && this.actionDoneThisLoop(actionId)) &&
      (!action.hidden || loop.unlockedActions.includes(actionId) || this.tierUnlocksAction(actionId)) &&
      allConditionsMet(this.state, this.content, action.visibleIf) &&
      this.actionReady(action);
    const hasUsableMethod =
      !!action &&
      actionStartable &&
      action.methods.some((method) => this.methodAvailable(method) && this.canAffordMethod(method));

    if (!hasUsableMethod) {
      if (unavailableEndLoop) {
        this.endLoop(unavailableEndLoop.cause, unavailableEndLoop.headline);
      }
      return;
    }

    loop.actionQueue = [];
    loop.worldState["engine:forcedActionId"] = actionId;
    if (autoStart) {
      const method = this.forcedEncounterMethod(action);
      if (method) this.performAction(actionId, method.id);
    }
  }

  private forcedEncounterMethod(action: ActionDef): ActionMethod | undefined {
    return action.methods.find((method) => this.methodAvailable(method) && this.canAffordMethod(method));
  }

  arrivalWarning(regionId: string): string | null {
    const encounter = this.content.regions[regionId]?.arrivalEncounter;
    if (!encounter || (encounter.safeIf && allConditionsMet(this.state, this.content, encounter.safeIf))) return null;
    const action = this.content.actions[encounter.actionId];
    const method = action && this.forcedEncounterMethod(action);
    return method ? this.methodKnownDangerWarning(method) : null;
  }

  /** Actions visible in the current region right now (spec §7.7 availability). */
  visibleActions(): ActionDef[] {
    const loop = this.state.loop;
    if (loop.ended || loop.health <= 0) return [];
    const forcedActionId = this.forcedActionId();
    return Object.values(this.content.actions).filter((a) => {
      if (forcedActionId && a.id !== forcedActionId) return false;
      if (a.regionId !== loop.currentRegionId) return false;
      // A deposit or ingredient can be spent at the start. Keep the running
      // task visible until the engine settles or cancels it.
      if (loop.activeTask?.kind === "action" && loop.activeTask.id === a.id) return true;
      if (taskRemembered(this.state, this.content, a)) return false;
      if (a.hidden && !loop.unlockedActions.includes(a.id) && !this.tierUnlocksAction(a.id)) {
        return false;
      }
      if (!allConditionsMet(this.state, this.content, a.visibleIf)) return false;
      return true;
    });
  }

  /** School tiers advertise `unlocksActions`, and nothing used to read it — an
   *  author adding a tier unlock got a green test suite and a dead unlock.
   *  Current content double-authors every one of these as an aptitude
   *  condition, so honoring them here changes nothing that ships today. */
  tierUnlocksAction(actionId: string): boolean {
    for (const school of Object.values(this.content.schools)) {
      const level = this.state.persistent.aptitude[school.id]?.level ?? 0;
      for (const tier of school.tiers) {
        if (tier.tier <= level && tier.unlocksActions?.includes(actionId)) return true;
      }
    }
    return false;
  }

  actionDoneThisLoop(actionId: string): boolean {
    return this.state.loop.worldState[`done_${actionId}`] === true;
  }

  /** Discovery is authored truth, not persisted Method state. Legacy Methods
   *  omit discoveredIf and remain known whenever their parent action is visible. */
  methodDiscovered(method: ActionMethod): boolean {
    if (method.discoveredIf === undefined) return true;
    // Runtime/editor content is data, not trusted TypeScript. Malformed explicit
    // discovery predicates fail closed even if validation was bypassed.
    if (!Array.isArray(method.discoveredIf) || method.discoveredIf.length === 0) return false;
    return allConditionsMet(this.state, this.content, method.discoveredIf);
  }

  methodAvailable(method: ActionMethod): boolean {
    return (
      this.methodDiscovered(method) &&
      allConditionsMet(this.state, this.content, method.requirements)
    );
  }

  /** Only legitimately discovered Methods may expose a lock reason. Generic
   * need conditions can provide player-safe reasons once that need is disclosed;
   * authored lockedHint remains the fallback for other requirements. */
  methodBlockedReason(method: ActionMethod): string | null {
    if (!this.methodDiscovered(method) || allConditionsMet(this.state, this.content, method.requirements)) {
      return null;
    }

    const blockedNeeds = (method.requirements ?? [])
      .filter((condition) =>
        condition.type === "needAbove" &&
        this.state.loop[condition.need] <= condition.value
      )
      .map((condition) => condition.type === "needAbove" ? condition.need : null)
      .filter((need): need is SurvivalNeedId => need !== null)
      .filter((need) =>
        need === "hydration"
          ? this.state.loop.hydrationDisclosed
          : this.state.loop.satietyDisclosed
      );

    const needsWater = blockedNeeds.includes("hydration");
    const needsFood = blockedNeeds.includes("satiety");
    if (needsWater && needsFood) return "Need water and food";
    if (needsWater) return "Need water";
    if (needsFood) return "Need food";
    const blocker = method.requirements?.find(c => c.unmetHint && !conditionMet(this.state, this.content, c));
    return blocker?.unmetHint ?? method.lockedHint ?? null;
  }

  shownLockedMethods(action: ActionDef): ActionMethod[] {
    return action.methods.filter(
      (method) =>
        this.methodDiscovered(method) &&
        !allConditionsMet(this.state, this.content, method.requirements) &&
        this.methodBlockedReason(method) !== null
    );
  }

  /** A present malformed danger block is not treated as safe. */
  methodHealthDanger(method: ActionMethod) {
    const danger = resolvedMethodDanger(method);
    return danger === undefined ? null : danger;
  }

  methodHasKnownHealthRisk(method: ActionMethod): boolean {
    const danger = resolvedMethodDanger(method);
    if (!danger) return false;
    if (danger.disclosure === "known") return true;
    const conditions = danger.knownIf;
    return Array.isArray(conditions) && conditions.length > 0 &&
      conditions.every((condition) => condition && typeof condition.type === "string") &&
      allConditionsMet(this.state, this.content, conditions);
  }

  methodKnownDangerWarning(method: ActionMethod): string | null {
    if (!this.methodDiscovered(method) || !this.methodHasKnownHealthRisk(method)) return null;
    return typeof method.danger?.knownWarning === "string" ? method.danger.knownWarning : null;
  }

  /** The caller has already established that this Method is legitimately
   * rendered. Keep the mutation here so presentation cannot forge disclosure
   * from an arbitrary id or label. */
  discloseRenderedKnownHealthRisk(method: ActionMethod): void {
    if (
      this.state.loop.healthDisclosed ||
      this.state.loop.ended ||
      !this.methodHasKnownHealthRisk(method)
    ) {
      return;
    }
    this.state.loop.healthDisclosed = true;
    this.notify();
  }

  /** Called by non-React consumers/tests that need to evaluate the complete
   * World presentation boundary.
   * Once set, the loop-local latch survives navigation/recovery/save-load. */
  discloseKnownDangerForVisibleActions(): void {
    if (this.state.loop.healthDisclosed || this.state.loop.ended) return;
    const shouldDisclose = this.visibleActions().some((action) => {
      if (action.repeatable === false && this.actionDoneThisLoop(action.id)) return false;
      return action.methods.some((method) => {
        if (!this.methodDiscovered(method) || !this.methodHasKnownHealthRisk(method)) return false;
        // Match ActionRow's actual rendering contract: available Methods are
        // named, and unavailable Methods are named only when they carry a
        // player-safe lockedHint. Unnamed locked Methods reveal nothing.
        return this.methodAvailable(method) || this.methodBlockedReason(method) !== null;
      });
    });
    if (!shouldDisclose) return;
    this.state.loop.healthDisclosed = true;
    this.notify();
  }

  /** State-only disclosure predicates. Projection is handled only when a
   *  concrete rendered choice calls one of the methods below. */
  protected discloseSurvivalFromCurrentState(): boolean {
    const loop = this.state.loop;
    if (loop.ended) return false;
    let changed = false;

    if (loop.healthDisclosed && !loop.hydrationDisclosed) {
      const carriesHydrationSupply = Object.values(this.content.resources).some((resource) => {
        const survival = resolvedSurvivalResource(resource);
        return (
          survival !== undefined &&
          survival !== null &&
          survival.need === "hydration" &&
          (loop.resources[resource.id] ?? D(0)).gte(1)
        );
      });
      if (loop.hydration < 70 || carriesHydrationSupply) {
        loop.hydrationDisclosed = true;
        changed = true;
      }
    }

    if (loop.hydrationDisclosed && !loop.satietyDisclosed && loop.satiety < 70) {
      loop.satietyDisclosed = true;
      changed = true;
    }
    return changed;
  }

  /** Safe for presentation to call: it inspects current state only and never
   *  scans hidden future actions/routes. */
  discloseSurvivalFromState(): void {
    if (this.discloseSurvivalFromCurrentState()) this.notify();
  }

  private discloseFromProjection(projection: SurvivalProjection): boolean {
    const loop = this.state.loop;
    let changed = this.discloseSurvivalFromCurrentState();
    if (!loop.healthDisclosed) return changed;

    if (
      !loop.hydrationDisclosed &&
      (projection.hydration < 70 ||
        projection.hydrationRoutineUses > 0 ||
        projection.hydrationReachedZero)
    ) {
      loop.hydrationDisclosed = true;
      changed = true;
    }

    if (
      loop.hydrationDisclosed &&
      !loop.satietyDisclosed &&
      (projection.satiety < 70 ||
        projection.satietyRoutineUses > 0 ||
        projection.satietyReachedZero)
    ) {
      loop.satietyDisclosed = true;
      changed = true;
    }
    return changed;
  }

  /** Projection disclosure is authorized only by a rendered, currently
   *  startable Action/Method. React supplies ids; the engine re-validates them. */
  discloseSurvivalForRenderedAction(actionId: string, methodId: string): void {
    const loop = this.state.loop;
    if (loop.ended || loop.activeTask || loop.health <= 0) return;
    const action = this.visibleActions().find((candidate) => candidate.id === actionId);
    if (!action || (action.repeatable === false && this.actionDoneThisLoop(action.id))) return;
    if (!this.actionReady(action)) return;
    const method = action.methods.find((candidate) => candidate.id === methodId);
    if (!method || !this.methodAvailable(method) || !this.canAffordMethod(method)) return;
    const duration = effectiveActionTimeSec(this.state, this.content, action, method);
    const exertion = resolveActionSemantics(action, method).exertion;
    if (this.discloseFromProjection(projectSurvival(this.state, this.content, exertion, duration))) {
      this.notify();
    }
  }

  /** Route projection obeys the same knowledge/startability boundary as the
   *  rendered Routes surface. */
  discloseSurvivalForRenderedTravel(regionId: string): void {
    const loop = this.state.loop;
    if (loop.ended || loop.activeTask || loop.health <= 0) return;
    if (!regionKnown(this.state, this.content, regionId) || !regionUnlocked(this.state, this.content, regionId)) {
      return;
    }
    const from = this.content.regions[loop.currentRegionId];
    const edge = from?.travelEdges.find((candidate) => candidate.toRegionId === regionId);
    if (!edge) return;
    const duration = resolveTravelEdgeTime(
      this.state,
      this.content,
      edge,
      loop.currentRegionId
    ).effectiveTimeSec;
    const exertion = resolveActionSemantics(edge).exertion;
    if (this.discloseFromProjection(projectSurvival(this.state, this.content, exertion, duration))) {
      this.notify();
    }
  }

  canMarkRoute(regionId: string): boolean {
    return !this.state.loop.ended && hasSkillTechnique(this.state, this.content, "tracking") &&
      !!this.content.regions[regionId] && regionKnown(this.state, this.content, regionId);
  }

  isRouteMarked(regionId: string): boolean {
    return this.state.persistent.progress[`cartography:${regionId}`] === 1;
  }

  toggleRouteMark(regionId: string): boolean {
    if (!this.canMarkRoute(regionId)) return false;
    const key = `cartography:${regionId}`;
    if (this.isRouteMarked(regionId)) delete this.state.persistent.progress[key];
    else this.state.persistent.progress[key] = 1;
    this.notify();
    return true;
  }

  survivalProjection(exertion: ActionExertion, durationSec: number): SurvivalProjection {
    return projectSurvival(this.state, this.content, exertion, durationSec);
  }

  survivalAdvisory(exertion: ActionExertion, durationSec: number): string | null {
    return qualitativeSurvivalAdvisory(
      this.state,
      this.content,
      exertion,
      durationSec,
      this.state.loop.hydrationDisclosed,
      this.state.loop.satietyDisclosed
    );
  }

  /** Deposit-aware readiness: a picked-over patch yields nothing until you
   *  search it again, and the ground only rewards so many sweeps per loop.
   *  Returns a reason string when blocked, so the UI can say why. */
  actionBlockedReason(action: ActionDef): string | null {
    if (!action.persistentWork && taskRemembered(this.state, this.content, action)) {
      return "You have already recorded this in your Journal.";
    }
    if (action.id === BANDIT_RAID_ACTION) {
      if (!this.state.persistent.journal.topics.includes(BANDIT_WATCH_TOPIC)) {
        return "Observe the supply watch from Forest Path first.";
      }
      const method = action.methods[0];
      if (!method) return "The raid is unavailable.";
      const now = this.state.loop.inLoopClockSec;
      const duration = effectiveActionTimeSec(this.state, this.content, action, method);
      if (!fitsCampWatchWindow(now, now + duration)) {
        return now >= campWatchWindow(now).start
          ? "Not enough time to get out before relief. Try the next watch gap."
          : "Wait for the next watch gap before attempting the raid.";
      }
    }
    if (action.actionKind === "explore") {
      if (!canSweepAgain(this.state, this.content, action.regionId)) {
        return "You have walked every part of this place. There is nothing left to find.";
      }
    }
    if (action.persistentWork) {
      if (!validActionPersistentWork(action)) return "This work project is unavailable.";
      if (persistentWorkRemaining(this.state, action.persistentWork) <= 0) {
        return "This work is complete and the knowledge is retained.";
      }
    }
    if (!action.depositId || !this.content.deposits[action.depositId]) return null;
    if (action.actionKind === "gather") {
      return depositRemaining(this.state, this.content, action.depositId) > 0
        ? null
        : "Picked over for this loop — search again to find more.";
    }
    if (action.actionKind === "search") {
      return canSearchAgain(this.state, this.content, action.depositId)
        ? null
        : "You've combed this ground as thoroughly as one loop allows.";
    }
    return null;
  }

  actionReady(action: ActionDef): boolean {
    return this.actionBlockedReason(action) === null;
  }

  canAffordMethod(method: ActionMethod): boolean {
    for (const cost of method.costs ?? []) {
      const have = this.state.loop.resources[cost.resourceId] ?? D(0);
      if (have.lt(cost.amount)) return false;
    }
    return true;
  }

  queuedCount(): number {
    return this.state.loop.actionQueue.reduce((sum, entry) => sum + entry.count, 0);
  }

  queueAction(actionId: string, methodId: string, count = 1): boolean {
    const { activeTask, actionQueue } = this.state.loop;
    if (activeTask?.kind !== "action" || this.forcedActionId() || this.simPaused() ||
        !Number.isSafeInteger(count) || count < 1 || this.queuedCount() + count > MAX_QUEUED_ACTIONS) return false;
    const action = this.visibleActions().find(a => a.id === actionId);
    const method = action?.methods.find(m => m.id === methodId);
    if (!action || !method || !this.actionReady(action) || !this.methodAvailable(method)) return false;
    if (action.repeatable === false && (count > 1 || activeTask.id === actionId || this.actionDoneThisLoop(actionId) ||
        actionQueue.some(entry => entry.actionId === actionId))) return false;
    const last = actionQueue[actionQueue.length - 1];
    if (last?.actionId === actionId && last.methodId === methodId) last.count += count;
    else actionQueue.push({ actionId, methodId, count });
    this.notify();
    return true;
  }

  removeQueuedAction(index: number): void {
    const queue = this.state.loop.actionQueue;
    if (!Number.isInteger(index) || index < 0 || index >= queue.length) return;
    queue.splice(index, 1);
    this.notify();
  }

  clearQueue(): void {
    this.state.loop.actionQueue = [];
    this.notify();
  }

  /** Start only after the previous episode has settled, including its skill
   * recognition. No costs, grants or time are reserved by the queue. */
  protected continueQueue(): void {
    const loop = this.state.loop;
    const next = loop.actionQueue[0];
    if (!next || loop.activeTask || this.simPaused() || this.forcedActionId()) return;
    const { actionId, methodId } = next;
    if (--next.count === 0) loop.actionQueue.shift();
    const action = this.visibleActions().find(a => a.id === actionId);
    const method = action?.methods.find(m => m.id === methodId);
    const skill = method?.skillRelationship;
    const capped = action && method && skill?.practice && (method.category ?? action.category) === "Train" &&
      getSkillCompetence(this.state, skill.skillId) >= getOrdinarySkillPracticeCeiling(this.state, this.content, skill.skillId);
    if (!capped && action && method && this.performAction(actionId, methodId)) return;
    loop.actionQueue = [];
    if (loop.ended) return;
    const reason = capped ? "This drill has taught you all it can." : action && method && this.methodDiscovered(method)
      ? this.actionBlockedReason(action) ?? this.methodBlockedReason(method) ??
        (!this.canAffordMethod(method) ? "Supplies ran out." : null) : null;
    const message = `Queue stopped. ${reason ?? "The next task is no longer available."}`;
    this.log(message);
    this.toast(message);
  }

  private compoundFinishCount(def: CompoundActionDef): number {
    const count = this.state.persistent.progress[`compound:${def.id}:finishes`];
    return Number.isSafeInteger(count) && count > 0 ? Math.min(count, def.finish.requiredFinishes) : 0;
  }

  availableCompoundActions() {
    return this.state.loop.activeTask || this.simPaused() ? [] : this.compoundActionPlans();
  }

  compoundActionPlans(visible = this.visibleActions()): Array<{
    id: string; label: string; description: string;
    preparationId: string; finishId: string;
    preparationMethodId: string; finishMethodId: string;
    preparationLabel: string; preparationSec: number;
    finishLabel: string; finishSec: number;
  }> {
    const loop = this.state.loop;
    const learned = compoundActions.filter(def => this.compoundFinishCount(def) >= def.finish.requiredFinishes);
    if (!learned.length) return [];
    return learned.flatMap(def => {
      if (loop.activeTask?.compoundActionId && loop.activeTask.compoundActionId !== def.id) return [];
      const runningFinish = loop.activeTask?.compoundActionId === def.id && loop.activeTask.id === def.finish.actionId;
      const preparation = runningFinish ? this.content.actions[def.preparation.actionId] :
        visible.find(action => action.id === def.preparation.actionId);
      const finish = visible.find(action => action.id === def.finish.actionId);
      const preparationMethod = preparation?.methods.find(method => method.id === def.preparation.methodId);
      const finishMethod = finish?.methods.find(method => method.id === def.finish.methodId);
      if (!preparation || !finish || !preparationMethod || !finishMethod) return [];
      if (!runningFinish && (this.actionDoneThisLoop(preparation.id) || this.actionDoneThisLoop(finish.id) ||
        !this.actionReady(preparation) || !this.actionReady(finish) ||
        !this.methodAvailable(preparationMethod) || !this.canAffordMethod(preparationMethod) ||
        !this.methodDiscovered(finishMethod) || !this.canAffordMethod(finishMethod))) return [];
      if (!preparationMethod.grants?.some(grant =>
        grant.type === "setLoopFlag" && grant.flag === def.preparation.loopFlag && grant.value === true)) return [];

      const prepared = { ...this.state, loop: {
        ...loop,
        worldState: { ...loop.worldState, [def.preparation.loopFlag]: true },
      } };
      if (!allConditionsMet(prepared, this.content, finishMethod.requirements)) return [];
      const finishSec = effectiveActionTimeSec(prepared, this.content, finish, finishMethod);
      if (finishSec > def.finish.maximumSec) return [];
      const preparationSec = Math.max(1,
        effectiveActionTimeSec(this.state, this.content, preparation, preparationMethod) * def.preparation.timeFactor);
      return [{
        id: def.id,
        label: def.label,
        description: def.description,
        preparationId: preparation.id,
        finishId: finish.id,
        preparationMethodId: preparationMethod.id,
        finishMethodId: finishMethod.id,
        preparationLabel: preparation.displayName,
        preparationSec,
        finishLabel: def.label,
        finishSec,
      }];
    });
  }

  performCompoundAction(id: string): boolean {
    const def = compoundActions.find(candidate => candidate.id === id);
    const plan = this.availableCompoundActions().find(candidate => candidate.id === id);
    if (!def || !plan || !this.performAction(def.preparation.actionId, def.preparation.methodId)) return false;
    const task = this.state.loop.activeTask;
    if (!task) return false;
    task.compoundActionId = id;
    task.totalLoopSec = plan.preparationSec;
    task.remainingLoopSec = plan.preparationSec;
    this.notify();
    return true;
  }

  performAction(actionId: string, methodId?: string): boolean {
    const loop = this.state.loop;
    if (loop.ended || loop.activeTask || loop.health <= 0) return false;
    const forcedActionId = this.forcedActionId();
    if (forcedActionId && forcedActionId !== actionId) return false;
    const action = this.content.actions[actionId];
    if (!action || action.regionId !== loop.currentRegionId) return false;
    if (action.repeatable === false && this.actionDoneThisLoop(actionId)) return false;
    if (action.hidden && !loop.unlockedActions.includes(actionId)) return false;
    if (!allConditionsMet(this.state, this.content, action.visibleIf)) return false;

    if (!this.actionReady(action)) return false;

    // Establish a legitimate startable Method before start-boundary auto-use.
    // In particular, Rest at a zero need is not allowed to bootstrap itself by
    // consuming routine stock as part of an otherwise-illegal start attempt.
    const methods = action.methods.filter((m) => this.methodAvailable(m));
    const method = methodId ? methods.find((m) => m.id === methodId) : methods[0];
    if (!method || !this.canAffordMethod(method)) return false;

    this.reconcileRoutineSurvivalSupplies();
    this.discloseSurvivalFromCurrentState();
    if (!this.methodAvailable(method) || !this.canAffordMethod(method) || !this.actionReady(action)) return false;

    const danger = resolvedMethodDanger(method);
    if (danger === undefined) return false;
    if (danger?.disclosure === "known") loop.healthDisclosed = true;

    for (const cost of method.costs ?? []) {
      loop.resources[cost.resourceId] = (loop.resources[cost.resourceId] ?? D(0)).sub(cost.amount);
    }

    const durationSec = effectiveActionTimeSec(this.state, this.content, action, method);
    const pausedSurvey = pausedSurveyAttempt(this.state, action, method);
    const workGainUnits = pausedSurvey?.workGainUnits ?? (action.persistentWork
      ? Math.min(action.persistentWork.unitsPerAction, persistentWorkRemaining(this.state, action.persistentWork))
      : undefined);
    loop.activeTask = {
      kind: "action",
      id: actionId,
      methodId: method.id,
      label: action.displayName,
      totalLoopSec: pausedSurvey?.totalLoopSec ?? durationSec,
      remainingLoopSec: durationSec,
      animationCategory: method.animationCategory,
      workGainUnits,
    };
    if (action.actionKind === "explore" && workGainUnits !== undefined) {
      this.state.loop.surveyAttempts[action.regionId] = {
        actionId, methodId: method.id,
        totalLoopSec: loop.activeTask.totalLoopSec,
        remainingLoopSec: durationSec, workGainUnits,
      };
    }
    evaluateEvents(this.ctx(), { kind: "actionStarted", actionId });
    this.notify();
    return (
      !loop.ended &&
      loop.activeTask?.kind === "action" &&
      loop.activeTask.id === actionId &&
      loop.activeTask.methodId === method.id
    );
  }

  cancelTask(): void {
    // A content-forced encounter is already physically underway; cancelling it
    // would let the player erase the threat while leaving authored hunt state resolved.
    if (this.forcedActionId()) return;
    // No refunds — abandoning work costs what it cost (deliberate). Cancellation
    // is an authored event boundary so local threats can resume without naming them here.
    const task = this.state.loop.activeTask;
    this.state.loop.actionQueue = [];
    this.state.loop.activeTask = null;
    if (task?.kind === "action") {
      evaluateEvents(this.ctx(), { kind: "actionCancelled", actionId: task.id });
    }
    this.notify();
  }

  private completeTask(task: ActiveTask): void {
    const { kind, id, methodId, totalLoopSec } = task;
    if (kind === "travel") {
      this.state.loop.currentRegionId = id;
      const region = this.content.regions[id];
      this.logArrival(id);
      if (region?.musicCue) this.currentMusicCue = region.musicCue;
      evaluateEvents(this.ctx(), { kind: "location", regionId: id });
      return;
    }

    const action = this.content.actions[id];
    const method = action?.methods.find((m) => m.id === methodId) ?? action?.methods[0];
    if (!action || !method || !meetsStudyPrerequisites(this.state, this.content, method)) return;

    // Imported tasks and offline completion use the same strict window as a live start.
    if (id === BANDIT_RAID_ACTION) {
      const now = this.state.loop.inLoopClockSec;
      if (!this.state.persistent.journal.topics.includes(BANDIT_WATCH_TOPIC) ||
        !fitsCampWatchWindow(now - totalLoopSec, now)) {
        this.log("The watch returned before you could clear the tent. You leave without the supplies.");
        return;
      }
    }

    const instabilityDelta = magicInstabilityDelta(method);
    if (instabilityDelta !== null && resolveVolatileWorking(this.ctx(), instabilityDelta, method.id, {
      actionLabel: action.displayName,
      methodLabel: method.label,
      reason: "health",
    })) return;

    if (action.repeatable === false) {
      this.state.loop.worldState[`done_${id}`] = true;
    }
    if (this.forcedActionId() === id) {
      delete this.state.loop.worldState["engine:forcedActionId"];
    }
    if (method.onceSolvedFlag && this.state.flags[method.onceSolvedFlag] !== true) {
      this.state.flags[method.onceSolvedFlag] = true;
      this.toast("Solved — this will be trivial in every future loop.");
    }

    // A completed search raises this loop's cap and — the first time — records
    // the discovery permanently, so later loops follow the clue instead of
    // starting from scratch.
    const region = this.content.regions[action.regionId];
    if (action.persistentWork) this.finalizePersistentWork(action);
    if (action.actionKind === "explore" && region?.exploration) {
      delete this.state.loop.surveyAttempts[region.id];
      this.state.loop.sweepsThisLoop[region.id] =
        (this.state.loop.sweepsThisLoop[region.id] ?? 0) + 1;
      this.log(`${region.displayName}: surveyed ${Math.round(explorationProgress(this.state, region.id))}% of the ground.`);
    }

    const deposit = action.depositId ? this.content.deposits[action.depositId] : undefined;
    const searchDiscovers = deposit ? depositDiscoveredBySearch(this.content, deposit.id) : false;
    if (deposit && action.actionKind === "search") {
      this.state.loop.searchesThisLoop[deposit.id] =
        (this.state.loop.searchesThisLoop[deposit.id] ?? 0) + 1;
      if (searchDiscovers && this.state.flags[deposit.discoveredFlag] !== true) {
        this.state.flags[deposit.discoveredFlag] = true;
        this.toast(`Found: ${deposit.displayName}`);
        this.state.loop.notable.push(`Found ${deposit.displayName} in ${this.content.regions[deposit.regionId]?.displayName ?? deposit.regionId}`);
      }
      this.log(
        `${deposit.displayName}: you can take up to ${depositCap(this.state, this.content, deposit.id)} here this loop.`
      );
    }

    for (const grant of method.grants ?? []) {
      this.applyGrant(grant, action.actionKind === "gather" ? action.depositId : undefined);
    }
    if (deposit && action.actionKind === "search" && searchDiscovers) {
      evaluateEvents(this.ctx(), { kind: "flagSet", flag: deposit.discoveredFlag });
    }
    evaluateEvents(this.ctx(), { kind: "actionPerformed", actionId: id });
    if (recordCompletedAction.has(id)) this.state.persistent.progress[`completedTask:${id}`] = 1;
    this.settleCompoundAction(task);
  }

  private settleCompoundAction(task: ActiveTask): void {
    if (this.state.loop.ended) return;
    for (const def of compoundActions) {
      const count = this.compoundFinishCount(def);
      if (task.id === def.finish.actionId && task.methodId === def.finish.methodId &&
        task.totalLoopSec <= def.finish.maximumSec && count < def.finish.requiredFinishes &&
        this.state.loop.worldState[def.finish.resultLoopFlag] === true) {
        this.state.persistent.progress[`compound:${def.id}:finishes`] = count + 1;
        if (count + 1 === def.finish.requiredFinishes) this.toast(`Learned sequence — ${def.label}`);
      }

      if (task.compoundActionId !== def.id || task.id !== def.preparation.actionId ||
        task.methodId !== def.preparation.methodId || count < def.finish.requiredFinishes ||
        this.state.loop.worldState[def.preparation.loopFlag] !== true || this.simPaused()) continue;
      // The sword stays in hand if the second stage has become unavailable.
      if (!this.performAction(def.finish.actionId, def.finish.methodId)) {
        this.log("The next step of the sequence could not start.");
      } else if (this.state.loop.activeTask) {
        this.state.loop.activeTask.compoundActionId = def.id;
      }
    }
  }

  /** Earn permanent work only from lived action time. A partial survey or
   *  research attempt survives cancellation, lethal Health loss and loop reset.
   *  The last sliver of a project is deliberately completion-gated: catastrophe
   *  and fatal boundaries always settle before final reward effects. */
  protected accruePersistentWork(task: NonNullable<GameState["loop"]["activeTask"]>, step: number): void {
    const action = this.content.actions[task.id];
    const work = action?.persistentWork;
    if (!work || !validActionPersistentWork(action)) return;
    if (!Number.isFinite(task.totalLoopSec) || task.totalLoopSec <= 0) return;
    const before = persistentWorkProgress(this.state, work);
    // Legacy active tasks have no allotment. Snapshot it once, rather than
    // shrinking the rate every tick as the remaining project gets smaller.
    if (!Number.isFinite(task.workGainUnits)) {
      task.workGainUnits = Math.min(work.unitsPerAction, persistentWorkRemaining(this.state, work));
    }
    const gain = Math.min(work.unitsPerAction, Math.max(0, task.workGainUnits ?? 0));
    if (action.actionKind === "explore" && task.methodId) {
      this.state.loop.surveyAttempts[action.regionId] = {
        actionId: action.id, methodId: task.methodId,
        totalLoopSec: task.totalLoopSec,
        remainingLoopSec: task.remainingLoopSec, workGainUnits: gain,
      };
    }
    const epsilon = Math.min(1e-6, work.goal / 1e6);
    const after = Math.min(work.goal - epsilon, before + gain * (step / task.totalLoopSec));
    if (after <= before) return;
    this.state.persistent.progress[work.key] = after;
    creditIntermediateCourse(this.state, this.content, action, after, before);
    if (action.actionKind === "explore") {
      this.resolveCrossedSurveyMilestones(action.regionId, before, after);
    }
  }

  /** Complete the last fraction only after physical boundary settlement. An
   *  interrupted final attempt keeps all legitimately worked time, not its
   *  completion effects. Projects with different keys never share progress. */
  private finalizePersistentWork(action: ActionDef): void {
    const work = action.persistentWork;
    if (!work || !validActionPersistentWork(action)) return;
    const before = persistentWorkProgress(this.state, work);
    const epsilon = Math.min(1e-6, work.goal / 1e6);
    const after = work.goal - before <= epsilon * 1.1 ? work.goal : before;
    this.state.persistent.progress[work.key] = after;
    if (action.actionKind === "explore") {
      this.resolveCrossedSurveyMilestones(action.regionId, before, after);
    }
    if (before < work.goal && after === work.goal) {
      creditIntermediateCourse(this.state, this.content, action, after, before);
      // Only completion effects, not a death counter or a previously surveyed
      // region, can unlock this project's new knowledge.
      applyEffects(this.ctx(), work.completionEffects ?? [], `work_${work.key}`);
      this.toast(`Completed: ${action.displayName}`);
    }
  }

  private resolveCrossedSurveyMilestones(regionId: string, before: number, after: number): void {
    const region = this.content.regions[regionId];
    if (!region?.exploration) return;
    for (const milestone of region.exploration.milestones) {
      // Floating-point time partitions may land a completed sweep a few
      // nanounits short of an authored threshold. This tolerance must never
      // jump a meaningful amount of unearned work.
      if (milestone.percent <= before || milestone.percent > after + 1e-6) continue;
      // The final sliver is completion-gated even inside the rounding tolerance.
      if (milestone.percent === 100 && after < 100) continue;
      this.resolveMilestone(milestone);
      if (this.state.loop.ended) return;
    }
  }

  /** A loop begins. Milestones the player already stands past are resolved
   *  before events run, so a loopStart event asking about a flag a backfilled
   *  POI sets sees the settled world rather than yesterday's. */
  private onLoopStart(): void {
    this.loggedDialogueLines.clear();
    // Before the milestones and the loopStart events: the place is introduced,
    // and then things happen in it. The guard is for a transcript that already
    // has an opening line — today every caller arrives here holding a loop
    // straight out of createLoopState, but nothing in the signature says so.
    if (this.state.loop.log.length === 0) this.logArrival(this.state.loop.currentRegionId);
    this.resolveStandingMilestones();
    // A strict boundary at t=0 is already due when the fresh body exists. Settle
    // it synchronously before normal loop-start events or player actions can run.
    this.settleDuePhysicalBoundaries();
    if (this.state.loop.ended) return;
    evaluateEvents(this.ctx(), { kind: "loopStart" });
  }

  /** The region's own prose, as the first line of being somewhere. It is the
   *  only place the world gets described now that the character panel is a
   *  status strip, so it has to land on a fresh loop as well as on arrival —
   *  standing in the region a loop starts you in is not a travel completion. */
  private logArrival(regionId: string): void {
    const region = this.content.regions[regionId];
    if (!region) return;
    appendActivityLog(this.state, {
      kind: "lore",
      title: region.displayName,
      text: this.template(region.description),
    });
  }

  /** Resolve every milestone the player already stands past but has never had
   *  resolved. Content authored at or below a save's current progress can not
   *  be reached by the crossing path — a fully surveyed region never moves
   *  again, and canSweepAgain() is false there — so without this a playtester
   *  who finished a region before an author added its POIs silently receives
   *  none of them, flags that later content gates on included. */
  private resolveStandingMilestones(): void {
    for (const region of Object.values(this.content.regions)) {
      const progress = explorationProgress(this.state, region.id);
      if (progress <= 0) continue;
      for (const milestone of region.exploration?.milestones ?? []) {
        // Survey percentage from an older version is not proof that newly
        // introduced advanced discoveries were ever investigated. Only an
        // explicit, author-audited legacy backfill may resolve retroactively.
        if (!milestone.backfillFromSurvey || milestone.percent > progress) continue;
        this.resolveMilestone(milestone);
        if (this.state.loop.ended) return;
      }
    }
  }

  /** Idempotent by the ledger, not by the caller: both the crossing path and
   *  the standing backfill can name the same milestone, and only the first
   *  one to arrive applies its effects. */
  private resolveMilestone(milestone: ExplorationMilestone): void {
    if (milestoneResolved(this.state, milestone.id)) return;
    this.state.persistent.progress[explorationMilestoneKey(milestone.id)] = 1;
    this.toast(`Found: ${milestone.title}`);
    applyEffects(this.ctx(), milestone.effects, `milestone_${milestone.id}`);
  }

  private applyGrant(grant: Grant, depositId?: string): void {
    const loop = this.state.loop;
    switch (grant.type) {
      case "muscleMemoryReps": {
        const exactTarget = isExactPracticeRepId(grant.repId);
        const actualAmount = exactTarget
          ? clampExactPracticeGain(
              this.state,
              grant.repId,
              grant.amount,
              this.content.balance.mastery.task
            )
          : grant.amount;
        if (exactTarget && actualAmount <= 0) break;

        const before = loop.repsThisLoop[grant.repId] ?? 0;
        loop.repsThisLoop[grant.repId] = before + actualAmount;
        // Surface actual accrual in-loop (spec §11.3), without toast spam.
        if (before === 0) this.toast(`Muscle memory forming: ${grant.repId.replace(/^rep_/, "").replace(/_/g, " ")}`);
        break;
      }
      case "aptitudeXp":
        this.grantAptitudeXp(grant.school, grant.amount, grant.sourceType);
        break;
      case "resource": {
        let amount = grant.amount * yieldMultiplier(this.state, this.content, grant.resourceId);
        // Clamp AFTER the yield multiplier: sharper eyes let you clear a patch
        // in fewer trips, they don't make the patch deeper. The cap describes
        // the ground, not the gatherer.
        if (depositId && this.content.deposits[depositId]) {
          const room = depositRemaining(this.state, this.content, depositId);
          amount = Math.min(amount, room);
          loop.takenThisLoop[depositId] = (loop.takenThisLoop[depositId] ?? 0) + amount;
          if (amount <= 0) {
            this.log("Picked over — nothing left to find here this loop.");
            break;
          }
        }
        this.addResource(grant.resourceId, amount);
        break;
      }
      case "restoreHealth": {
        this.restoreHealth(grant.amount);
        break;
      }
      case "setLoopFlag":
        if (!this.content.loopStateMachines[grant.flag]) {
          loop.worldState[grant.flag] = grant.value;
        }
        break;
      case "setFlag":
        if (grant.value && !canSetKnowledgeFlag(this.state, this.content, grant.flag)) break;
        this.state.flags[grant.flag] = grant.value;
        evaluateEvents(this.ctx(), { kind: "flagSet", flag: grant.flag });
        break;
    }
  }

  private survivalNeedDisclosed(need: SurvivalNeedId): boolean {
    return need === "hydration"
      ? this.state.loop.hydrationDisclosed
      : this.state.loop.satietyDisclosed;
  }

  private survivalBatchStockText(batch: SurvivalUseEvent[]): string {
    const ids = [...new Set(batch.map((event) => event.resourceId))];
    return ids
      .map((id) => {
        const name = this.content.resources[id]?.displayName ?? id;
        const remaining = this.state.loop.resources[id] ?? D(0);
        return `${name} ×${remaining.toString()}`;
      })
      .join(", ");
  }

  private survivalBatchUsedText(batch: SurvivalUseEvent[]): string {
    const counts = new Map<string, { name: string; count: number }>();
    for (const event of batch) {
      const current = counts.get(event.resourceId);
      counts.set(event.resourceId, {
        name: event.resourceName,
        count: (current?.count ?? 0) + 1,
      });
    }
    return [...counts.values()]
      .map(({ name, count }) => `${name} ×${count}`)
      .join(", ");
  }

  /** One reconciliation batch can consume several small portions, but player
   * feedback stays one coherent event per affected need. Before disclosure it
   * reports only ordinary inventory truth; exact need values stay hidden. */
  protected reconcileRoutineSurvivalSupplies(onlyNeed?: SurvivalNeedId): SurvivalUseEvent[] {
    const events = reconcileRoutineSupplies(this.state, this.content, onlyNeed);
    for (const need of ["hydration", "satiety"] as const) {
      const batch = events.filter((event) => event.need === need);
      if (batch.length === 0) continue;

      const first = batch[0];
      const last = batch[batch.length - 1];
      const used = this.survivalBatchUsedText(batch);
      const stock = this.survivalBatchStockText(batch);
      const disclosed = this.survivalNeedDisclosed(need);
      const needName = need === "hydration" ? "Hydration" : "Satiety";
      const detail = disclosed
        ? `${needName} ${formatNeed(first.before)} → ${formatNeed(last.after)} · remaining ${stock}`
        : `remaining ${stock}`;

      appendActivityLog(this.state, {
        kind: "action",
        title: disclosed ? "Routine supply" : "Carried supply used",
        text: disclosed
          ? `Automatic · ${used} · ${detail}`
          : `${used} used · ${detail}`,
      });

      this.toast(
        disclosed
          ? `${need === "hydration" ? "Water" : "Food"} used automatically: ${used} · ${detail}`
          : `${used} used · ${detail}`
      );
    }
    return events;
  }

  /** Central resource acquisition path so routine supplies reconcile exactly
   *  after inventory arrives, regardless of whether it came from an action,
   *  event or generator. */
  private addResource(resourceId: string, amount: number): number {
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    const resource = this.content.resources[resourceId];
    if (!resource) return 0;
    const before = this.state.loop.resources[resourceId] ?? D(0);
    this.state.loop.resources[resourceId] = before.add(amount);

    const survival = resolvedSurvivalResource(resource);
    if (
      survival !== undefined &&
      survival !== null &&
      survival.need === "hydration" &&
      this.state.loop.healthDisclosed &&
      this.state.loop.resources[resourceId].gte(1)
    ) {
      this.state.loop.hydrationDisclosed = true;
    }

    if (survival !== undefined && survival !== null && survival.usePolicy === "routine") {
      this.reconcileRoutineSurvivalSupplies(survival.need);
    }
    this.discloseSurvivalFromCurrentState();
    return amount;
  }

  /** Generic zero-time manual use for routine or protected Survival supplies. */
  useSurvivalResource(resourceId: string): boolean {
    if (this.state.loop.ended || this.state.loop.health <= 0) return false;
    const event = manualUseSurvivalResource(this.state, this.content, resourceId);
    if (!event) return false;
    if (event.need === "satiety") this.lastManualFoodUse = { loop: this.state.loop };
    this.discloseSurvivalFromCurrentState();

    const disclosed = this.survivalNeedDisclosed(event.need);
    const needName = event.need === "hydration" ? "Hydration" : "Satiety";
    const remaining = this.state.loop.resources[event.resourceId] ?? D(0);
    const detail = disclosed
      ? `${needName} ${formatNeed(event.before)} → ${formatNeed(event.after)} · remaining ${event.resourceName} ×${remaining.toString()}`
      : `remaining ${event.resourceName} ×${remaining.toString()}`;

    appendActivityLog(this.state, {
      kind: "action",
      title: "Supply used",
      text: `Manual · ${event.resourceName} ×1 · ${detail}`,
    });
    this.toast(
      disclosed
        ? `${event.need === "hydration" ? "Drank" : "Ate"} ${event.resourceName}: ${detail}`
        : `Used ${event.resourceName}: ${detail}`
    );
    this.notify();
    return true;
  }

  /** Completion-only generic recovery primitive used by authored content. */
  restoreHealth(amount: number): number {
    const restored = restoreLoopHealth(this.state, amount);
    if (restored > 0) {
      this.toast(`Health restored by ${Math.round(restored * 10) / 10}.`);
      appendActivityLog(this.state, {
        kind: "action",
        title: "Recovery",
        text: `Health restored by ${Math.round(restored * 10) / 10}.`,
      });
    }
    return restored;
  }

  // ---- travel (route graph, spec §6.6) ----------------------------------------

  /** Genuine completed arrivals, not standing here at reset, cancelled
   * departures, survey percentages, or historic departure-based mastery. */
  regionVisitCount(regionId: string): number {
    const visits = this.state.persistent.progress[`travel:arrivals:${regionId}`];
    return Number.isFinite(visits) ? Math.min(FAMILIAR_TRAVEL_VISITS, Math.max(0, Math.floor(visits))) : 0;
  }

  familiarTravelTo(regionId: string): FamiliarTravelPlan | null {
    const { currentRegionId } = this.state.loop;
    if (this.regionVisitCount(currentRegionId) < FAMILIAR_TRAVEL_VISITS ||
      this.regionVisitCount(regionId) < FAMILIAR_TRAVEL_VISITS ||
      this.content.regions[currentRegionId]?.travelEdges?.some(edge => edge.toRegionId === regionId)) return null;
    const route = findKnownRoute(this.state, this.content, regionId);
    if (route.length < 2) return null;
    // Estimate without triggering world events. Once walking, re-resolve each
    // leg after its real arrival; story changes can alter the itinerary/time.
    const state: GameState = {
      ...this.state,
      loop: { ...this.state.loop, repsThisLoop: { ...this.state.loop.repsThisLoop } },
    };
    let effectiveTimeSec = 0;
    for (const to of route) {
      const from = state.loop.currentRegionId;
      const edge = this.content.regions[from].travelEdges.find(candidate => candidate.toRegionId === to)!;
      const duration = resolveTravelEdgeTime(state, this.content, edge, from).effectiveTimeSec;
      effectiveTimeSec += duration;
      state.loop.inLoopClockSec += duration;
      state.loop.currentRegionId = to;
      this.recordTravelPractice(state, from);
    }
    return { viaRegionIds: route.slice(0, -1), effectiveTimeSec };
  }

  travelTo(regionId: string): boolean {
    const loop = this.state.loop;
    if (loop.ended || loop.activeTask || this.forcedActionId()) return false;
    if (this.content.regions[loop.currentRegionId]?.travelEdges?.some(edge => edge.toRegionId === regionId)) {
      return this.startTravelLeg(regionId);
    }
    if (this.simPaused() || this.activeDialogue) return false;
    const plan = this.familiarTravelTo(regionId);
    if (!plan) return false;
    const [first, ...rest] = [...plan.viaRegionIds, regionId];
    return this.startTravelLeg(first, { originRegionId: loop.currentRegionId, remainingRegionIds: rest });
  }

  protected recordTravelPractice(_state: GameState, _fromRegionId: string): void {
    // Game-specific mastery is supplied by the Loopbound engine.
  }

  private validFamiliarTravelRest(task: ActiveTask, fromRegionId: string): boolean {
    const route = task.familiarTravel;
    if (!route || !Array.isArray(route.remainingRegionIds) || route.remainingRegionIds.length < 1 ||
      route.remainingRegionIds.length > 64 || !Object.prototype.hasOwnProperty.call(this.content.regions, route.originRegionId)) return false;
    const places = [task.id, ...route.remainingRegionIds];
    if (new Set(places).size !== places.length ||
      places.includes(route.originRegionId) ||
      this.regionVisitCount(route.originRegionId) < FAMILIAR_TRAVEL_VISITS ||
      this.regionVisitCount(places[places.length - 1]) < FAMILIAR_TRAVEL_VISITS) return false;
    return route.remainingRegionIds.every((to, i) =>
      to !== fromRegionId &&
      this.content.regions[places[i]]?.travelEdges?.some(edge => edge.toRegionId === to) &&
      regionKnown(this.state, this.content, to) && regionUnlocked(this.state, this.content, to));
  }

  private finishTravelArrival(task: ActiveTask, fromRegionId: string): void {
    const loop = this.state.loop;
    if (loop.ended || loop.currentRegionId !== task.id) return;
    const visits = this.regionVisitCount(task.id);
    if (visits < FAMILIAR_TRAVEL_VISITS) this.state.persistent.progress[`travel:arrivals:${task.id}`] = visits + 1;
    this.recordTravelPractice(this.state, fromRegionId);

    if (!task.familiarTravel) return;
    const [next, ...rest] = task.familiarTravel.remainingRegionIds;
    if (loop.activeTask || this.forcedActionId() || this.simPaused() || this.activeDialogue ||
      !this.validFamiliarTravelRest(task, task.id)) {
      this.log("Your familiar journey stops here. Choose your next leg when ready.");
      return;
    }
    this.startTravelLeg(next, rest.length > 0
      ? { originRegionId: task.familiarTravel.originRegionId, remainingRegionIds: rest }
      : undefined);
  }

  protected startTravelLeg(regionId: string, familiarTravel?: ActiveTask["familiarTravel"]): boolean {
    const loop = this.state.loop;
    const from = this.content.regions[loop.currentRegionId];
    const edge = from?.travelEdges?.find((e) => e.toRegionId === regionId);
    if (!edge || !regionUnlocked(this.state, this.content, regionId)) return false;

    this.reconcileRoutineSurvivalSupplies();
    this.discloseSurvivalFromCurrentState();

    const durationSec = resolveTravelEdgeTime(
      this.state,
      this.content,
      edge,
      loop.currentRegionId
    ).effectiveTimeSec;
    const fromRegionId = loop.currentRegionId;
    loop.activeTask = {
      kind: "travel",
      id: regionId,
      label: `Traveling to ${this.content.regions[regionId]?.displayName ?? regionId}`,
      totalLoopSec: durationSec,
      remainingLoopSec: durationSec,
      animationCategory: "travel_walk",
      ...(familiarTravel ? { familiarTravel } : {}),
    };
    evaluateEvents(this.ctx(), { kind: "travelStarted", fromRegionId, toRegionId: regionId });
    this.notify();
    return (
      !loop.ended &&
      loop.activeTask?.kind === "travel" &&
      loop.activeTask.id === regionId
    );
  }

  // ---- study -------------------------------------------------------------------

  schoolUnlocked(school: SchoolId): boolean {
    const def = this.content.schools[school];
    return !!def && allConditionsMet(this.state, this.content, def.unlockCondition);
  }

  canStudyNextTier(school: SchoolId): boolean {
    if (!this.schoolUnlocked(school)) return false;
    const level = this.state.persistent.aptitude[school]?.level ?? 0;
    const next = this.content.schools[school].tiers.find((tier) => tier.tier === level + 1);
    return !!next?.knowledgeFlag && this.state.flags[next.knowledgeFlag] === true;
  }

  schoolDiscovered(school: SchoolId): boolean {
    if (this.schoolUnlocked(school)) return true;
    const def = this.content.schools[school];
    const firstForm = def?.tiers.find((tier) => tier.tier === 1)?.knowledgeFlag;
    if (firstForm && this.state.flags[firstForm] === true) return true;
    const conditions = def?.nameKnownIf;
    return Array.isArray(conditions) && conditions.length > 0 &&
      conditions.every((condition) => condition && typeof condition.type === "string") &&
      allConditionsMet(this.state, this.content, conditions);
  }

  startStudy(school: SchoolId): boolean {
    const loop = this.state.loop;
    if (loop.ended || loop.activeTask || this.forcedActionId()) return false;
    const def = this.content.schools[school];
    if (!this.canStudyNextTier(school)) return false;
    this.reconcileRoutineSurvivalSupplies();
    this.discloseSurvivalFromCurrentState();
    loop.activeTask = {
      kind: "study",
      id: school,
      label: def.studyActionLabel,
      totalLoopSec: -1,
      remainingLoopSec: -1,
      animationCategory: school === "magitek" ? "craft_magitek" : `study_solo`,
    };
    this.notify();
    return true;
  }

  stopStudy(): void {
    if (this.state.loop.activeTask?.kind === "study") {
      this.state.loop.activeTask = null;
      this.notify();
    }
  }

  // ---- generators ---------------------------------------------------------------

  generatorCost(genId: string): { resourceId: string; amount: Decimal }[] {
    const def = this.content.generators[genId];
    const owned = this.state.loop.generators[genId]?.owned ?? 0;
    if (!def) return [];
    return def.baseCost.map((c) => ({
      resourceId: c.resourceId,
      amount: D(c.amount).mul(D(def.costGrowth).pow(owned)),
    }));
  }

  canBuyGenerator(genId: string): boolean {
    return this.generatorCost(genId).every((c) =>
      (this.state.loop.resources[c.resourceId] ?? D(0)).gte(c.amount)
    );
  }

  buyGenerator(genId: string): boolean {
    const def = this.content.generators[genId];
    if (!def || this.state.loop.ended) return false;
    const region = this.content.regions[this.state.loop.currentRegionId];
    if (!region?.generatorsAvailable.includes(genId)) return false;
    if (!allConditionsMet(this.state, this.content, def.unlock)) return false;
    if (!this.canBuyGenerator(genId)) return false;
    for (const c of this.generatorCost(genId)) {
      this.state.loop.resources[c.resourceId] = (
        this.state.loop.resources[c.resourceId] ?? D(0)
      ).sub(c.amount);
    }
    const inst = this.state.loop.generators[genId] ?? { owned: 0, boostUntilLoopSec: 0 };
    inst.owned += 1;
    this.state.loop.generators[genId] = inst;
    this.notify();
    return true;
  }

  generatorBoosted(genId: string): boolean {
    const inst = this.state.loop.generators[genId];
    return !!inst && inst.boostUntilLoopSec > this.state.loop.inLoopClockSec;
  }

  boostGenerator(genId: string): void {
    const def = this.content.generators[genId];
    const inst = this.state.loop.generators[genId];
    if (!def?.boost || !inst || inst.owned <= 0) return;
    // Enforced here, not only in the UI: re-stamping an active window was a
    // free permanent multiplier for anyone clicking at the right moment.
    if (this.generatorBoosted(genId)) return;
    inst.boostUntilLoopSec = this.state.loop.inLoopClockSec + def.boost.durationLoopSec;
    this.notify();
  }

  // ---- dialogue -------------------------------------------------------------------

  private enqueueDialogue(dialogueId: string): void {
    if (this.activeDialogue) {
      this.dialogueQueue.push(dialogueId);
      this.syncPendingDialogue();
      return;
    }
    const def = this.content.dialogues[dialogueId];
    if (!def) {
      console.warn(`[content] missing dialogue "${dialogueId}"`);
      return;
    }
    this.activeDialogue = { def, lineIndex: 0 };
    if (def.musicCue) this.currentMusicCue = def.musicCue;
    this.logDialogueLine();
    this.syncPendingDialogue();
    this.notify();
  }

  /** Mirror runtime dialogue state into LoopState so saves can restore it. */
  private syncPendingDialogue(): void {
    this.state.loop.pendingDialogue = this.activeDialogue
      ? {
          id: this.activeDialogue.def.id,
          lineIndex: this.activeDialogue.lineIndex,
          queue: [...this.dialogueQueue],
        }
      : null;
  }

  /** Text of the current line with loopVariants (§9.3) + name templating applied. */
  dialogueLineText(): string {
    const ad = this.activeDialogue;
    if (!ad) return "";
    let text = ad.def.lines[ad.lineIndex]?.text ?? "";
    for (const variant of ad.def.loopVariants ?? []) {
      if (
        variant.overrideLineIndex === ad.lineIndex &&
        allConditionsMet(this.state, this.content, [variant.condition])
      ) {
        text = variant.text;
      }
    }
    return this.template(text);
  }

  template(text: string): string {
    return text
      .replace(/\{friend\}/g, this.friendName())
      .replace(/\{loop\}/g, String(this.state.loop.loopNumber));
  }

  friendName(): string {
    return this.state.meta.protagonistGender === "girl" ? "Kestrel" : "Wren";
  }

  speakerName(speaker: string): string {
    if (speaker === "narration") return "";
    if (speaker === "player") return "You";
    if (speaker === "best_friend") return this.friendName();
    return this.content.npcs[speaker]?.name ?? speaker;
  }

  private rememberDialogueSpeaker(): void {
    const current = this.activeDialogue;
    const speaker = current?.def.lines[current.lineIndex]?.speaker;
    if (!speaker || !Object.prototype.hasOwnProperty.call(this.content.npcs, speaker)) return;
    const { currentRegionId, loopNumber } = this.state.loop;
    this.state.persistent.journal.lastSpokeWith[speaker] = { regionId: currentRegionId, loopNumber };
  }

  /** Write the line now on screen into the transcript — the dialogue overlay is
   *  a popup, and a line the player taps past is otherwise gone for the loop.
   *
   *  Called on the transition *into* a line rather than on the way out of it, so
   *  the last line of a conversation is recorded even though nothing advances
   *  past it, and a loop that ends mid-dialogue keeps what the player read. The
   *  restore path in adoptState() deliberately does not call this: the line was
   *  logged before the save, and the log is saved with the loop. */
  private logDialogueLine(): void {
    const ad = this.activeDialogue;
    const line = ad?.def.lines[ad.lineIndex];
    if (!ad || !line) return;
    this.rememberDialogueSpeaker();
    const key = `${ad.def.id}:${ad.lineIndex}`;
    if (this.loggedDialogueLines.has(key)) return;
    this.loggedDialogueLines.add(key);
    // Empty for narration — the transcript renders those as prose rather than
    // attributing three quarters of the story to a character called "narration".
    const speaker = this.speakerName(line.speaker);
    appendActivityLog(this.state, {
      kind: "dialogue",
      text: this.dialogueLineText(),
      speaker: speaker || undefined,
    });
  }

  advanceDialogue(choiceIndex?: number): void {
    const ad = this.activeDialogue;
    if (!ad) return;
    const line = ad.def.lines[ad.lineIndex];
    if (line?.choices && line.choices.length > 0) {
      const visible = line.choices.filter((c) => allConditionsMet(this.state, this.content, c.conditions));
      const choice = visible[choiceIndex ?? 0];
      if (!choice) return;
      // Before the effects, so the transcript reads as decision-then-consequence.
      appendActivityLog(this.state, {
        kind: "choice",
        text: this.template(choice.text),
        speaker: "You",
      });
      if (choice.effects) applyEffects(this.ctx(), choice.effects, ad.def.id);
    }
    if (ad.lineIndex + 1 < ad.def.lines.length && !this.state.loop.ended) {
      ad.lineIndex += 1;
      this.logDialogueLine();
      this.syncPendingDialogue();
    } else {
      this.activeDialogue = null;
      this.syncPendingDialogue();
      const next = this.dialogueQueue.shift();
      if (next) this.enqueueDialogue(next);
      else this.continueQueue();
    }
    this.notify();
  }

  // ---- loop end / reset (spec §6.1–6.2) -----------------------------------------

  endLoop(cause: LoopEndCause, headline?: string): void {
    if (this.state.loop.ended) return;
    this.state.loop.activeTask = null;
    this.state.loop.actionQueue = [];
    this.activeDialogue = null;
    this.dialogueQueue = [];
    this.state.loop.pendingDialogue = null;
    this.summary = settleLoop(this.state, this.content, cause, headline);
    this.state.pendingSummary = this.summary;
    this.currentMusicCue = `stinger_${cause}`;
    void this.save();
    this.notify();
  }

  voluntaryReset(): void {
    this.endLoop("voluntary_reset");
  }

  /** Player clicked "Begin Loop N" on the summary screen. */
  beginNextLoop(): void {
    if (!this.summary) return;
    const next = this.summary.nextLoopNumber;
    this.summary = null;
    this.state.pendingSummary = null;
    this.state.loop = createLoopState(this.state, this.content, next);
    this.onLoopStart();
    void this.save();
    this.notify();
  }

  selectGender(gender: "boy" | "girl", pacingPreset: GameState["meta"]["pacingPreset"] = "standard"): void {
    if (this.state.meta.protagonistGender) return;
    this.state.meta.protagonistGender = gender;
    this.state.meta.pacingPreset = pacingPreset === "shortClock" ? "shortClock" : "standard";
    // No action has run on the unselected character. Rebuild the initial body
    // with the chosen clock before the first loop start trigger.
    this.state.loop = createLoopState(this.state, this.content, 1);
    this.onLoopStart();
    void this.save();
    this.notify();
  }

  // ---- persistence ----------------------------------------------------------------

  private autosaveTick(realDt: number, dirty: boolean): void {
    this.sinceAutosaveSec += realDt;
    if (dirty && this.sinceAutosaveSec >= this.content.balance.autosaveIntervalRealSec) {
      this.sinceAutosaveSec = 0;
      void this.save();
    }
  }

  /** Saves are serialized through one chain. Callers all use `void save()`, and
   *  two overlapping IndexedDB transactions are not guaranteed to commit in the
   *  order they were opened — an autosave racing a pagehide save could persist
   *  the older snapshot and lose a settled loop. */
  save(): Promise<void> {
    if (!this.adapter || !this.state) return Promise.resolve();
    if (this.pendingSaveWipe) return this.saveChain;
    this.state.meta.lastSeenAt = Date.now();
    const payload = serializeGameState(this.state);
    this.saveChain = this.saveChain
      .then(() => this.adapter?.save(SAVE_KEY, payload))
      .then(
        () => undefined,
        (err) => {
          console.error("[save] failed", err);
        }
      );
    return this.saveChain;
  }

  exportSave(): string {
    return btoa(unescape(encodeURIComponent(serializeGameState(this.state))));
  }

  importSave(blob: string): boolean {
    try {
      const json = decodeURIComponent(escape(atob(blob.trim())));
      // adoptState resolves summary-screen exports (loop.ended) and restores
      // any open dialogue — without it, an ended-loop import soft-locks.
      this.adoptState(deserializeGameState(json), { offline: false });
      void this.save();
      this.notify();
      return true;
    } catch (err) {
      console.error("[save] import failed", err);
      return false;
    }
  }

  wipeSave(): Promise<boolean> {
    if (this.pendingSaveWipe) return this.pendingSaveWipe;
    const wipe = this.saveChain.then(async () => {
      try {
        await this.adapter?.clear(SAVE_KEY);
      } catch (error) {
        console.error("[save] wipe failed", error);
        return false;
      }
      this.state = this.freshState();
      this.summary = null;
      this.activeDialogue = null;
      this.dialogueQueue = [];
      this.notify();
      return true;
    }).finally(() => {
      this.pendingSaveWipe = null;
    });
    this.pendingSaveWipe = wipe;
    this.saveChain = wipe.then(() => undefined);
    return wipe;
  }

  // ---- offline progress (spec §7.6) --------------------------------------------

  /** Fast-forward pass on load for safe activity, capped.
   *  Task completions / events fire naturally on the first live tick. */
  applyOfflineProgress(): void {
    const now = Date.now();
    const awayRealSec = Math.max(0, (now - this.state.meta.lastSeenAt) / 1000);
    // A non-finite lastSeenAt (hand-edited or clipped save) used to slip past
    // this guard as NaN and poison the doom clock, which then never expired.
    if (!Number.isFinite(awayRealSec)) {
      this.state.meta.lastSeenAt = now;
      return;
    }
    if (awayRealSec < 10) return;
    if (!this.state.meta.protagonistGender || this.state.loop.ended || this.summary) return;
    // A sim-pausing dialogue was open when the player left — live play would
    // not have advanced the clock, so offline must not either.
    const pending = this.state.loop.pendingDialogue;
    const task = this.state.loop.activeTask;
    if (this.confirmationPending || (pending && this.content.dialogues[pending.id]?.pausesSim) ||
      Number.isFinite(this.magicPracticeBoundaryLeftSec(task))) {
      this.state.meta.lastSeenAt = now;
      return;
    }

    const capped = Math.min(awayRealSec, this.content.balance.offlineCapRealSec);
    let loopDt = capped * this.content.balance.timeScale;

    // Never simulate past the doom clock. Local scheduled encounter boundaries
    // also stop offline fast-forward so work/resources cannot accrue beyond an
    // interruption the live simulation would already have enforced.
    const doomLeft =
      this.state.loop.doomClock.totalDurationSec - this.state.loop.doomClock.elapsedSec;
    const scheduledLeft = secondsUntilNextScheduledBoundary(this.state, this.content);
    const reachesScheduledBoundary = Number.isFinite(scheduledLeft) && scheduledLeft <= loopDt + 1e-6;
    loopDt = Math.min(loopDt, doomLeft, scheduledLeft);
    if (loopDt <= 0) {
      if (reachesScheduledBoundary) this.settleDuePhysicalBoundaries();
      return;
    }

    this.state.loop.doomClock.elapsedSec += loopDt;
    this.state.loop.inLoopClockSec += loopDt;

    if (task && task.kind !== "study") {
      const livedTaskSec = Math.min(Math.max(0, task.remainingLoopSec), loopDt);
      task.remainingLoopSec -= livedTaskSec; // completion handled by first live tick
      if (task.kind === "action") this.accruePersistentWork(task, livedTaskSec);
    }
    this.tickGenerators(loopDt);
    if (reachesScheduledBoundary) this.settleDuePhysicalBoundaries();
    this.state.meta.lastSeenAt = now;
    this.offlineReport = { awayRealSec: capped, loopSecAdvanced: loopDt };
  }

  dismissOfflineReport(): void {
    this.offlineReport = null;
    this.notify();
  }
}
