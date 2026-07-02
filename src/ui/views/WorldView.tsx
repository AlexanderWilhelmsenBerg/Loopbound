import { game, useGameRev } from "../gameInstance";
import { fmt, fmtLoopTime, D } from "../../engine/num";
import { Sprite } from "../Sprite";
import { effectiveMethodTimeSec } from "../../engine/modifiers";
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

function ActionList() {
  const g = game();
  const actions = g.visibleActions();
  if (actions.length === 0) {
    return <div className="dim">Nothing to do here right now. Check the Routes screen — or the story overlay.</div>;
  }
  return (
    <>
      {actions.map((a) => (
        <ActionRow key={a.id} action={a} />
      ))}
    </>
  );
}

function ActionRow({ action }: { action: ActionDef }) {
  const g = game();
  const done = action.repeatable === false && g.actionDoneThisLoop(action.id);
  const busy = g.state.loop.activeTask !== null;
  const methods = action.methods.filter((m) => g.methodAvailable(m));
  const lockedMethods = action.methods.filter((m) => !g.methodAvailable(m));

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
            <MethodButton key={m.id} action={action} method={m} busy={busy} />
          ))}
          {methods.length === 0 && lockedMethods.length > 0 && (
            <span className="hint">No available approach yet — check requirements in Schools/Memory.</span>
          )}
        </div>
      )}
    </div>
  );
}

function MethodButton({ action, method, busy }: { action: ActionDef; method: ActionMethod; busy: boolean }) {
  const g = game();
  const effSec = effectiveMethodTimeSec(g.state, g.content, method);
  const baseSec = method.baseTimeCostSec;
  const compressed = effSec < baseSec * 0.99;
  const affordable = g.canAffordMethod(method);
  const multi = action.methods.length > 1;

  return (
    <button
      disabled={busy || !affordable}
      onClick={() => g.performAction(action.id, method.id)}
      title={affordable ? "" : "Can't afford the cost"}
    >
      <div>
        {multi ? method.label : method.label}{" "}
        <span className="time-cost">
          {compressed && <span className="base">{fmtLoopTime(baseSec)}</span>}
          <span className={compressed ? "eff" : ""}>{fmtLoopTime(effSec)}</span>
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
