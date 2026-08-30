import { game, useGameRev } from "../gameInstance";
import { fmt } from "../../engine/num";
import {
  combatAptitudeLevel,
  combatAptitudeTimeFactor,
  combatPracticeReps,
} from "../../engine/modifiers";
import type { MuscleMemoryUpgrade } from "../../model/content";

/** Muscle Memory tree (spec §11.2.4) — the permanent prestige tree. Points
 *  come from action reps at loop end; upgrades never reset. */
export function MemoryView() {
  useGameRev();
  const g = game();
  const mm = g.state.persistent.muscleMemory;
  const combatRank = combatAptitudeLevel(g.state);
  const combatReps = combatPracticeReps(g.state);
  const combatFaster = Math.round((1 - combatAptitudeTimeFactor(g.state)) * 100);

  const groups = new Map<string, MuscleMemoryUpgrade[]>();
  for (const up of Object.values(g.content.muscleMemoryUpgrades)) {
    const list = groups.get(up.group) ?? [];
    list.push(up);
    groups.set(up.group, list);
  }

  return (
    <div className="view">
      <h2 className="screen-title">Muscle Memory</h2>
      <p className="dim">
        Your body resets every loop. Your reflexes don't. Repeat actions in-loop to earn points at
        the reset; spend them here on permanent efficiency — never raw strength.
      </p>
      <div className="card">
        <h3>{fmt(mm.points)} points banked</h3>
        <div className="dim">
          Earned from {Object.keys(mm.lifetimeReps).length} practiced action
          {Object.keys(mm.lifetimeReps).length === 1 ? "" : "s"} across {g.state.meta.totalLoops} loop
          {g.state.meta.totalLoops === 1 ? "" : "s"}. Early reps of a new action are worth the most.
        </div>
      </div>

      <div className="card">
        <h3>Combat Aptitude — rank {combatRank}</h3>
        <div className="dim">
          Combat knowledge is earned the unpleasant way: by actually fighting. You remember timing,
          distance and mistakes even when your body rewinds.
        </div>
        <div style={{ marginTop: 8 }}>
          {combatReps > 0 ? (
            <>
              <strong>{combatReps}</strong> remembered sword exchange{combatReps === 1 ? "" : "s"}. Melee
              actions are currently about <strong>{combatFaster}% faster</strong> from Combat Aptitude alone.
            </>
          ) : (
            <span className="hint">No real combat experience yet.</span>
          )}
        </div>
      </div>

      <div className="mm-groups">
        {[...groups.entries()].map(([group, upgrades]) => (
          <div key={group} className="card">
            <h3>{group}</h3>
            {upgrades.map((up) => (
              <UpgradeRow key={up.id} up={up} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function UpgradeRow({ up }: { up: MuscleMemoryUpgrade }) {
  const g = game();
  const level = g.state.persistent.muscleMemory.upgrades[up.id] ?? 0;
  const maxed = level >= up.maxLevel;
  const cost = g.upgradeCost(up.id);
  const reqsMet = (up.requires ?? []).every(
    (r) => (g.state.persistent.muscleMemory.upgrades[r.upgradeId] ?? 0) >= r.level
  );

  return (
    <div className="mm-upgrade">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <span className="action-name">{up.displayName}</span>
        <span className="pips">
          {Array.from({ length: up.maxLevel }, (_, i) => (
            <span key={i} className={`pip ${i < level ? "on" : ""}`} />
          ))}
        </span>
      </div>
      <div className="action-desc">{up.description}</div>
      {!reqsMet && (
        <div className="hint">
          Requires{" "}
          {(up.requires ?? [])
            .map((r) => `${g.content.muscleMemoryUpgrades[r.upgradeId]?.displayName ?? r.upgradeId} ${r.level}`)
            .join(", ")}
        </div>
      )}
      {!maxed && (
        <div>
          <button className="small" disabled={!g.canBuyUpgrade(up.id)} onClick={() => g.buyUpgrade(up.id)}>
            Learn — {fmt(cost)} pts
          </button>
        </div>
      )}
      {maxed && <div className="done-tag">Mastered</div>}
    </div>
  );
}
