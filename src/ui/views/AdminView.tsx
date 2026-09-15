import { useEffect, useMemo, useState } from "react";
import { game, useGameRev } from "../gameInstance";
import type { ContentIndex } from "../../model/content";
import { effectiveExactReps, masteryCurveSpeed } from "../../engine/modifiers";
import {
  clearStoredContentOverride,
  cloneContent,
  hasStoredContentOverride,
  saveStoredContentOverride,
  validateEditableContent,
} from "../../content/runtimeOverrides";

type Section =
  | "balance"
  | "regions"
  | "actions"
  | "storyEvents"
  | "dialogues"
  | "loreFragments"
  | "journalTopics"
  | "schools"
  | "generators"
  | "resources"
  | "deposits"
  | "npcs";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "balance", label: "Balance & mastery" },
  { id: "regions", label: "Locations / routes" },
  { id: "actions", label: "Actions" },
  { id: "storyEvents", label: "Events" },
  { id: "dialogues", label: "Story / dialogue" },
  { id: "loreFragments", label: "Lore" },
  { id: "journalTopics", label: "Journal topics" },
  { id: "schools", label: "Schools" },
  { id: "generators", label: "Works / generators" },
  { id: "resources", label: "Resources" },
  { id: "deposits", label: "Deposits" },
  { id: "npcs", label: "NPCs" },
];

function sectionItems(content: ContentIndex, section: Section): { id: string; value: unknown }[] {
  if (section === "balance") return [{ id: "balance", value: content.balance }];
  if (section === "storyEvents") return content.storyEvents.map((value) => ({ id: value.id, value }));
  const record = content[section] as unknown as Record<string, unknown>;
  return Object.entries(record).map(([id, value]) => ({ id, value }));
}

function replaceSectionItem(
  content: ContentIndex,
  section: Section,
  selectedId: string,
  value: unknown
): ContentIndex {
  const next = cloneContent(content);
  if (section === "balance") {
    next.balance = value as ContentIndex["balance"];
    return next;
  }
  if (section === "storyEvents") {
    const event = value as ContentIndex["storyEvents"][number];
    if (!event?.id) throw new Error("Event JSON needs an id.");
    if (event.id !== selectedId) throw new Error("Changing an event id here would break references. Duplicate it in source JSON instead.");
    const index = next.storyEvents.findIndex((candidate) => candidate.id === selectedId);
    if (index < 0) throw new Error(`Event ${selectedId} no longer exists.`);
    next.storyEvents[index] = event;
    return next;
  }

  const record = next[section] as unknown as Record<string, { id?: string }>;
  const item = value as { id?: string };
  if (item?.id && item.id !== selectedId) {
    throw new Error("Changing ids in-place is disabled because other content may reference them.");
  }
  record[selectedId] = value as never;
  return next;
}

function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminView() {
  useGameRev();
  const g = game();
  const [draft, setDraft] = useState<ContentIndex>(() => cloneContent(g.content));
  const [section, setSection] = useState<Section>("actions");
  const [selectedId, setSelectedId] = useState("");
  const [editor, setEditor] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [taskReps, setTaskReps] = useState(5);
  const [groupReps, setGroupReps] = useState(5);
  const [simGroup, setSimGroup] = useState("gathering");

  const items = useMemo(() => sectionItems(draft, section), [draft, section]);
  const filtered = items.filter(({ id, value }) => {
    if (!search.trim()) return true;
    const needle = search.toLowerCase();
    return id.toLowerCase().includes(needle) || JSON.stringify(value).toLowerCase().includes(needle);
  });

  useEffect(() => {
    const id = items.some((item) => item.id === selectedId) ? selectedId : items[0]?.id ?? "";
    if (id !== selectedId) setSelectedId(id);
    const item = items.find((candidate) => candidate.id === id);
    setEditor(item ? JSON.stringify(item.value, null, 2) : "");
  }, [section, selectedId, items]);

  function parsedCurrent(): unknown {
    try {
      return JSON.parse(editor);
    } catch (error) {
      throw new Error(`Invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  function applyEditor(): ContentIndex {
    if (!selectedId) return draft;
    const next = replaceSectionItem(draft, section, selectedId, parsedCurrent());
    validateEditableContent(next);
    setDraft(next);
    setStatus(`Applied ${selectedId} to the Admin draft.`);
    return next;
  }

  function applyLive() {
    try {
      if (g.state.loop.activeTask) throw new Error("Stop the current task before swapping live content.");
      const next = applyEditor();
      if (!next.regions[g.state.loop.currentRegionId]) {
        throw new Error(`The current region ${g.state.loop.currentRegionId} must still exist.`);
      }
      g.content = cloneContent(next);
      g.notify();
      setStatus("Applied live. Current save/state was kept; content definitions changed immediately.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    }
  }

  function saveAndReload() {
    try {
      const next = applyEditor();
      saveStoredContentOverride(next);
      window.location.reload();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    }
  }

  function resetOverride() {
    if (!window.confirm("Discard the browser content override and return to repository JSON? Your game save is not deleted.")) return;
    clearStoredContentOverride();
    window.location.reload();
  }

  async function copyFullJson() {
    try {
      const next = applyEditor();
      await navigator.clipboard.writeText(JSON.stringify(next, null, 2));
      setStatus("Copied the full resolved content JSON to the clipboard.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    }
  }

  async function importFile(file: File | undefined) {
    if (!file) return;
    try {
      const parsed = validateEditableContent(JSON.parse(await file.text()));
      setDraft(cloneContent(parsed));
      setSelectedId("");
      setStatus(`Imported ${file.name} into the Admin draft. Save & reload when ready.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    }
  }

  const mastery = draft.balance.mastery;
  const groupCfg = mastery.groups[simGroup];
  const taskSpeed = masteryCurveSpeed(effectiveExactReps(taskReps, mastery.task), mastery.task);
  const broadSpeed = masteryCurveSpeed(groupReps, {
    maxSpeed: groupCfg?.maxSpeed ?? mastery.group.maxSpeed,
    softCapReps: groupCfg?.softCapReps ?? mastery.group.softCapReps,
  });
  const combined = Math.min(mastery.totalMaxSpeed, taskSpeed * broadSpeed);

  return (
    <div className="view admin-view">
      <h2 className="screen-title">Admin · Content Studio</h2>
      <div className="card">
        <h3>Framework authoring</h3>
        <div className="dim">
          The repository baseline is ordinary JSON: <code>core.json</code>, <code>prologue-expansion.json</code>,{" "}
          <code>story/*.json</code>, <code>balance.json</code> and <code>framework.json</code>.
          This studio edits the resolved content the engine is currently using, so locations, routes,
          actions, timings, mastery groups, events, dialogue, lore, schools and generators can all be
          changed without rebuilding first.
        </div>
        <div className="method-btns" style={{ marginTop: 10 }}>
          <button className="small" onClick={applyLive}>Apply live</button>
          <button className="small primary" onClick={saveAndReload}>Save browser override & reload</button>
          <button className="small" onClick={() => downloadJson("loopbound-content.json", draft)}>Export full JSON</button>
          <button className="small" onClick={copyFullJson}>Copy full JSON</button>
          <label className="small admin-file-button">
            Import full JSON
            <input type="file" accept="application/json,.json" onChange={(event) => void importFile(event.target.files?.[0])} />
          </label>
          {hasStoredContentOverride() && <button className="small danger" onClick={resetOverride}>Reset to repository JSON</button>}
        </div>
        <div className="hint" style={{ marginTop: 8 }}>
          {hasStoredContentOverride() ? "Browser override is active." : "Using repository content; no browser override is saved."}
          {" "}Live apply is for testing. Save & reload makes the override survive refreshes.
        </div>
        {status && <div className="admin-status" style={{ marginTop: 8 }}>{status}</div>}
      </div>

      <div className="card">
        <h3>Diminishing-return simulator</h3>
        <div className="dim" style={{ marginBottom: 8 }}>
          Exact-task familiarity grows quickly and stops improving at its finite endpoint; broad family familiarity grows slowly. Their speeds multiply,
          then stop at the total speed cap. Edit the actual curves under Balance & mastery.
        </div>
        <div className="admin-sim-grid">
          <label>Task reps<input type="number" min="0" step="0.25" value={taskReps} onChange={(e) => setTaskReps(Number(e.target.value))} /></label>
          <label>Group reps<input type="number" min="0" step="0.25" value={groupReps} onChange={(e) => setGroupReps(Number(e.target.value))} /></label>
          <label>Group<select value={simGroup} onChange={(e) => setSimGroup(e.target.value)}>{Object.entries(mastery.groups).map(([id, def]) => <option key={id} value={id}>{def.displayName}</option>)}</select></label>
          <div className="admin-sim-result">
            <strong>{combined.toFixed(2)}× total</strong>
            <span>{taskSpeed.toFixed(2)}× task · {broadSpeed.toFixed(2)}× group</span>
          </div>
        </div>
      </div>

      <div className="admin-editor-grid">
        <div className="card admin-browser">
          <h3>Content</h3>
          <select value={section} onChange={(e) => { setSection(e.target.value as Section); setSelectedId(""); setSearch(""); }}>
            {SECTIONS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          <input placeholder="Filter ids or text…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginTop: 8 }} />
          <div className="admin-item-list">
            {filtered.map((item) => (
              <button key={item.id} className={selectedId === item.id ? "active" : ""} onClick={() => setSelectedId(item.id)}>{item.id}</button>
            ))}
          </div>
        </div>

        <div className="card admin-json-editor">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", marginBottom: 8 }}>
            <h3>{selectedId || "Nothing selected"}</h3>
            <button className="small" disabled={!selectedId} onClick={() => {
              try { applyEditor(); } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
            }}>Apply to draft</button>
          </div>
          <textarea spellCheck={false} value={editor} onChange={(e) => setEditor(e.target.value)} />
          {section === "actions" && selectedId && (
            <div className="hint" style={{ marginTop: 8 }}>
              Action mastery fields: <code>masteryGroup</code>, <code>taskMasteryId</code>, <code>taskRepGain</code>, <code>groupRepGain</code>.
              Method-level overrides live under <code>method.mastery</code>. Base duration is <code>baseTimeCostSec</code>.
            </div>
          )}
          {section === "regions" && selectedId && (
            <div className="hint" style={{ marginTop: 8 }}>
              Map placement is <code>mapPosition: {`{ x, y }`}</code>. Routes are the <code>travelEdges</code> array.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
