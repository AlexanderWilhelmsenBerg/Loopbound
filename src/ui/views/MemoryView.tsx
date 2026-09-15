import { game, useGameRev } from "../gameInstance";
import {
  masteryCurveSpeed,
  masterySpeedMultiplier,
  practiceReps,
} from "../../engine/modifiers";

function formatPractice(value: number): string {
  if (value < 10) return value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return Math.round(value).toString();
}

function taskLabel(taskId: string): string {
  const g = game();
  const action = Object.values(g.content.actions).find(
    (candidate) => (candidate.taskMasteryId ?? candidate.id) === taskId
  );
  return action?.displayName ?? taskId.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function PracticeRow({ label, repId, speed }: { label: string; repId: string; speed: number }) {
  const g = game();
  const total = practiceReps(g.state, repId);
  const thisLoop = g.state.loop.repsThisLoop[repId] ?? 0;
  return (
    <div className="summary-row" style={{ alignItems: "center" }}>
      <span>
        <strong>{label}</strong>
        <span className="dim"> · {formatPractice(total)} practice</span>
        {thisLoop > 0 && <span className="done-tag" style={{ marginLeft: 7 }}>+{formatPractice(thisLoop)} this loop</span>}
      </span>
      <span className="val"><strong>{speed.toFixed(2)}×</strong></span>
    </div>
  );
}

export function MemoryView() {
  useGameRev();
  const g = game();
  const cfg = g.content.balance.mastery;
  const ids = new Set([
    ...Object.keys(g.state.persistent.muscleMemory.lifetimeReps),
    ...Object.keys(g.state.loop.repsThisLoop),
  ]);

  const taskIds = [...ids]
    .filter((id) => id.startsWith("rep_task_") && practiceReps(g.state, id) > 0)
    .sort((a, b) => practiceReps(g.state, b) - practiceReps(g.state, a));
  const groupIds = [...ids]
    .filter((id) => id.startsWith("rep_group_") && practiceReps(g.state, id) > 0)
    .sort((a, b) => practiceReps(g.state, b) - practiceReps(g.state, a));
  const travelIds = [...ids]
    .filter((id) => id.startsWith("rep_travel_") && practiceReps(g.state, id) > 0)
    .sort((a, b) => practiceReps(g.state, b) - practiceReps(g.state, a));
  const legacyIds = [...ids]
    .filter((id) =>
      !id.startsWith("rep_task_") &&
      !id.startsWith("rep_group_") &&
      !id.startsWith("rep_travel_") &&
      practiceReps(g.state, id) > 0
    );

  const hasAnything = taskIds.length + groupIds.length + travelIds.length + legacyIds.length > 0;

  return (
    <div className="view">
      <h2 className="screen-title">Mastery</h2>
      <p className="dim">
        Mastery is retained familiarity from doing the work. Each action develops a fast exact-task
        familiarity and, when applicable, a slower broad familiarity shared with related work. Both
        curves have diminishing returns and are editable in Admin → Balance.
      </p>

      {!hasAnything && (
        <div className="card">
          <span className="hint">No retained experience yet. Act, travel, search, gather or fight; the amulet keeps what you actually learned.</span>
        </div>
      )}

      {taskIds.length > 0 && (
        <div className="card">
          <h3>Exact tasks</h3>
          <div className="dim" style={{ marginBottom: 8 }}>
            Fast learning, capped at {cfg.task.maxSpeed.toFixed(1)}× before broad familiarity is added.
          </div>
          {taskIds.map((repId) => {
            const taskId = repId.slice("rep_task_".length);
            return (
              <PracticeRow
                key={repId}
                repId={repId}
                label={taskLabel(taskId)}
                speed={masteryCurveSpeed(practiceReps(g.state, repId), cfg.task)}
              />
            );
          })}
        </div>
      )}

      {groupIds.length > 0 && (
        <div className="card">
          <h3>Broad familiarity</h3>
          <div className="dim" style={{ marginBottom: 8 }}>
            Progresses slowly and benefits every action in the same family.
          </div>
          {groupIds.map((repId) => {
            const groupId = repId.slice("rep_group_".length);
            const group = cfg.groups[groupId];
            const curve = {
              maxSpeed: group?.maxSpeed ?? cfg.group.maxSpeed,
              softCapReps: group?.softCapReps ?? cfg.group.softCapReps,
            };
            return (
              <PracticeRow
                key={repId}
                repId={repId}
                label={group?.displayName ?? groupId.replace(/_/g, " ")}
                speed={masteryCurveSpeed(practiceReps(g.state, repId), curve)}
              />
            );
          })}
        </div>
      )}

      {travelIds.length > 0 && (
        <div className="card">
          <h3>Local route knowledge</h3>
          {travelIds.map((repId) => {
            const regionId = repId.slice("rep_travel_".length);
            const region = g.content.regions[regionId];
            return (
              <PracticeRow
                key={repId}
                repId={repId}
                label={`Routes around ${region?.displayName ?? regionId}`}
                speed={masteryCurveSpeed(practiceReps(g.state, repId), cfg.task)}
              />
            );
          })}
        </div>
      )}

      {legacyIds.length > 0 && taskIds.length === 0 && (
        <div className="card">
          <h3>Imported familiarity</h3>
          <div className="dim" style={{ marginBottom: 8 }}>Older saves keep their previous practice ledger for compatibility.</div>
          {legacyIds.map((repId) => (
            <PracticeRow
              key={repId}
              repId={repId}
              label={repId.replace(/^rep_/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
              speed={masterySpeedMultiplier(g.state, repId)}
            />
          ))}
        </div>
      )}

      <div className="card">
        <h3>Combined speed</h3>
        <div className="dim">
          Exact-task speed × broad-group speed, capped at {cfg.totalMaxSpeed.toFixed(1)}×. A herb harvest
          can therefore become very familiar while also contributing a small amount to Gathering,
          which helps future food, wood and other gather-type tasks without instantly mastering them.
        </div>
      </div>
    </div>
  );
}
