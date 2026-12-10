import { game, useGameRev } from "../gameInstance";
import { trackingIntroduced, trackingPracticeLead } from "../worldIntel";
import {
  exactFamiliarityComplete,
  exactPracticeReps,
  masteryCurveSpeed,
  masterySpeedMultiplier,
  practiceReps,
} from "../../engine/modifiers";
import { formatPositiveSkillGain, getSkillLearningSnapshot, isSkillKnown } from "../../engine/skills";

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

function PracticeRow({
  label,
  repId,
  speed,
  fullyFamiliar = false,
}: {
  label: string;
  repId: string;
  speed: number;
  fullyFamiliar?: boolean;
}) {
  const g = game();
  const total = practiceReps(g.state, repId);
  const thisLoop = g.state.loop.repsThisLoop[repId] ?? 0;
  return (
    <div className="summary-row mastery-row">
      <span className="mastery-row-main">
        <strong>{label}</strong>
        {fullyFamiliar ? (
          <span className="mastery-complete"> · ✓ Fully familiar</span>
        ) : (
          <>
            <span className="dim"> · {formatPractice(total)} practice</span>
            {thisLoop > 0 && <span className="done-tag mastery-loop-gain">+{formatPractice(thisLoop)} this loop</span>}
          </>
        )}
      </span>
      <span className="val"><strong>{speed.toFixed(2)}×</strong></span>
    </div>
  );
}

export function MemoryView() {
  useGameRev();
  const g = game();
  const cfg = g.content.balance.mastery;
  const knownSkills = Object.values(g.content.skills).filter((skill) => isSkillKnown(g.state, skill.id));
  const introducedTracking = trackingIntroduced(g);
  const learningKnown = knownSkills.length > 0 || introducedTracking;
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

  const hasAnything = learningKnown || taskIds.length + groupIds.length + travelIds.length + legacyIds.length > 0;

  return (
    <div className="view">
      <h2 className="screen-title">{learningKnown ? "Learning" : "Mastery"}</h2>
      <p className="dim">
        {learningKnown
          ? "Learning separates broad transferable Skill from familiarity with exact tasks and related work. Practice can improve both independently."
          : "Mastery is retained familiarity from doing the work. Each action develops a fast exact-task familiarity and, when applicable, a slower broad familiarity shared with related work. Exact task and local-route familiarity can become fully familiar while broad familiarity continues improving."}
      </p>

      {learningKnown && (
        <div className="card">
          <h3>Skills</h3>
          <div className="dim" style={{ marginBottom: 8 }}>
            Skills begin at Beginner and progress through Intermediate, Expert, Master and Grandmaster.
            A teacher opens the next rank, and practice earns it.
          </div>
          {introducedTracking && (
            <div className="summary-row mastery-row">
              <span className="mastery-row-main">
                <strong>Tracking</strong>
                <span className="skill-learning-state">Introduced · not yet practiced</span>
                <span className="hint">{trackingPracticeLead(g)}</span>
              </span>
            </div>
          )}
          {knownSkills.map((skill) => {
            const learning = getSkillLearningSnapshot(g.state, g.content, skill.id);
            if (!learning) return null;
            return (
              <div className="summary-row mastery-row" key={skill.id}>
                <span className="mastery-row-main">
                  <strong>{skill.name}</strong>
                  <span> · {learning.rank}</span>
                  <span className="dim"> · {learning.competence.toFixed(2)} competence</span>
                  {learning.gainThisLoop > 0 && (
                    <span className="done-tag mastery-loop-gain">+{formatPositiveSkillGain(learning.gainThisLoop)} this loop</span>
                  )}
                  <span className="skill-learning-state">{skill.description}</span>
                  <span className="skill-learning-state">
                    {learning.trainingLimit !== "Beginner" && <>Training through {learning.trainingLimit} · </>}
                    {learning.state === "Self-taught limit reached" && learning.trainingLimit !== "Beginner"
                      ? "Current training limit reached" : learning.state}
                  </span>
                  {learning.state === "Self-taught limit reached" && (
                    <span className="hint skill-limit-copy">Self-practice cannot currently improve broader {skill.name} further. New instruction or insight is required.</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {learningKnown && <h3 className="learning-section-title">Mastery / Familiarity</h3>}

      {!hasAnything && (
        <div className="card">
          <span className="hint">No retained experience yet. Act, travel, search, gather or fight; the amulet keeps what you actually learned.</span>
        </div>
      )}

      {taskIds.length > 0 && (
        <div className="card">
          <h3>Exact tasks</h3>
          <div className="dim" style={{ marginBottom: 8 }}>
            Fast familiarity with one specific task. Fully familiar tasks stay repeatable, but repeating that exact task no longer increases its exact familiarity.
          </div>
          {taskIds.map((repId) => {
            const taskId = repId.slice("rep_task_".length);
            return (
              <PracticeRow
                key={repId}
                repId={repId}
                label={g.template(taskLabel(taskId))}
                speed={masteryCurveSpeed(exactPracticeReps(g.state, repId, cfg.task), cfg.task)}
                fullyFamiliar={exactFamiliarityComplete(g.state, repId, cfg.task)}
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
          <h3>Local route familiarity</h3>
          {travelIds.map((repId) => {
            const regionId = repId.slice("rep_travel_".length);
            const region = g.content.regions[regionId];
            return (
              <PracticeRow
                key={repId}
                repId={repId}
                label={`Routes around ${region?.displayName ?? regionId}`}
                speed={masteryCurveSpeed(exactPracticeReps(g.state, repId, cfg.task), cfg.task)}
                fullyFamiliar={exactFamiliarityComplete(g.state, repId, cfg.task)}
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

      {(taskIds.length > 0 || travelIds.length > 0) && (
        <div className="card mastery-explanation">
          <span className="hint">
            <strong>Fully familiar</strong> means repeating that exact task or local route will not make it more familiar. You can still do it again.
          </span>
        </div>
      )}

      <div className="card">
        <h3>Combined speed</h3>
        <div className="dim">
          Exact-task and broad-family familiarity combine first, capped at {cfg.totalMaxSpeed.toFixed(1)}×.
          {learningKnown
            ? ` Explicitly relevant Skills can then improve execution too; the final progression contribution is capped at ${g.content.balance.skillLearning.combinedProgressionMaxSpeed.toFixed(1)}×.`
            : " Familiarity with related work can help future actions without instantly mastering them."}
        </div>
      </div>
    </div>
  );
}
