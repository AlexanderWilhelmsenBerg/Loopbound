import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { TaskGroupPreference } from "../../model/types";
import { game } from "../gameInstance";
import "./taskGroups.css";

export interface GroupableTask {
  id: string;
  label: string;
  actionIds: string[];
}

export function groupContains(group: TaskGroupPreference, row: GroupableTask): boolean {
  return row.actionIds.some(id => group.actionIds.includes(id));
}

interface TaskGroupsProps {
  tasks: GroupableTask[];
  groups: TaskGroupPreference[];
  focusAction?: string;
  renderTask: (task: GroupableTask, presented: boolean) => ReactNode;
}

export function TaskGroups({ tasks, groups, focusAction, renderTask }: TaskGroupsProps) {
  const [editing, setEditing] = useState<TaskGroupPreference | "new" | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const nextFocus = useRef<{ name?: string } | null>(null);
  useLayoutEffect(() => {
    const requested = nextFocus.current;
    if (editing !== null || !requested || !panel.current) return;
    nextFocus.current = null;
    const group = Array.from(panel.current.querySelectorAll("details.task-group"))
      .find(card => card.getAttribute("aria-label") === requested.name);
    (group?.querySelector("summary") ?? panel.current.querySelector<HTMLElement>(".task-group-create, summary"))?.focus();
  }, [editing]);
  const g = game();
  const activeId = g.state.loop.activeTask?.id;
  const editable = tasks.length >= 2 && tasks.some(task => groups.every(group => !groupContains(group, task)));
  const displayed = groups.map(group => ({
    group,
    tasks: tasks.filter(task => groups.find(entry => groupContains(entry, task)) === group),
  })).filter(group => group.tasks.length > 0);

  function update(group: TaskGroupPreference | null) {
    const originalName = editing !== "new" && editing ? editing.name : undefined;
    const prefs = g.state.settings.taskGroups;
    const index = prefs.findIndex(candidate => candidate.name === originalName && candidate.regionId === g.state.loop.currentRegionId);
    if (index < 0) {
      if (group) prefs.push(group);
    } else if (group) {
      prefs[index] = group;
    } else {
      prefs.splice(index, 1);
    }
    closeEditor(group?.name);
    g.notify();
    void g.save();
  }

  function closeEditor(name?: string) {
    nextFocus.current = { name };
    setEditing(null);
  }

  return (
    <div className="task-groups" ref={panel}>
      {editable && editing === null && (
        <button className="task-group-edit task-group-create" type="button" onClick={() => setEditing("new")}>Group tasks</button>
      )}
      {editing !== null && (
        <GroupForm key={editing === "new" ? "new-group" : editing.name} tasks={tasks} groups={groups}
          original={editing === "new" ? undefined : editing} update={update} onCancel={() => closeEditor(editing === "new" ? undefined : editing.name)} />
      )}
      {displayed.map(({ group, tasks: members }) => (
        <TaskGroupCard key={group.name} name={group.name} members={members} onEdit={() => setEditing(group)}
          initialOpen={members.some(task => task.actionIds.some(id => id === focusAction || id === activeId))}
          renderTask={renderTask} />
      ))}
    </div>
  );
}

function TaskGroupCard({ name, members, initialOpen, onEdit, renderTask }: {
  name: string;
  members: GroupableTask[];
  initialOpen: boolean;
  onEdit: () => void;
  renderTask: TaskGroupsProps["renderTask"];
}) {
  const [open, setOpen] = useState(initialOpen);
  return (
    <details className="task-group" aria-label={name} open={open} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary><strong>{name}</strong><span className="dim">{members.length} {members.length === 1 ? "task" : "tasks"}</span></summary>
      <div className="task-group-body">
        {members.map(task => renderTask(task, open))}
        <button type="button" className="task-group-edit" onClick={onEdit}>Edit group</button>
      </div>
    </details>
  );
}

function GroupForm({ original, tasks, groups, update, onCancel }: {
  original?: TaskGroupPreference;
  tasks: GroupableTask[];
  groups: TaskGroupPreference[];
  update: (group: TaskGroupPreference | null) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(original?.name ?? "");
  const [checked, setChecked] = useState(() => tasks.filter(task => original && groupContains(original, task)).map(task => task.id));
  const [message, setMessage] = useState("");
  const options = tasks.filter(task => groups.find(group => groupContains(group, task)) === original);

  return (
    <form className="task-group-form" aria-label={original ? "Edit task group" : "New task group"} onSubmit={event => {
      event.preventDefault();
      const title = name.trim();
      if (!title || groups.some(group => group !== original && group.name.toLowerCase() === title.toLowerCase())) {
        setMessage("Choose a distinct group name for this place.");
        return;
      }
      const currentIds = new Set(options.flatMap(task => task.actionIds));
      const claimed = new Set(groups.filter(group => group !== original).flatMap(group => group.actionIds));
      const actionIds = new Set(original?.actionIds.filter(id => !currentIds.has(id)) ?? []);
      for (const task of options) {
        if (checked.includes(task.id)) {
          task.actionIds.filter(id => !claimed.has(id)).forEach(id => actionIds.add(id));
        }
      }
      if (actionIds.size === 0) {
        setMessage("Choose at least one task.");
        return;
      }
      update({ name: title, regionId: game().state.loop.currentRegionId, actionIds: Array.from(actionIds) });
    }}>
      <label className="task-group-name">Group name
        <input autoFocus value={name} onChange={event => setName(event.target.value)} maxLength={40} required />
      </label>
      <fieldset>
        <legend>Tasks to group</legend>
        {options.map(task => (
          <label key={task.id} className="task-group-option">
            <input type="checkbox" checked={checked.includes(task.id)} onChange={event => {
              setChecked(event.target.checked ? [...checked, task.id] : checked.filter(id => id !== task.id));
            }} />
            {task.label}
          </label>
        ))}
      </fieldset>
      {message && <p role="status">{message}</p>}
      <div className="task-group-buttons">
        <button className="primary" type="submit">Save group</button>
        <button type="button" onClick={onCancel}>Cancel</button>
        {original && <button type="button" onClick={() => update(null)}>Ungroup tasks</button>}
      </div>
    </form>
  );
}
