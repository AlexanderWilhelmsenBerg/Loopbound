import { useEffect, useRef, useState } from "react";
import { game, useGameRev } from "./gameInstance";
import { fmt, fmtLoopTime } from "../engine/num";
import { isSkillKnown } from "../engine/skills";
import { formatHealth, healthSeverity } from "../engine/health";
import { Sprite } from "./Sprite";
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
  { id: "memory", glyph: "⚔", label: "Mastery" },
  { id: "journal", glyph: "📖", label: "Journal" },
  { id: "settings", glyph: "⚙", label: "Settings" },
];

export function App() {
  useGameRev();
  const [tab, setTab] = useState<Tab>("world");
  const g = game();
  const summaryOpen = g.summary !== null;

  // A journal topic announces itself with a toast, and a toast a player misses
  // is a piece of story they never learn exists. The count is not persisted:
  // an unread marker that survives a reload would need a per-loop state field
  // and a repair() default, which is more than a tab badge is worth.
  const journalFound = g.state.loop.journalGainedThisLoop.length;
  const [journalSeen, setJournalSeen] = useState(0);
  useEffect(() => {
    // min() for the loop reset, when the count drops back to zero beneath us.
    setJournalSeen((seen) =>
      tab === "journal" ? journalFound : Math.min(seen, journalFound),
    );
  }, [tab, journalFound]);

  if (!g.state.meta.protagonistGender) {
    return <CharacterSelect />;
  }

  return (
    <div
      className={`app ${g.state.settings.reduceMotion ? "reduce-motion" : ""} ${g.state.settings.colorblindSafe ? "cb-safe" : ""}`}
      style={{
        ["--text-scale" as string]: g.state.settings.textScale,
        fontSize: `calc(15px * ${g.state.settings.textScale})`,
      }}
    >
      <TopBar inert={summaryOpen} />
      <main className="main" inert={summaryOpen ? true : undefined}>
        <div className="view" style={{ marginBottom: 14 }}>
          <CharacterPanel />
        </div>

        {tab === "world" && <WorldView />}
        {tab === "map" && <MapView />}
        {tab === "schools" && <SchoolsView />}
        {tab === "memory" && <MemoryView />}
        {tab === "journal" && <JournalView />}
        {tab === "settings" && <SettingsView />}
      </main>
      <nav
        className="tabs"
        aria-label="Game screens"
        inert={summaryOpen ? true : undefined}
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? "active" : ""}
            aria-current={tab === t.id ? "page" : undefined}
            onClick={() => setTab(t.id)}
          >
            <span className="glyph">{t.glyph}</span>
            <span>{t.id === "memory" && Object.values(g.content.skills).some((skill) => isSkillKnown(g.state, skill.id)) ? "Learning" : t.label}</span>
            {t.id === "journal" && journalFound > journalSeen && (
              <span
                className="badge"
                aria-label={`${journalFound - journalSeen} unread`}
              >
                {journalFound - journalSeen}
              </span>
            )}
          </button>
        ))}
      </nav>
      <DialogueOverlay />
      <SummaryModal />
      <Toasts />
    </div>
  );
}

function CharacterPanel() {
  useGameRev();
  const g = game();
  const loop = g.state.loop;
  const severity = healthSeverity(loop.health);
  const previousHealth = useRef({
    loopNumber: loop.loopNumber,
    health: loop.health,
    severity,
  });
  const [healthAnnouncement, setHealthAnnouncement] = useState("");

  useEffect(() => {
    const previous = previousHealth.current;
    const current = {
      loopNumber: loop.loopNumber,
      health: loop.health,
      severity,
    };

    if (previous.loopNumber !== loop.loopNumber || !loop.healthDisclosed) {
      previousHealth.current = current;
      setHealthAnnouncement("");
      return;
    }

    let announcement = "";
    if (loop.health < previous.health) {
      if (previous.health >= 100 && loop.health < 100) {
        announcement =
          severity === "Critical"
            ? "Health lost. Health is Critical."
            : "Health lost. You are Injured.";
      } else if (previous.severity !== severity && severity === "Critical") {
        announcement = "Health is Critical.";
      } else if (previous.severity === "Healthy" && severity === "Injured") {
        announcement = "You are Injured.";
      }
    } else if (loop.health > previous.health) {
      announcement = `Health recovered to ${formatHealth(loop.health)} of 100. ${severity}.`;
    }

    previousHealth.current = current;
    if (announcement) setHealthAnnouncement(announcement);
  }, [loop.health, loop.healthDisclosed, loop.loopNumber, severity]);
  const region = g.content.regions[loop.currentRegionId];
  const task = loop.activeTask;
  const taskMethod =
    task?.kind === "action"
      ? (g.content.actions[task.id]?.methods.find(
          (m) => m.id === task.methodId,
        ) ?? g.content.actions[task.id]?.methods[0])
      : null;
  const canStopTask =
    task?.kind === "study" || task?.kind === "travel" || !taskMethod?.committed;
  const takingDamage =
    task?.kind === "action" &&
    (task.healthLostThisAttempt ?? 0) > 0 &&
    taskMethod?.danger !== undefined;

  return (
    <div className="card status-strip">
      <div className="region-head">
        <Sprite />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="region-title">{region?.displayName}</div>

          {loop.healthDisclosed && (
            <div className={`health-status health-${severity.toLowerCase()}`}>
              <div className="health-status-line">
                <strong>
                  <span aria-hidden="true">♥</span>{" "}
                  {formatHealth(loop.health)}/100 Health
                </strong>
                <span className="health-severity">{severity}</span>
              </div>
              <div
                className="health-bar"
                role="progressbar"
                aria-label={`Health: ${formatHealth(loop.health)} of 100, ${severity}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.max(0, Math.min(100, loop.health))}
              >
                <div
                  className="fill"
                  style={{ width: `${Math.max(0, Math.min(100, loop.health))}%` }}
                />
              </div>
              {(takingDamage || severity === "Critical") && (
                <div className="health-alert">
                  {takingDamage && <span>⚠ Taking damage</span>}
                  {severity === "Critical" && <strong>Critical Health</strong>}
                </div>
              )}
              <div
                className="visually-hidden health-announcement"
                role="status"
                aria-live="polite"
                aria-atomic="true"
              >
                {healthAnnouncement}
              </div>
            </div>
          )}

          {task ? (
            <div
              style={{
                marginTop: 12,
                display: "flex",
                gap: 8,
                alignItems: "center",
              }}
            >
              <div className="task-progress" style={{ flex: 1, minWidth: 0 }}>
                <div className="task-bar">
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
                    {task.totalLoopSec > 0
                      ? ` — ${fmtLoopTime(task.remainingLoopSec)} left`
                      : " (ongoing)"}
                  </div>
                </div>
                {task.kind === "action" && taskMethod && (
                  <div className="task-method">Approach: {taskMethod.label}</div>
                )}
              </div>
              {canStopTask ? (
                <button
                  className="small"
                  onClick={() =>
                    task.kind === "study" ? g.stopStudy() : g.cancelTask()
                  }
                >
                  Stop
                </button>
              ) : (
                <span className="hint">Committed</span>
              )}
            </div>
          ) : (
            <div className="hint" style={{ marginTop: 10 }}>
              ⏸ Time is waiting. The loop clock only moves while you act, travel
              or study.
            </div>
          )}
        </div>
      </div>

      {g.offlineReport && (
        <div className="offline-banner" style={{ marginTop: 10 }}>
          <span>
            While you were away ({fmtLoopTime(g.offlineReport.awayRealSec)}{" "}
            real), your active task advanced{" "}
            {fmtLoopTime(g.offlineReport.loopSecAdvanced)}.
          </span>
          <button className="small" onClick={() => g.dismissOfflineReport()}>
            OK
          </button>
        </div>
      )}
    </div>
  );
}

function formatWorldClock(sec: number): string {
  const elapsed = Math.max(0, Math.floor(sec));
  const day = Math.floor(elapsed / 86400) + 1;
  const hour = Math.floor((elapsed % 86400) / 3600);
  const minute = Math.floor((elapsed % 3600) / 60);
  return `Day ${day} · ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function TopBar({ inert = false }: { inert?: boolean }) {
  useGameRev();
  const g = game();
  const loop = g.state.loop;
  const firstBoundLoop =
    loop.loopNumber === 1 && g.state.flags["wore_amulet_once"] === true;

  return (
    <header className="topbar" inert={inert ? true : undefined}>
      {Object.values(g.content.resources)
        .filter(
          (r) => r.showFromStart || (loop.resources[r.id]?.gt(0) ?? false),
        )
        .map((r) => (
          <span className="res-chip" key={r.id} title={r.displayName}>
            <span className="icon">{r.icon}</span>
            <span>{fmt(loop.resources[r.id] ?? 0)}</span>
          </span>
        ))}
      <div className="loop-widget">
        <span className="loopnum">Loop {loop.loopNumber}</span>
        <span
          className="res-chip world-clock"
          title="World time — advances while you act, travel or study; idle menu time does not count."
        >
          {formatWorldClock(loop.inLoopClockSec)}
        </span>
        <button
          className="small danger"
          disabled={firstBoundLoop}
          title={
            firstBoundLoop
              ? "The first bound loop must end in death before voluntary resets make sense."
              : "Voluntary reset — keep retained experience, magic aptitude and knowledge"
          }
          onClick={() => {
            if (
              window.confirm(
                "Let go of this loop? Retained experience, magic aptitude and learned knowledge survive; resources and position reset.",
              )
            ) {
              g.voluntaryReset();
            }
          }}
          aria-label="Voluntary reset"
        >
          ↺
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
        Your best friend has been taken. In the woods there is an amulet, and
        the amulet is patient. Every meaningful attempt can teach. Every loop,
        you come back knowing more.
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
        Your best friend will be {"—"} well. You'll meet them. Briefly, the
        first time.
      </p>
    </div>
  );
}

function Toasts() {
  useGameRev();
  const g = game();
  if (g.toasts.length === 0) return null;
  return (
    <div className="toasts" role="status" aria-live="polite">
      {g.toasts.map((t) => (
        <div className="toast" key={t.id}>
          {g.template(t.text)}
        </div>
      ))}
    </div>
  );
}
