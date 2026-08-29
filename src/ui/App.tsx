import { useState } from "react";
import { game, useGameRev } from "./gameInstance";
import { fmt, fmtLoopTime } from "../engine/num";
import { WorldView } from "./views/WorldView";
import { MapView } from "./views/MapView";
import { SchoolsView } from "./views/SchoolsView";
import { MemoryView } from "./views/MemoryView";
import { JournalView } from "./views/JournalView";
import { SettingsView } from "./views/SettingsView";
import { DialogueOverlay } from "./overlays/DialogueOverlay";
import { SummaryModal } from "./overlays/SummaryModal";

type Tab = "world" | "map" | "schools" | "memory" | "journal" | "settings";

const TABS: { id: Tab; glyph: string; label: string }[] = [
  { id: "world", glyph: "🌲", label: "World" },
  { id: "map", glyph: "🗺", label: "Routes" },
  { id: "schools", glyph: "✦", label: "Schools" },
  { id: "memory", glyph: "✋", label: "Memory" },
  { id: "journal", glyph: "📖", label: "Journal" },
  { id: "settings", glyph: "⚙", label: "Settings" },
];

export function App() {
  useGameRev();
  const [tab, setTab] = useState<Tab>("world");
  const g = game();

  if (!g.state.meta.protagonistGender) {
    return <CharacterSelect />;
  }

  return (
    <div
      className={`app ${g.state.settings.reduceMotion ? "reduce-motion" : ""} ${g.state.settings.colorblindSafe ? "cb-safe" : ""}`}
      style={{ ["--text-scale" as string]: g.state.settings.textScale }}
    >
      <TopBar />
      <main className="main">
        {tab === "world" && <WorldView />}
        {tab === "map" && <MapView />}
        {tab === "schools" && <SchoolsView />}
        {tab === "memory" && <MemoryView />}
        {tab === "journal" && <JournalView />}
        {tab === "settings" && <SettingsView />}
      </main>
      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? "active" : ""}
            onClick={() => setTab(t.id)}
          >
            <span className="glyph">{t.glyph}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
      <DialogueOverlay />
      <SummaryModal />
      <Toasts />
    </div>
  );
}

function TopBar() {
  useGameRev();
  const g = game();
  const loop = g.state.loop;
  const remaining = loop.doomClock.totalDurationSec - loop.doomClock.elapsedSec;
  // A zero/absent totalDurationSec would make pct NaN, and every comparison
  // against NaN is false — the clock would render permanently "critical".
  const pct = loop.doomClock.totalDurationSec > 0 ? remaining / loop.doomClock.totalDurationSec : 1;
  const doomClass = pct > 0.25 ? "calm" : pct > 0.1 ? "warn" : "critical";

  return (
    <header className="topbar">
      {Object.values(g.content.resources)
        .filter((r) => r.showFromStart || (loop.resources[r.id]?.gt(0) ?? false))
        .map((r) => (
          <span className="res-chip" key={r.id} title={r.displayName}>
            <span className="icon">{r.icon}</span>
            <span>{fmt(loop.resources[r.id] ?? 0)}</span>
          </span>
        ))}
      <span className="res-chip" title="Muscle Memory (spend in the Memory tree)">
        <span className="icon">✋</span>
        <span>{fmt(g.state.persistent.muscleMemory.points)}</span>
      </span>
      <div className="loop-widget">
        <span className="loopnum">Loop {loop.loopNumber}</span>
        <span className={`doom ${doomClass}`} title="Doom clock — the ritual completes when this reaches zero. Fixed length, every loop.">
          ⏳ {fmtLoopTime(remaining)}
        </span>
        <button
          className="small danger"
          title="Voluntary reset — bank your Muscle Memory and start the loop over"
          onClick={() => {
            if (window.confirm("Let go of this loop? You keep Muscle Memory, Aptitude and Journal knowledge — everything else resets.")) {
              g.voluntaryReset();
            }
          }}
        >
          ↺ Reset
        </button>
      </div>
    </header>
  );
}

function CharacterSelect() {
  useGameRev();
  const g = game();
  return (
    <div className="charselect">
      <h1>LOOPBOUND</h1>
      <p className="tagline">
        Your best friend has been taken. In the woods there is an amulet, and the amulet is patient.
        Every death is data. Every loop, you come back knowing more.
      </p>
      <p className="dim">Who are you?</p>
      <div className="genders">
        <button className="primary" onClick={() => g.selectGender("boy")}>
          A boy
        </button>
        <button className="primary" onClick={() => g.selectGender("girl")}>
          A girl
        </button>
      </div>
      <p className="hint">
        Your best friend will be {"—"} well. You'll meet them. Briefly, the first time.
      </p>
    </div>
  );
}

function Toasts() {
  useGameRev();
  const g = game();
  if (g.toasts.length === 0) return null;
  return (
    <div className="toasts">
      {g.toasts.map((t) => (
        <div className="toast" key={t.id}>
          {g.template(t.text)}
        </div>
      ))}
    </div>
  );
}
