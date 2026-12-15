import { useState } from "react";
import { game, useGameRev } from "../gameInstance";
import { fmtLoopTime } from "../../engine/num";
import { AdminView } from "./AdminView";
import { BLADE_STYLES } from "../../model/types";
import { bladeLayer, bladeNames, clips, columns, rows, size, sourceCell } from "../playerAnimation";

export function SettingsView({ onWipe }: { onWipe: () => void }) {
  useGameRev();
  const g = game();
  const s = g.state.settings;
  const [importBlob, setImportBlob] = useState("");
  const [importMsg, setImportMsg] = useState("");
  // The Content Studio is a development tool. It lives here, behind a click,
  // rather than spending one of six slots in the player's navigation bar.
  const [showAdmin, setShowAdmin] = useState(() => import.meta.env.DEV &&
    new URLSearchParams(location.search).has("studio"));

  const setSetting = <K extends keyof typeof s>(key: K, value: (typeof s)[K]) => {
    g.state.settings[key] = value;
    g.notify();
    void g.save();
  };

  return (
    <div className="view">
      <h2 className="screen-title">Settings</h2>

      <div className="card">
        <h3>Accessibility</h3>
        <div className="action-row">
          <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={s.reduceMotion}
              onChange={(e) => setSetting("reduceMotion", e.target.checked)}
            />
            Reduce motion (disables sprite animation & pulses)
          </label>
        </div>
        <div className="action-row">
          <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={s.colorblindSafe}
              onChange={(e) => setSetting("colorblindSafe", e.target.checked)}
            />
            Colorblind-safe palette (status colors become blue/orange)
          </label>
        </div>
        <div className="action-row">
          <label>
            Text size{" "}
            <select
              value={s.textScale}
              onChange={(e) => setSetting("textScale", Number(e.target.value))}
            >
              <option value={0.9}>Small</option>
              <option value={1}>Default</option>
              <option value={1.15}>Large</option>
              <option value={1.3}>Extra large</option>
            </select>
          </label>
        </div>
      </div>

      {(g.state.flags.known_old_campsite_sword || g.state.loop.worldState.has_sword) && (
        <section className="card" aria-labelledby="blade-title">
          <h3 id="blade-title">Blade appearance</h3>
          <p className="dim">Changes how your sword looks when carried. The choice lasts across loops and leaves combat unchanged.</p>
          <div className="blade-choices">
            {BLADE_STYLES.map((style) => {
              const { url, variant, count } = bladeLayer(style);
              const { x, y } = sourceCell(clips.armed.start, variant);
              const selected = s.bladeStyle === style;
              return (
                <button key={style} type="button" aria-pressed={selected}
                  onClick={() => setSetting("bladeStyle", style)}>
                  <svg aria-hidden="true" viewBox={`${x + 18} ${y + 7} 40 40`} width="56" height="56" overflow="hidden">
                    <image href={url} className="pixel-art" width={columns * size} height={rows * size * count} />
                  </svg>
                  <span>{selected && <span aria-hidden="true">✓ </span>}{bladeNames[style]}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="card">
        <h3>Audio</h3>
        <div className="dim" style={{ marginBottom: 8 }}>
          Music/SFX loops ship in a later content drop (spec §11.6); the cue system is already wired —
          current cue: <em>{g.currentMusicCue || "none"}</em>.
        </div>
        <div className="action-row">
          <label>
            Music volume{" "}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.musicVolume}
              onChange={(e) => setSetting("musicVolume", Number(e.target.value))}
            />
          </label>
        </div>
        <div className="action-row">
          <label>
            SFX volume{" "}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.sfxVolume}
              onChange={(e) => setSetting("sfxVolume", Number(e.target.value))}
            />
          </label>
        </div>
        <div className="action-row">
          <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={s.reduceAudio}
              onChange={(e) => setSetting("reduceAudio", e.target.checked)}
            />
            Reduce audio (single bed track, no layered stems)
          </label>
        </div>
      </div>

      <div className="card">
        <h3>Save</h3>
        <div className="dim" style={{ marginBottom: 8 }}>
          Autosaves every 30s, on loop reset, and when the app is backgrounded. Offline progress is
          capped at {fmtLoopTime(g.content.balance.offlineCapRealSec)} real time.
        </div>
        <div className="method-btns">
          <button
            onClick={async () => {
              const blob = g.exportSave();
              try {
                await navigator.clipboard.writeText(blob);
                setImportMsg("Save copied to clipboard.");
              } catch {
                setImportMsg("Clipboard blocked — use the download instead.");
              }
              const a = document.createElement("a");
              a.href = URL.createObjectURL(new Blob([blob], { type: "text/plain" }));
              a.download = `loopbound-save-${Date.now()}.txt`;
              a.click();
              URL.revokeObjectURL(a.href);
            }}
          >
            Export save
          </button>
          <button
            className="danger"
            onClick={onWipe}
          >
            Wipe save
          </button>
        </div>
        <div style={{ marginTop: 10 }}>
          <textarea
            placeholder="Paste an exported save here to import…"
            value={importBlob}
            onChange={(e) => setImportBlob(e.target.value)}
            style={{
              width: "100%",
              minHeight: 70,
              background: "var(--bg-raise2)",
              color: "var(--text)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              padding: 8,
            }}
          />
          <div className="method-btns" style={{ marginTop: 6 }}>
            <button
              className="small"
              disabled={!importBlob.trim()}
              onClick={() => {
                const ok = g.importSave(importBlob);
                setImportMsg(ok ? "Save imported." : "Import failed — is that a full exported save?");
                if (ok) setImportBlob("");
              }}
            >
              Import save
            </button>
            {importMsg && <span className="hint">{importMsg}</span>}
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Developer</h3>
        <div className="dim">
          The Content Studio edits the resolved content this running game is using — locations,
          actions, timings, events and dialogue. Nothing here is part of the game.
        </div>
        <div className="method-btns" style={{ marginTop: 10 }}>
          <button className="small" onClick={() => setShowAdmin((open) => !open)}>
            {showAdmin ? "Hide Content Studio" : "Open Content Studio"}
          </button>
        </div>
      </div>

      {showAdmin && <AdminView />}

      <div className="card">
        <h3>About</h3>
        <div className="dim">
          LOOPBOUND — a time-loop incremental. Content packs loaded:{" "}
          {g.content.packs.join(", ")}. Playing as a {g.state.meta.protagonistGender}; best friend:{" "}
          {g.friendName()}. Total playtime {fmtLoopTime(g.state.meta.totalPlaytimeSec)} (real),{" "}
          {g.state.meta.totalLoops} loops lived.
        </div>
      </div>
    </div>
  );
}
