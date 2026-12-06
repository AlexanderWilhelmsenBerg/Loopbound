import { BANDIT_RAID_ACTION, campWatchForecast } from "../../engine/campWatch";
import { MagicSensation } from "./MagicSensation";
import { FieldLeads } from "./FieldLeads";
import { LocationRoutine } from "./LocationRoutine";
import { BellhollowMap } from "../maps/BellhollowMap";
import { useEffect, useState } from "react";
import { game, useGameRev } from "../gameInstance";
import { regionKnown, regionUnlocked } from "../../engine/LoopManager";
import { orchardAfterTheRaid, trackingPracticeLead } from "../worldIntel";
import { fmt, fmtLoopTime, D } from "../../engine/num";
import {
  actionMasteryBreakdown,
  actionProgressionBreakdown,
  resolveTravelEdgeTime,
  actionSpeedMultiplier,
  depositCap,
  depositRemaining,
  effectiveActionTimeSec,
  explorationProgress,
  persistentWorkProgress,
  explorationTierHint,
  explorationVisible,
  generatorLearned,
  revealedMilestones,
  searchesThisLoop,
  takenThisLoop,
} from "../../engine/modifiers";
import { allConditionsMet } from "../../engine/conditions";
import {
  resolveCompletionDeadlineFeasibility,
  safeDeadlineTimestampText,
} from "../../engine/deadlines";
import { isSkillKnown } from "../../engine/skills";
import { formatHealth } from "../../engine/health";
import {
  resolveActionSemantics,
  type ActionDef,
  type ActionMethod,
  type GeneratorDef,
} from "../../model/content";
import type { LogEntry, LogEntryKind } from "../../model/types";

export function WorldView() {
  useGameRev();

  return (
    <div className="view">
      <ChaseContinuation />
      <StoryLog />

      <BellhollowMap />
      <RegionKnowledge />
      <FieldLeads hereOnly />

      <div className="card">
        <div className="world-action-heading">
          <h3>Actions</h3>
          <LocationRoutine />
        </div>
        <MagicSensation />
        <DepositChips />
        <CompoundActionList />
        <ActionList />
      </div>

      <Generators />
    </div>
  );
}

// A forward prompt for the linear prologue only. The map remains available
// for other routes; the existing region gates and travel engine still decide.
const chaseForward: Partial<Record<string, string>> = {
  orchard_row: "orchard_gate",
  orchard_gate: "briar_lane",
  briar_lane: "creek_ford",
  creek_ford: "fallen_oak",
  fallen_oak: "amulet_hollow",
};

function ChaseContinuation() {
  const g = game();
  const { loop } = g.state;
  if (g.state.flags.wore_amulet_once || !loop.worldState.chase_started || loop.ended || g.forcedAction()) return null;
  const current = g.content.regions[loop.currentRegionId];
  const nextId = chaseForward[loop.currentRegionId];
  if (!nextId || !regionKnown(g.state, g.content, nextId) || !regionUnlocked(g.state, g.content, nextId)) return null;
  const next = g.content.regions[nextId];
  const edge = current?.travelEdges.find((entry) => entry.toRegionId === nextId);
  if (!edge || !next) return null;
  const time = resolveTravelEdgeTime(g.state, g.content, edge, loop.currentRegionId).effectiveTimeSec;
  return (
    <section className="card route-execute" aria-label="Follow the trail">
      <h3>On the trail</h3>
      <p className="dim">{g.template(orchardAfterTheRaid(g, current.id) ?? current.description)}</p>
      <button className="primary" type="button" disabled={loop.activeTask !== null} onClick={() => g.travelTo(nextId)}>
        Follow the trail to {next.displayName} · {fmtLoopTime(time)}
      </button>
    </section>
  );
}

/** The two halves of LogEntryKind. The transcript is the story first: promoting
 *  it to the top of World without this split would file "Foraged herbs" beside
 *  the kidnapping. Everything else — including old entries with no kind — is
 *  bookkeeping, and waits behind the toggle. */
const NARRATIVE_KINDS = new Set<LogEntryKind>(["story", "dialogue", "choice", "lore", "journal"]);

function isNarrative(entry: LogEntry): boolean {
  return NARRATIVE_KINDS.has(entry.kind ?? "system");
}

/** How much of the transcript the card shows at rest.
 *
 *  Story leads World, so what is left for Actions is whatever this card does
 *  not take. Measured against a 17a6fcc worktree: one entry keeps the top of
 *  the first action button inside the scroll area at 880x600 and 900x800, both
 *  freshly out of the prologue and after play; two entries push it out again
 *  at 880x600.
 *
 *  At 400x700 no count works. The scroll area is 552px once the topbar wraps —
 *  which it does the moment the doom clock ticks from "2d 0h" to "1d 23h", one
 *  character wider — the card's own chrome is 106px of that, and a single
 *  phone-width entry is 99px more.
 *
 *  Not zero, and not a tunable that can reach zero: `slice(-0)` returns the
 *  whole array, which would quietly show everything. */
const COLLAPSED_ENTRIES = 1;

/** The loop's transcript, and the first thing on the screen. The dialogue
 *  overlay is a popup: without this card a line tapped past is gone for the
 *  loop, and the best writing in the game is the part players see least. */
function StoryLog() {
  const g = game();
  // Both reset every loop, and neither is persisted: the card should open the
  // same way each time rather than remembering a choice made three loops ago.
  const [expanded, setExpanded] = useState(false);
  const [showActivity, setShowActivity] = useState(false);

  const log = g.state.loop.log;
  // Carry each entry's index in the full log. It is the only stable identity a
  // LogEntry has, and a stable key is what stops the collapsed live region
  // re-announcing all three lines every time a fourth arrives.
  const indexed = log.map((entry, at) => ({ entry, at }));
  const narrative = indexed.filter(({ entry }) => isNarrative(entry));
  const activityCount = log.length - narrative.length;

  // Activity is a detail of the full transcript, not a third view: three slots
  // spent on "Foraged herbs" is exactly what the split exists to prevent, so
  // the activity toggle only exists once the player has asked to read.
  const pool = expanded && showActivity ? indexed : narrative;
  const shown = [...(expanded ? pool : pool.slice(-COLLAPSED_ENTRIES))].reverse();
  const unshown = narrative.length - Math.min(narrative.length, COLLAPSED_ENTRIES);
  const canExpand = unshown > 0 || activityCount > 0;

  const list =
    shown.length > 0 ? (
      shown.map(({ entry, at }) => <LogRow key={at} entry={entry} />)
    ) : (
      <div className="dim">
        {log.length === 0 ? "Nothing has happened yet." : "Nothing has happened yet this loop worth telling."}
      </div>
    );

  return (
    <div className="card">
      <h3 style={{ marginBottom: 8 }}>Story</h3>
      {expanded ? (
        <div className="rich-log" id="story-log" role="region" aria-label="Full transcript this loop">
          {list}
        </div>
      ) : (
        <div className="rich-log rich-log-recent" id="story-log" aria-live="polite">
          {list}
        </div>
      )}

      {canExpand && (
        <div className="log-controls">
          <button
            className="small"
            aria-expanded={expanded}
            aria-controls="story-log"
            onClick={() => setExpanded((on) => !on)}
          >
            {expanded
              ? "Show less"
              : unshown > 0
                ? `Read the full transcript (${unshown} more)`
                : "Read the full transcript"}
          </button>
          {expanded && activityCount > 0 && (
            <button className="small" aria-pressed={showActivity} onClick={() => setShowActivity((on) => !on)}>
              {showActivity ? "Hide activity" : `Show activity (${activityCount})`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function LogRow({ entry }: { entry: LogEntry }) {
  const g = game();
  const kind = entry.kind ?? "system";
  const spoken = kind === "dialogue" || kind === "choice";
  const narration = kind === "dialogue" && !entry.speaker;

  return (
    <div
      className={`log-entry log-${kind}${narration ? " log-narration" : ""}${isNarrative(entry) ? "" : " log-activity"}`}
    >
      <div className="log-meta">
        <span className="at">{safeDeadlineTimestampText(g.state, g.content, entry.atLoopSec, fmtLoopTime)}</span>
        {entry.kind && !spoken && <span className="log-kind">{entry.kind}</span>}
        {entry.title && <strong>{g.template(entry.title)}</strong>}
        {entry.speaker && spoken && <span className="log-speaker">{g.speakerName(entry.speaker)}</span>}
      </div>
      <div className="log-text">{g.template(entry.text)}</div>
    </div>
  );
}

const GROUP_ORDER = ["Explore", "Search", "Gather", "Other"] as const;

function actionGroup(action: ActionDef): string {
  if (action.actionKind === "explore") return "Explore";
  if (action.actionKind === "search") return "Search";
  if (action.actionKind === "gather") return "Gather";
  return "Other";
}

function RegionKnowledge() {
  const g = game();
  const region = g.content.regions[g.state.loop.currentRegionId];
  if (!region?.exploration) return null;
  if (!explorationVisible(g.state, g.content, region.id)) return null;

  const progress = explorationProgress(g.state, region.id);
  const found = revealedMilestones(g.state, g.content, region.id).filter((m) => m.percent < 100);
  const hint = explorationTierHint(g.state, g.content, region.id);
  const surveyed = progress >= 100;
  const surveyedPercent = Math.floor(progress);
  const trackingLead = region.id === "amulet_hollow" && !isSkillKnown(g.state, "tracking")
    ? trackingPracticeLead(g)
    : null;

  return (
    <div className="card region-knowledge">
      <h3>
        {g.template(region.displayName)}{" "}
        <span className="survey-pct">{surveyedPercent}% permanently surveyed</span>
      </h3>

      <div
        className="survey-bar"
        role="img"
        aria-label={`${surveyedPercent} percent permanently surveyed in ${region.displayName}`}
      >
        <div className="fill" style={{ width: `${progress}%` }} />
        {found.map((milestone) => (
          <span key={milestone.id} className="survey-notch" style={{ left: `${milestone.percent}%` }} />
        ))}
      </div>

      {trackingLead && <p className="dim">{trackingLead}</p>}

      <div className="poi-chips">
        {found.map((milestone) => {
          // This landmark is already reachable. Its requirement is about
          // reading a trail, not unlocking the place where you can practice.
          const isUnfollowedDeerTrail = milestone.id === "poi_hollow_game_trail" &&
            g.state.flags.tracked_first_animal !== true;
          const locked =
            !!milestone.requires &&
            (!milestone.requiresClearedBy || g.state.flags[milestone.requiresClearedBy] !== true);
          return (
            <span
              key={milestone.id}
              className={locked && !isUnfollowedDeerTrail ? "poi-chip locked" : "poi-chip"}
            >
              <span aria-hidden="true">{locked && !isUnfollowedDeerTrail ? "🔒" : "◈"}</span>
              <span>
                <strong>{g.template(milestone.title)}</strong>
                <span className="poi-hint"> — {g.template(milestone.hint)}</span>
                {isUnfollowedDeerTrail
                  ? <span className="dim"> — found, not yet followed. Start by comparing the prints at the seep.</span>
                  : locked && <span className="dim"> — needs {milestone.requires}</span>}
              </span>
            </span>
          );
        })}
        {surveyed ? (
          <span className="poi-chip surveyed">
            <span aria-hidden="true">✓</span> surveyed
          </span>
        ) : (
          <span className="poi-chip unwalked">
            <span aria-hidden="true">+</span> unwalked ground
          </span>
        )}
      </div>

      {hint && <div className="hint survey-hint">{g.template(hint)}</div>}
    </div>
  );
}

function ActionList() {
  const g = game();
  const actions = g.visibleActions();
  if (actions.length === 0) {
    return <div className="dim">Nothing to do here right now. Check Routes, or use what you have learned elsewhere.</div>;
  }

  const grouped = new Map<string, ActionDef[]>();
  for (const a of actions) {
    const key = actionGroup(a);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(a);
  }
  const showHeadings = grouped.size > 1;

  return (
    <>
      {GROUP_ORDER.filter((k) => grouped.has(k)).map((key) => (
        <div key={key}>
          {showHeadings && <div className="action-group">{key}</div>}
          {grouped.get(key)!.map((a) => (
            <ActionRow key={a.id} action={a} />
          ))}
        </div>
      ))}
    </>
  );
}

function CompoundActionList() {
  const g = game();
  const actions = g.availableCompoundActions();
  if (!actions.length) return null;
  return (
    <section aria-label="Learned sequences">
      {actions.map(action => (
        <div className="action-row" key={action.id}>
          <strong>Learned sequence</strong>
          <div className="action-desc">{action.description}</div>
          <div className="hint">
            {g.template(action.preparationLabel)} · {fmtLoopTime(action.preparationSec)}.
            {" "}{g.template(action.finishLabel)} · {fmtLoopTime(action.finishSec)}.
          </div>
          <button type="button" onClick={() => g.performCompoundAction(action.id)}>
            {action.label} · {fmtLoopTime(action.preparationSec + action.finishSec)}
          </button>
        </div>
      ))}
    </section>
  );
}

function DepositChips() {
  const g = game();
  const regionId = g.state.loop.currentRegionId;
  const deposits = Object.values(g.content.deposits).filter(
    (d) => d.regionId === regionId && g.state.flags[d.discoveredFlag] === true
  );
  if (deposits.length === 0) return null;

  return (
    <div className="deposit-chips" style={{ marginBottom: 8 }}>
      {deposits.map((d) => {
        const cap = depositCap(g.state, g.content, d.id);
        const taken = takenThisLoop(g.state, d.id);
        const left = depositRemaining(g.state, g.content, d.id);
        const searches = searchesThisLoop(g.state, d.id);
        return (
          <span key={d.id} className={left > 0 ? "deposit-chip" : "deposit-chip spent"}>
            {d.displayName} — {Math.round(taken)}/{Math.round(cap)} taken
            {searches > 0 && <span className="dim"> · {searches} searched</span>}
            {left <= 0 && <span className="dim"> · picked over</span>}
          </span>
        );
      })}
    </div>
  );
}

function ActionRow({ action }: { action: ActionDef }) {
  const g = game();
  const done = action.repeatable === false && g.actionDoneThisLoop(action.id);
  const busy = g.state.loop.activeTask !== null;
  const methods = action.methods.filter((m) => g.methodAvailable(m));
  const namedLocked = g.shownLockedMethods(action);
  const namedLockedIds = new Set(namedLocked.map((method) => method.id));
  const unnamedLocked = action.methods.filter(
    (m) =>
      g.methodDiscovered(m) &&
      !g.methodAvailable(m) &&
      !namedLockedIds.has(m.id) &&
      !m.lockedHint,
  );
  const shownIds = new Set([...methods, ...namedLocked].map((m) => m.id));
  const shownMethods = action.methods.filter((m) => shownIds.has(m.id));
  const renderedKnownDanger = shownMethods.find((method) => g.methodHasKnownHealthRisk(method));
  const blocked = g.actionBlockedReason(action);
  const work = action.persistentWork;
  const workPercent = work ? 100 * persistentWorkProgress(g.state, work) / work.goal : 0;
  const workComplete = Boolean(work && work.goal > 0 && workPercent >= 100);

  useEffect(() => {
    if (renderedKnownDanger) g.discloseRenderedKnownHealthRisk(renderedKnownDanger);
  }, [g, renderedKnownDanger]);

  useEffect(() => {
    if (busy || blocked !== null || done) return;
    for (const method of methods) {
      if (g.canAffordMethod(method)) {
        g.discloseSurvivalForRenderedAction(action.id, method.id);
      }
    }
  }, [g, action.id, busy, blocked, done, methods]);

  return (
    <div className="action-row" id={`world-action-${action.id}`} tabIndex={-1}>
      <div>
        <span className="action-name">{g.template(action.displayName)}</span>{" "}
        {workComplete
          ? <span className="done-tag">✓ learned across loops</span>
          : done && <span className="done-tag">✓ done this loop</span>}
      </div>
      {action.description && <div className="action-desc">{g.template(action.description)}</div>}
      {action.id === BANDIT_RAID_ACTION && !done && !busy && <div className="hint">{campWatchForecast(g.state)}</div>}
      {work && (
        <div className="persistent-work" aria-label={`${action.displayName} permanent progress`}>
          <span className="persistent-work-label">Retained across loops · {Math.floor(workPercent)}%</span>
          <div
            className="persistent-work-bar"
            role="progressbar"
            aria-label={`${action.displayName} retained progress`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.floor(workPercent)}
          >
            <span className="fill" style={{ width: `${workPercent}%` }} />
          </div>
        </div>
      )}
      {!done && !workComplete && (
        <div className="method-btns">
          {shownMethods.length >= 2 ? (
            <MethodChooser
              action={action}
              shownMethods={shownMethods}
              availableMethods={methods}
              busy={busy}
              blocked={blocked}
            />
          ) : (
            <>
              {methods.map((m) => (
                <MethodButton key={m.id} action={action} method={m} busy={busy} blocked={blocked} />
              ))}
              {namedLocked.map((m) => (
                <LockedMethodCard key={m.id} action={action} method={m} />
              ))}
            </>
          )}
          {methods.length === 0 && unnamedLocked.length > 0 && (
            <span className="hint">No available approach yet — check what you have learned.</span>
          )}
        </div>
      )}
      {!done && !workComplete && blocked && <span className="hint">{blocked}</span>}
    </div>
  );
}

function RunningActionProgress({ actionId, methodId }: { actionId: string; methodId: string }) {
  const task = game().state.loop.activeTask;
  if (!task || task.kind !== "action" || task.id !== actionId || task.methodId !== methodId || task.totalLoopSec <= 0) return null;
  const percent = Math.floor(Math.max(0, Math.min(1, 1 - task.remainingLoopSec / task.totalLoopSec)) * 100);
  return (
    <span className="action-live-progress">
      <progress aria-label="Current action progress" max={100} value={percent} />
      <span>{percent}% · {fmtLoopTime(Math.ceil(task.remainingLoopSec))} left</span>
    </span>
  );
}

function MethodOutcome({ method, action }: { method: ActionMethod; action: ActionDef }) {
  const g = game();
  const effSec = effectiveActionTimeSec(g.state, g.content, action, method);
  const semantics = resolveActionSemantics(action, method);
  const anyNeedDisclosed =
    g.state.loop.hydrationDisclosed || g.state.loop.satietyDisclosed;
  const advisory = g.survivalAdvisory(semantics.exertion, effSec);
  const deadlineFeasibility = resolveCompletionDeadlineFeasibility(
    g.state,
    g.content,
    method.completionDeadlineKnowledgeId,
    effSec
  );
  return (
    <>
      <span className="time-cost">{fmtLoopTime(effSec)}</span>
      {anyNeedDisclosed && (
        <span className="exertion-tag">
          {semantics.exertion === "None" ? "No exertion" : `${semantics.exertion} exertion`}
        </span>
      )}
      {(method.costs ?? []).length > 0 && (
        <span className="cost-tag">
          {(method.costs ?? [])
            .map((c) => `${c.amount} ${g.content.resources[c.resourceId]?.displayName ?? c.resourceId}`)
            .join(", ")}
        </span>
      )}
      {g.methodHasKnownHealthRisk(method) && (
        <span className="health-risk-tag">{g.methodKnownDangerWarning(method) ? `⚠ Known danger — ${g.methodKnownDangerWarning(method)}` : "⚠ Health risk"}</span>
      )}
      {(() => {
        const recovery = (method.grants ?? []).find((grant) => grant.type === "restoreHealth");
        if (!recovery || recovery.type !== "restoreHealth") return null;
        const projected = Math.min(100, g.state.loop.health + recovery.amount);
        return (
          <span className="health-recovery-tag">
            Restores +{recovery.amount} Health · to {formatHealth(projected)}/100
          </span>
        );
      })()}
      {semantics.category === "Rest" && g.state.loop.hydrationDisclosed && (
        <span className="survival-advisory">Light supply use while time passes</span>
      )}
      {advisory && <span className="survival-advisory">⚠ {advisory}</span>}
      {deadlineFeasibility.known && deadlineFeasibility.text && (
        <span className="deadline-feasibility">
          {deadlineFeasibility.succeeds ? "✓ " : "⚠ "}
          {deadlineFeasibility.text}
        </span>
      )}
    </>
  );
}

function LockedMethodCard({ action, method }: { action: ActionDef; method: ActionMethod }) {
  const g = game();
  const engineReason = g.methodBlockedReason(method);
  const baseReason = engineReason ?? method.lockedHint ?? "Requirements not met";
  const genericNeedReason =
    baseReason === "Need water" ||
    baseReason === "Need food" ||
    baseReason === "Need water and food";
  const practiceLead = action.id === "act_trace_camp_approach" && baseReason === method.lockedHint
    ? trackingPracticeLead(g)
    : null;
  const reason =
    resolveActionSemantics(action, method).category === "Rest" && genericNeedReason
      ? `${baseReason} before resting`
      : method.lockedHint && baseReason === method.lockedHint
        ? `Needs ${baseReason}`
        : baseReason;
  return (
    <div
      className="method-choice locked"
      role="group"
      tabIndex={0}
      aria-label={`${method.label}. Unavailable. ${reason}.`}
    >
      <div className="method-choice-title">
        <span><span aria-hidden="true">🔒</span> {method.label}</span>
        <strong>Unavailable</strong>
      </div>
      <div className="hint">{reason}</div>
      {practiceLead && <div className="hint">{practiceLead}</div>}
      {g.methodKnownDangerWarning(method) && <div className="health-risk-tag">⚠ Known danger — {g.methodKnownDangerWarning(method)}</div>}
    </div>
  );
}

function MethodChooser({
  action,
  shownMethods,
  availableMethods,
  busy,
  blocked,
}: {
  action: ActionDef;
  shownMethods: ActionMethod[];
  availableMethods: ActionMethod[];
  busy: boolean;
  blocked: string | null;
}) {
  const g = game();
  const [selectedId, setSelectedId] = useState(availableMethods[0]?.id ?? "");
  const selected =
    availableMethods.find((m) => m.id === selectedId) ?? availableMethods[0] ?? null;
  const task = g.state.loop.activeTask;
  const running = task?.kind === "action" && task.id === action.id
    ? shownMethods.find((method) => method.id === task.methodId)
    : undefined;
  const selectedAffordable = selected ? g.canAffordMethod(selected) : false;
  const availableIds = new Set(availableMethods.map((m) => m.id));

  return (
    <div className="method-chooser" aria-label="Approaches">
      <div className="method-choice-list" role="group" aria-label="Known approaches">
        {shownMethods.map((method) =>
          availableIds.has(method.id) ? (
            <button
              key={method.id}
              type="button"
              className={`method-choice${selected?.id === method.id ? " selected" : ""}`}
              aria-pressed={selected?.id === method.id}
              onClick={() => setSelectedId(method.id)}
            >
              <div className="method-choice-title">
                <span>{method.label}</span>
                <strong>{selected?.id === method.id ? "Selected · Available" : "Available"}</strong>
              </div>
              <div className="method-outcome">
                <MethodOutcome action={action} method={method} />
              </div>
              {!g.canAffordMethod(method) && <div className="hint">Can't afford the cost</div>}
            </button>
          ) : (
            <LockedMethodCard key={method.id} action={action} method={method} />
          ),
        )}
      </div>

      {selected && (
        <div className="method-execute">
          <div className="method-selection-summary">
            <strong>Selected: {selected.label}</strong>
            <span className="method-outcome"><MethodOutcome action={action} method={selected} /></span>
          </div>
          <button
            className="primary method-execute-button"
            disabled={busy || !selectedAffordable || blocked !== null}
            onClick={() => g.performAction(action.id, selected.id)}
          >
            {running ? running.label : `Do it — ${selected.label}`}
            {running && <RunningActionProgress actionId={action.id} methodId={running.id} />}
          </button>
          {!selectedAffordable && <div className="hint">Can't afford the selected approach</div>}
          {blocked && <div className="hint">{blocked}</div>}
          <MethodBreakdown action={action} method={selected} />
        </div>
      )}
    </div>
  );
}

function MethodBreakdown({ action, method }: { action: ActionDef; method: ActionMethod }) {
  const g = game();
  const speed = actionSpeedMultiplier(g.state, g.content, action, method);
  const mastery = actionMasteryBreakdown(g.state, g.content, action, method);
  const progression = actionProgressionBreakdown(g.state, g.content, action, method);
  const groupName = mastery.groupId
    ? g.content.balance.mastery.groups[mastery.groupId]?.displayName ?? mastery.groupId
    : null;
  const skill = method.skillRelationship ? g.content.skills[method.skillRelationship.skillId] : undefined;
  const showSkill = !!skill && isSkillKnown(g.state, skill.id) && method.skillRelationship?.performance === "time";

  return (
    <details className="progression-detail" id={`progression-${action.id}-${method.id}`}>
      <summary>Why this time?</summary>
      <div className="hint">
        Resulting speed {speed.toFixed(2)}× · Exact familiarity {mastery.taskSpeed.toFixed(2)}×
        {groupName ? ` · ${groupName} familiarity ${mastery.groupSpeed.toFixed(2)}×` : ""}
        {showSkill ? ` · ${skill.name} ${progression.skillSpeed.toFixed(2)}×` : ""}
        {showSkill ? ` · progression ${progression.totalSpeed.toFixed(2)}×` : ""}
      </div>
    </details>
  );
}

function MethodButton({
  action,
  method,
  busy,
  blocked,
}: {
  action: ActionDef;
  method: ActionMethod;
  busy: boolean;
  blocked: string | null;
}) {
  const g = game();
  const affordable = g.canAffordMethod(method);

  return (
    <div className="method-option">
      <button
        disabled={busy || !affordable || blocked !== null}
        onClick={() => g.performAction(action.id, method.id)}
        aria-describedby={`progression-${action.id}-${method.id}`}
      >
        <div className="method-choice-title">
          <span>{method.label}</span>
          <MethodOutcome action={action} method={method} />
        </div>
        <RunningActionProgress actionId={action.id} methodId={method.id} />
        {!affordable && <div className="hint">Can't afford the cost</div>}
        {blocked && <div className="hint">{blocked}</div>}
      </button>
      <MethodBreakdown action={action} method={method} />
    </div>
  );
}

function Generators() {
  const g = game();
  const region = g.content.regions[g.state.loop.currentRegionId];
  const defs = (region?.generatorsAvailable ?? [])
    .map((id) => g.content.generators[id])
    .filter((d): d is GeneratorDef => !!d)
    .filter((d) =>
      (generatorLearned(g.state, g.content, d.id) && allConditionsMet(g.state, g.content, d.unlock)) ||
      // Legacy gardens can finish the current loop; cultivation is not a new Act I purchase.
      (d.id === "gen_herb_garden" && (g.state.loop.generators[d.id]?.owned ?? 0) > 0)
    );

  if (defs.length === 0) return null;

  return (
    <div className="card">
      <h3>Works & Generators</h3>
      <div className="dim" style={{ marginBottom: 6 }}>
        Things you know how to build here. They run while in-world time is moving.
      </div>
      {defs.map((def) => (
        <GeneratorRow key={def.id} def={def} />
      ))}
    </div>
  );
}

function GeneratorRow({ def }: { def: GeneratorDef }) {
  const g = game();
  const inst = g.state.loop.generators[def.id];
  const owned = inst?.owned ?? 0;
  const costs = g.generatorCost(def.id);
  const boosted = !!def.boost && !!inst && inst.boostUntilLoopSec > g.state.loop.inLoopClockSec;

  return (
    <div className="action-row">
      <div>
        <span className="action-name">{def.displayName}</span>{" "}
        <span className="dim">×{owned}</span>{" "}
        {boosted && <span className="done-tag">⚡ boosted</span>}
      </div>
      <div className="action-desc">
        {def.description}{" "}
        <span className="dim">
          {(def.inputs ?? []).map((i) => `−${(i.ratePerSec * 60).toFixed(1)} ${i.resourceId}/min`).join(" ")}{" "}
          {def.outputs.map((o) => `+${(o.ratePerSec * 60).toFixed(1)} ${o.resourceId}/min`).join(" ")} each
        </span>
      </div>
      <div className="method-btns">
        {allConditionsMet(g.state, g.content, def.unlock) ? (
          <button className="small" disabled={!g.canBuyGenerator(def.id)} onClick={() => g.buyGenerator(def.id)}>
            Build — {costs.map((c) => `${fmt(c.amount)} ${g.content.resources[c.resourceId]?.displayName ?? c.resourceId}`).join(", ")}
          </button>
        ) : (
          <span className="dim">Existing beds last this loop. New garden construction opens in Act II.</span>
        )}
        {def.boost && owned > 0 && (
          <button className="small" disabled={boosted} onClick={() => g.boostGenerator(def.id)}>
            {def.boost.label} (×{def.boost.multiplier} for {fmtLoopTime(def.boost.durationLoopSec)})
          </button>
        )}
      </div>
    </div>
  );
}
