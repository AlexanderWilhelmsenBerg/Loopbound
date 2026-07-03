import { D, Decimal } from "./num";
import type {
  ActionDef,
  ActionMethod,
  ContentIndex,
  Dialogue,
  Grant,
  XpSourceType,
} from "../model/content";
import type {
  GameState,
  LoopEndCause,
  LoopSummary,
  SchoolId,
} from "../model/types";
import { emptyPersistent } from "../model/types";
import { allConditionsMet } from "./conditions";
import { applyEffects, evaluateEvents, type EffectContext } from "./EventEngine";
import { createLoopState, regionUnlocked, settleLoop, xpForNextLevel } from "./LoopManager";
import {
  effectiveMethodTimeSec,
  effectiveTravelTimeSec,
  xpMultiplier,
  yieldMultiplier,
} from "./modifiers";
import { deserializeGameState, SAVE_VERSION, serializeGameState } from "./serialize";
import type { SaveAdapter } from "../platform/saveAdapter";

const SAVE_KEY = "loopbound-save-v1";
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

/** The single game engine instance. Mutates `state` in place on the game
 *  clock; UI subscribes via `subscribe` + `rev` (useSyncExternalStore). */
export class Game {
  state!: GameState;
  content: ContentIndex;
  summary: LoopSummary | null = null;
  activeDialogue: ActiveDialogue | null = null;
  dialogueQueue: string[] = [];
  toasts: Toast[] = [];
  offlineReport: OfflineReport | null = null;
  currentMusicCue = "";
  rev = 0;

  private adapter: SaveAdapter | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastTickReal = 0;
  private sinceAutosaveSec = 0;
  private toastSeq = 0;
  private listeners = new Set<() => void>();

  constructor(content: ContentIndex) {
    this.content = content;
  }

  // ---- boot ----------------------------------------------------------------

  async init(adapter: SaveAdapter): Promise<void> {
    this.adapter = adapter;
    const raw = await adapter.load(SAVE_KEY).catch(() => null);
    if (raw) {
      try {
        this.adoptState(deserializeGameState(raw), { offline: true });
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
   *  choice-gated effects like unlockAction/endLoop are never lost). */
  private adoptState(state: GameState, opts: { offline: boolean }): void {
    this.state = state;
    this.summary = null;
    this.activeDialogue = null;
    this.dialogueQueue = [];

    if (state.loop.ended) {
      state.loop = createLoopState(state, this.content, state.loop.loopNumber + 1);
      evaluateEvents(this.ctx(), { kind: "loopStart" });
      state.meta.lastSeenAt = Date.now(); // fresh loop starts now — no offline charge
    } else if (opts.offline) {
      this.applyOfflineProgress();
    }

    const pending = state.loop.pendingDialogue;
    if (pending && !this.activeDialogue) {
      const def = this.content.dialogues[pending.id];
      if (def) {
        this.activeDialogue = { def, lineIndex: Math.min(pending.lineIndex, def.lines.length - 1) };
        this.dialogueQueue = pending.queue.filter((id) => this.content.dialogues[id]);
      } else {
        state.loop.pendingDialogue = null;
      }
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
      },
      persistent: emptyPersistent(),
      flags: {},
      loop: null as never,
      settings: {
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

  private ctx(): EffectContext {
    return {
      state: this.state,
      content: this.content,
      showDialogue: (id) => this.enqueueDialogue(id),
      endLoop: (cause, headline) => this.endLoop(cause, headline),
      grantAptitudeXp: (school, amount, sourceType) =>
        this.grantAptitudeXp(school, amount, sourceType),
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
    const realDt = Math.min(2, Math.max(0, (now - this.lastTickReal) / 1000));
    this.lastTickReal = now;
    this.state.meta.lastSeenAt = now;

    if (this.simPaused()) {
      this.autosaveTick(realDt, false);
      return;
    }

    this.state.meta.totalPlaytimeSec += realDt;
    const loopDt = realDt * this.content.balance.timeScale;
    try {
      this.advanceLoop(loopDt);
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

  simPaused(): boolean {
    if (!this.state.meta.protagonistGender) return true; // character select
    if (this.summary) return true; // loop-summary prestige screen
    if (this.state.loop.ended) return true;
    if (this.activeDialogue && this.activeDialogue.def.pausesSim) return true;
    return false;
  }

  /** Advance the in-loop simulation by `loopDt` in-loop seconds. */
  advanceLoop(loopDt: number): void {
    const loop = this.state.loop;

    // Doom clock — the fixed, non-negotiable deadline (spec §6.3).
    loop.doomClock.elapsedSec += loopDt;
    loop.inLoopClockSec += loopDt;
    if (loop.doomClock.elapsedSec >= loop.doomClock.totalDurationSec) {
      loop.doomClock.elapsedSec = loop.doomClock.totalDurationSec;
      this.endLoop("doom_clock_expired", "Dusk, day 2. Far away, the ritual completes.");
      return;
    }

    // Active task (action / travel), or open-ended study session.
    const task = loop.activeTask;
    if (task) {
      if (task.kind === "study") {
        this.accrueStudy(task.id as SchoolId, loopDt);
      } else {
        task.remainingLoopSec -= loopDt;
        if (task.remainingLoopSec <= 0) {
          loop.activeTask = null;
          this.completeTask(task.kind, task.id, task.methodId);
        }
      }
    }
    if (this.state.loop.ended) return;

    this.tickGenerators(loopDt);

    // Tick-driven triggers: nested deadlines, resource thresholds, aptitude gates.
    evaluateEvents(this.ctx(), { kind: "tick" });
  }

  private tickGenerators(loopDt: number): void {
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
        loop.resources[out.resourceId] = (loop.resources[out.resourceId] ?? D(0)).add(amount);
      }
    }
  }

  private accrueStudy(school: SchoolId, loopDt: number): void {
    const def = this.content.schools[school];
    if (!def) return;
    const apt = this.state.persistent.aptitude[school];
    apt.studyTimeInvestedSec += loopDt;
    const amount = def.studyXpPerLoopSec * loopDt;
    this.grantAptitudeXp(school, amount, "dedicatedStudy", true);
  }

  /** All aptitude XP flows through here: sourceType multipliers (§7.7) and
   *  level-ups with their content triggers. */
  grantAptitudeXp(school: SchoolId, amount: number, sourceType: XpSourceType, quiet = false): void {
    const mult =
      (this.content.balance.xpSourceMultipliers[sourceType] ?? 1) *
      xpMultiplier(this.state, this.content, school);
    const gained = D(amount).mul(mult);
    const apt = this.state.persistent.aptitude[school];
    apt.xp = apt.xp.add(gained);
    this.state.loop.xpGainedThisLoop[school] =
      this.state.loop.xpGainedThisLoop[school].add(gained);

    let leveled = false;
    let next = xpForNextLevel(apt.level, this.content);
    while (apt.xp.gte(next)) {
      apt.xp = apt.xp.sub(next);
      apt.level += 1;
      leveled = true;
      const name = this.content.schools[school]?.displayName ?? school;
      this.toast(`${name} reached tier ${apt.level}!`);
      this.state.loop.notable.push(`${name} tier ${apt.level}`);
      next = xpForNextLevel(apt.level, this.content);
    }
    if (!quiet && !leveled && sourceType !== "dedicatedStudy") {
      this.log(`+${gained.toFixed(0)} ${school} aptitude (${sourceType})`);
    }
    if (leveled) evaluateEvents(this.ctx(), { kind: "tick" });
  }

  log(text: string): void {
    const loop = this.state.loop;
    loop.log.push({ atLoopSec: loop.inLoopClockSec, text });
    if (loop.log.length > 120) loop.log.splice(0, loop.log.length - 120);
  }

  // ---- actions ---------------------------------------------------------------

  /** Actions visible in the current region right now (spec §7.7 availability). */
  visibleActions(): ActionDef[] {
    const loop = this.state.loop;
    return Object.values(this.content.actions).filter((a) => {
      if (a.regionId !== loop.currentRegionId) return false;
      if (a.hidden && !loop.unlockedActions.includes(a.id)) return false;
      if (!allConditionsMet(this.state, a.visibleIf)) return false;
      return true;
    });
  }

  actionDoneThisLoop(actionId: string): boolean {
    return this.state.loop.worldState[`done_${actionId}`] === true;
  }

  methodAvailable(method: ActionMethod): boolean {
    return allConditionsMet(this.state, method.requirements);
  }

  canAffordMethod(method: ActionMethod): boolean {
    for (const cost of method.costs ?? []) {
      const have = this.state.loop.resources[cost.resourceId] ?? D(0);
      if (have.lt(cost.amount)) return false;
    }
    return true;
  }

  performAction(actionId: string, methodId?: string): boolean {
    const loop = this.state.loop;
    if (loop.ended || loop.activeTask) return false;
    const action = this.content.actions[actionId];
    if (!action || action.regionId !== loop.currentRegionId) return false;
    if (action.repeatable === false && this.actionDoneThisLoop(actionId)) return false;
    if (action.hidden && !loop.unlockedActions.includes(actionId)) return false;
    if (!allConditionsMet(this.state, action.visibleIf)) return false;

    const methods = action.methods.filter((m) => this.methodAvailable(m));
    const method = methodId ? methods.find((m) => m.id === methodId) : methods[0];
    if (!method || !this.canAffordMethod(method)) return false;

    for (const cost of method.costs ?? []) {
      loop.resources[cost.resourceId] = (loop.resources[cost.resourceId] ?? D(0)).sub(cost.amount);
    }

    const durationSec = effectiveMethodTimeSec(this.state, this.content, method);
    loop.activeTask = {
      kind: "action",
      id: actionId,
      methodId: method.id,
      label: action.displayName,
      totalLoopSec: durationSec,
      remainingLoopSec: durationSec,
      animationCategory: method.animationCategory,
    };
    this.notify();
    return true;
  }

  cancelTask(): void {
    // No refunds — abandoning work costs what it cost (deliberate).
    this.state.loop.activeTask = null;
    this.notify();
  }

  private completeTask(kind: "action" | "travel", id: string, methodId?: string): void {
    if (kind === "travel") {
      this.state.loop.currentRegionId = id;
      const region = this.content.regions[id];
      this.log(`Arrived: ${region?.displayName ?? id}`);
      if (region?.musicCue) this.currentMusicCue = region.musicCue;
      evaluateEvents(this.ctx(), { kind: "location", regionId: id });
      return;
    }

    const action = this.content.actions[id];
    const method = action?.methods.find((m) => m.id === methodId) ?? action?.methods[0];
    if (!action || !method) return;

    if (action.repeatable === false) {
      this.state.loop.worldState[`done_${id}`] = true;
    }
    if (method.onceSolvedFlag && this.state.flags[method.onceSolvedFlag] !== true) {
      this.state.flags[method.onceSolvedFlag] = true;
      this.toast("Solved — this will be trivial in every future loop.");
    }
    for (const grant of method.grants ?? []) {
      this.applyGrant(grant);
    }
    evaluateEvents(this.ctx(), { kind: "actionPerformed", actionId: id });
  }

  private applyGrant(grant: Grant): void {
    const loop = this.state.loop;
    switch (grant.type) {
      case "muscleMemoryReps": {
        const before = loop.repsThisLoop[grant.repId] ?? 0;
        loop.repsThisLoop[grant.repId] = before + grant.amount;
        // Surface accrual in-loop (spec §11.3), without toast spam.
        if (before === 0) this.toast(`Muscle memory forming: ${grant.repId.replace(/^rep_/, "").replace(/_/g, " ")}`);
        break;
      }
      case "aptitudeXp":
        this.grantAptitudeXp(grant.school, grant.amount, grant.sourceType);
        break;
      case "resource": {
        const amount = grant.amount * yieldMultiplier(this.state, this.content, grant.resourceId);
        loop.resources[grant.resourceId] = (loop.resources[grant.resourceId] ?? D(0)).add(amount);
        break;
      }
      case "setLoopFlag":
        loop.worldState[grant.flag] = grant.value;
        break;
      case "setFlag":
        this.state.flags[grant.flag] = grant.value;
        evaluateEvents(this.ctx(), { kind: "flagSet", flag: grant.flag });
        break;
    }
  }

  // ---- travel (route graph, spec §6.6) ----------------------------------------

  travelTo(regionId: string): boolean {
    const loop = this.state.loop;
    if (loop.ended || loop.activeTask) return false;
    const from = this.content.regions[loop.currentRegionId];
    const edge = from?.travelEdges.find((e) => e.toRegionId === regionId);
    if (!edge || !regionUnlocked(this.state, this.content, regionId)) return false;

    const durationSec = effectiveTravelTimeSec(this.state, this.content, edge.baseTimeCostSec);
    loop.activeTask = {
      kind: "travel",
      id: regionId,
      label: `Traveling to ${this.content.regions[regionId]?.displayName ?? regionId}`,
      totalLoopSec: durationSec,
      remainingLoopSec: durationSec,
      animationCategory: "travel_walk",
    };
    this.notify();
    return true;
  }

  // ---- study -------------------------------------------------------------------

  schoolUnlocked(school: SchoolId): boolean {
    const def = this.content.schools[school];
    return !!def && allConditionsMet(this.state, def.unlockCondition);
  }

  startStudy(school: SchoolId): boolean {
    const loop = this.state.loop;
    if (loop.ended || loop.activeTask) return false;
    const def = this.content.schools[school];
    if (!def || !this.schoolUnlocked(school)) return false;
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
    if (!allConditionsMet(this.state, def.unlock)) return false;
    if (!this.canBuyGenerator(genId)) return false;
    for (const c of this.generatorCost(genId)) {
      this.state.loop.resources[c.resourceId] = this.state.loop.resources[c.resourceId].sub(
        c.amount
      );
    }
    const inst = this.state.loop.generators[genId] ?? { owned: 0, boostUntilLoopSec: 0 };
    inst.owned += 1;
    this.state.loop.generators[genId] = inst;
    this.notify();
    return true;
  }

  boostGenerator(genId: string): void {
    const def = this.content.generators[genId];
    const inst = this.state.loop.generators[genId];
    if (!def?.boost || !inst || inst.owned <= 0) return;
    inst.boostUntilLoopSec = this.state.loop.inLoopClockSec + def.boost.durationLoopSec;
    this.notify();
  }

  // ---- muscle-memory tree ----------------------------------------------------------

  upgradeCost(upgradeId: string): Decimal {
    const def = this.content.muscleMemoryUpgrades[upgradeId];
    const level = this.state.persistent.muscleMemory.upgrades[upgradeId] ?? 0;
    if (!def) return D(0);
    return D(def.baseCost).mul(D(def.costGrowth).pow(level));
  }

  canBuyUpgrade(upgradeId: string): boolean {
    const def = this.content.muscleMemoryUpgrades[upgradeId];
    if (!def) return false;
    const level = this.state.persistent.muscleMemory.upgrades[upgradeId] ?? 0;
    if (level >= def.maxLevel) return false;
    for (const req of def.requires ?? []) {
      if ((this.state.persistent.muscleMemory.upgrades[req.upgradeId] ?? 0) < req.level) {
        return false;
      }
    }
    return this.state.persistent.muscleMemory.points.gte(this.upgradeCost(upgradeId));
  }

  buyUpgrade(upgradeId: string): boolean {
    if (!this.canBuyUpgrade(upgradeId)) return false;
    const mm = this.state.persistent.muscleMemory;
    mm.points = mm.points.sub(this.upgradeCost(upgradeId));
    mm.upgrades[upgradeId] = (mm.upgrades[upgradeId] ?? 0) + 1;
    this.notify();
    return true;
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
        allConditionsMet(this.state, [variant.condition])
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

  advanceDialogue(choiceIndex?: number): void {
    const ad = this.activeDialogue;
    if (!ad) return;
    const line = ad.def.lines[ad.lineIndex];
    if (line?.choices && line.choices.length > 0) {
      const visible = line.choices.filter((c) => allConditionsMet(this.state, c.conditions));
      const choice = visible[choiceIndex ?? 0];
      if (!choice) return;
      if (choice.effects) applyEffects(this.ctx(), choice.effects, ad.def.id);
    }
    if (ad.lineIndex + 1 < ad.def.lines.length && !this.state.loop.ended) {
      ad.lineIndex += 1;
      this.syncPendingDialogue();
    } else {
      this.activeDialogue = null;
      this.syncPendingDialogue();
      const next = this.dialogueQueue.shift();
      if (next) this.enqueueDialogue(next);
    }
    this.notify();
  }

  // ---- loop end / reset (spec §6.1–6.2) -----------------------------------------

  endLoop(cause: LoopEndCause, headline?: string): void {
    if (this.state.loop.ended) return;
    this.state.loop.activeTask = null;
    this.activeDialogue = null;
    this.dialogueQueue = [];
    this.state.loop.pendingDialogue = null;
    this.summary = settleLoop(this.state, this.content, cause, headline);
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
    this.state.loop = createLoopState(this.state, this.content, next);
    evaluateEvents(this.ctx(), { kind: "loopStart" });
    void this.save();
    this.notify();
  }

  selectGender(gender: "boy" | "girl"): void {
    if (this.state.meta.protagonistGender) return;
    this.state.meta.protagonistGender = gender;
    evaluateEvents(this.ctx(), { kind: "loopStart" });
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

  async save(): Promise<void> {
    if (!this.adapter || !this.state) return;
    this.state.meta.lastSeenAt = Date.now();
    try {
      await this.adapter.save(SAVE_KEY, serializeGameState(this.state));
    } catch (err) {
      console.error("[save] failed", err);
    }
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

  async wipeSave(): Promise<void> {
    await this.adapter?.clear(SAVE_KEY);
    this.state = this.freshState();
    this.summary = null;
    this.activeDialogue = null;
    this.dialogueQueue = [];
    this.notify();
  }

  // ---- offline progress (spec §7.6) --------------------------------------------

  /** Fast-forward pass on load: analytic generator output + study XP, capped.
   *  Task completions / events fire naturally on the first live tick. */
  applyOfflineProgress(): void {
    const now = Date.now();
    const awayRealSec = Math.max(0, (now - this.state.meta.lastSeenAt) / 1000);
    if (awayRealSec < 10) return;
    if (!this.state.meta.protagonistGender || this.state.loop.ended || this.summary) return;
    // A sim-pausing dialogue was open when the player left — live play would
    // not have advanced the clock, so offline must not either.
    const pending = this.state.loop.pendingDialogue;
    if (pending && this.content.dialogues[pending.id]?.pausesSim) {
      this.state.meta.lastSeenAt = now;
      return;
    }

    const capped = Math.min(awayRealSec, this.content.balance.offlineCapRealSec);
    let loopDt = capped * this.content.balance.timeScale;

    // Never simulate past the doom clock; the first tick fires the loop end.
    const doomLeft =
      this.state.loop.doomClock.totalDurationSec - this.state.loop.doomClock.elapsedSec;
    loopDt = Math.min(loopDt, doomLeft);
    if (loopDt <= 0) return;

    this.state.loop.doomClock.elapsedSec += loopDt;
    this.state.loop.inLoopClockSec += loopDt;

    const task = this.state.loop.activeTask;
    if (task) {
      if (task.kind === "study") {
        this.accrueStudy(task.id as SchoolId, loopDt);
      } else {
        task.remainingLoopSec -= loopDt; // completion handled by first live tick
      }
    }
    this.tickGenerators(loopDt);
    this.state.meta.lastSeenAt = now;
    this.offlineReport = { awayRealSec: capped, loopSecAdvanced: loopDt };
  }

  dismissOfflineReport(): void {
    this.offlineReport = null;
    this.notify();
  }
}
