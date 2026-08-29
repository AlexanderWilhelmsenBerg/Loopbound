import { game, useGameRev } from "../gameInstance";
import { fmt, fmtLoopTime, D } from "../../engine/num";
import { Sprite } from "../Sprite";
import {
  depositCap,
  depositRemaining,
  effectiveActionTimeSec,
  searchesThisLoop,
  takenThisLoop,
} from "../../engine/modifiers";
import { allConditionsMet } from "../../engine/conditions";
import type { ActionDef, ActionMethod, GeneratorDef } from "../../model/content";

export function WorldView() {
  useGameRev();
  const g = game();
  const region = g.content.regions[g.state.loop.currentRegionId];
  const task = g.state.loop.activeTask;

  return (
    <div className="view">
      {g.offlineReport && (
        <div className="offline-banner">
          <span>
            While you were away ({fmtLoopTime(g.offlineReport.awayRealSec)} real), the loop advanced{" "}
            {fmtLoopTime(g.offlineReport.loopSecAdvanced)} — generators and studies kept running.
          </span>
          <button className="small" onClick={() => g.dismissOfflineReport()}>
            OK
          </button>
        </div>
      )}

      <div className="card">
        <div className="region-head">
          <Sprite />
          <div>
            <div className="region-title">{region?.displayName}</div>
            <div className="dim">{g.template(region?.description ?? "")}</div>
          </div>
        </div>
        <DepositChips />
        {task && (
          <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center" }}>
            <div className="task-bar" style={{ flex: 1 }}>
              <div
                className="fill"
                style={{
                  width:
                    task.totalLoopSec > 0
                      ? `${Math.min(100, (1 - task.remainingLoopSec / task.totalLoopSec) * 100)}%`
                      : "100%",
                }}
              />
              <div className="label">
                {task.label}
                {task.totalLoopSec > 0 ? ` — ${fmtLoopTime(task.remainingLoopSec)} left` : " (ongoing)"}
              </div>
            </div>
            <button className="small" onClick={() => (task.kind === "study" ? g.stopStudy() : g.cancelTask())}>
              Stop
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Actions</h3>
        <ActionList />
      </div>

      <Generators />

      <div className="card">
        <h3>Log</h3>
        <div className="log">
          {[...g.state.loop.log].reverse().map((entry, i) => (
            <div key={i}>
              <span className="at">{fmtLoopTime(entry.atLoopSec)}</span>
              {g.template(entry.text)}
            </div>
          ))}
          {g.state.loop.log.length === 0 && <div className="dim">The night is quiet. For now.</div>}
        </div>
      </div>
    </div>
  );
}

const GROUP_ORDER = ["Search", "Gather", "Other"] as const;

function actionGroup(action: ActionDef): string {
  if (action.actionKind === "search") return "Search";
  if (action.actionKind === "gather") return "Gather";
  return "Other";
}

function ActionList() {
  const g = game();
  const actions = g.visibleActions();
  if (actions.length === 0) {
    return <div className="dim">Nothing to do here right now. Check the Routes screen — or the story overlay.</div>;
  }

  const grouped = new Map<string, ActionDef[]>();
  for (const a of actions) {
    const key = actionGroup(a);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(a);
  }
  // Only bother labelling groups when there is more than one to tell apart.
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

/** What this region will still give up this loop, and what raising that costs.
 *  Without it the cap is invisible until a gather quietly stops paying. */
function DepositChips() {
  const g = game();
  const regionId = g.state.loop.currentRegionId;
  const deposits = Object.values(g.content.deposits).filter(
    (d) => d.regionId === regionId && g.state.flags[d.discoveredFlag] === true
  );
  if (deposits.length === 0) return null;

  return (
    <div className="deposit-chips">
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
  const lockedMethods = action.methods.filter((m) => !g.methodAvailable(m));
  const blocked = g.actionBlockedReason(action);

  return (
    <div className="action-row">
      <div>
        <span className="action-name">{g.template(action.displayName)}</span>{" "}
        {done && <span className="done-tag">✓ done this loop</span>}
      </div>
      {action.description && <div className="action-desc">{g.template(action.description)}</div>}
      {!done && (
        <div className="method-btns">
          {methods.map((m) => (
            <MethodButton key={m.id} action={action} method={m} busy={busy} blocked={blocked} />
          ))}
          {methods.length === 0 && lockedMethods.length > 0 && (
            <span className="hint">No available approach yet — check requirements in Schools/Memory.</span>
          )}
        </div>
      )}
      {!done && blocked && <span className="hint">{blocked}</span>}
    </div>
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
  const effSec = effectiveActionTimeSec(g.state, g.content, action, method);
  const baseSec = method.baseTimeCostSec;
  const compressed = effSec < baseSec * 0.99;
  const dearer = effSec > baseSec * 1.01; // a repeat search costs more each time
  const affordable = g.canAffordMethod(method);

  return (
    <button
      disabled={busy || !affordable || blocked !== null}
      onClick={() => g.performAction(action.id, method.id)}
      title={blocked ?? (affordable ? "" : "Can't afford the cost")}
    >
      <div>
        {method.label}{" "}
        <span className="time-cost">
          {(compressed || dearer) && <span className="base">{fmtLoopTime(baseSec)}</span>}
          <span className={compressed ? "eff" : dearer ? "dearer" : ""}>{fmtLoopTime(effSec)}</span>
        </span>
      </div>
      {(method.costs ?? []).length > 0 && (
        <div className="cost-tag">
          {(method.costs ?? [])
            .map((c) => `${c.amount} ${g.content.resources[c.resourceId]?.displayName ?? c.resourceId}`)
            .join(", ")}
        </div>
      )}
    </button>
  );
}

function Generators() {
  const g = game();
  const region = g.content.regions[g.state.loop.currentRegionId];
  const defs = (region?.generatorsAvailable ?? [])
    .map((id) => g.content.generators[id])
    .filter((d): d is GeneratorDef => !!d);
  if (defs.length === 0) return null;

  return (
    <div className="card">
      <h3>Works & Generators</h3>
      <div className="dim" style={{ marginBottom: 6 }}>
        Built here, runs all loop long — even while you act elsewhere.
      </div>
      {defs.map((def) => (
        <GeneratorRow key={def.id} def={def} />
      ))}
    </div>
  );
}

function GeneratorRow({ def }: { def: GeneratorDef }) {
  const g = game();
  const unlocked = allConditionsMet(g.state, def.unlock);
  const inst = g.state.loop.generators[def.id];
  const owned = inst?.owned ?? 0;
  const costs = g.generatorCost(def.id);
  const boosted = !!def.boost && !!inst && inst.boostUntilLoopSec > g.state.loop.inLoopClockSec;

  if (!unlocked) {
    const schoolName = def.school ? g.content.schools[def.school]?.displayName : null;
    return (
      <div className="action-row">
        <div className="action-name dim">🔒 {def.displayName}</div>
        <div className="hint">{schoolName ? `Requires ${schoolName} aptitude.` : "Locked."}</div>
      </div>
    );
  }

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
        <button className="small" disabled={!g.canBuyGenerator(def.id)} onClick={() => g.buyGenerator(def.id)}>
          Build — {costs.map((c) => `${fmt(c.amount)} ${g.content.resources[c.resourceId]?.displayName ?? c.resourceId}`).join(", ")}
        </button>
        {def.boost && owned > 0 && (
          <button className="small" disabled={boosted} onClick={() => g.boostGenerator(def.id)}>
            {def.boost.label} (×{def.boost.multiplier} for {fmtLoopTime(def.boost.durationLoopSec)})
          </button>
        )}
      </div>
    </div>
  );
}
