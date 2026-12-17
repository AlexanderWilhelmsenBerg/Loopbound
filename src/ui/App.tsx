import { formatWorldTime } from "../engine/worldTime";
import { useEffect, useRef, useState } from "react";
import { game, useGameRev } from "./gameInstance";
import { fmt, fmtLoopTime } from "../engine/num";
import { isSkillKnown } from "../engine/skills";
import { focusedTrainingSpeed } from "../engine/modifiers";
import { trackingIntroduced } from "./worldIntel";
import { formatHealth, healthSeverity } from "../engine/health";
import {
  activeCatastropheDeadlineProjection,
  loopStateValue,
  resolveDeadlineProjection,
} from "../engine/deadlines";
import {
  formatNeed,
  hydrationState,
  resolvedSurvivalResource,
  satietyState,
} from "../engine/survival";
import { Sprite } from "./Sprite";
import { WorldView } from "./views/WorldView";
import { MapView } from "./views/MapView";
import { SchoolsView } from "./views/SchoolsView";
import { MemoryView } from "./views/MemoryView";
import { JournalView } from "./views/JournalView";
import { SettingsView } from "./views/SettingsView";
import { DialogueOverlay } from "./overlays/DialogueOverlay";
import { SummaryModal } from "./overlays/SummaryModal";
import { ConfirmDialog } from "./overlays/ConfirmDialog";
import { menuLogo, navigationImage } from "./menuTheme";
import { focusWorldTask } from "./focusWorldTask";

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
  const [tab, setTab] = useState<Tab>(() => import.meta.env.DEV &&
    new URLSearchParams(location.search).has("studio") ? "settings" : "world");
  const [routeFocus, setRouteFocus] = useState<string>();
  const [worldFocus, setWorldFocus] = useState<string>();
  const [focusInkcap, setFocusInkcap] = useState(false);
  const [confirmation, setConfirmation] = useState<"loop" | "save" | null>(null);
  const [eraseStatus, setEraseStatus] = useState<"ready" | "working" | "failed">("ready");
  const g = game();
  const summaryOpen = g.summary !== null;
  useEffect(() => {
    g.setConfirmationPending(confirmation !== null && !summaryOpen);
    return () => g.setConfirmationPending(false);
  }, [confirmation, g, summaryOpen]);

  // A journal topic announces itself with a toast, and a toast a player misses
  // is a piece of story they never learn exists. The count is not persisted:
  // an unread marker that survives a reload would need a per-loop state field
  // and a repair() default, which is more than a tab badge is worth.
  const journalFound = g.state.loop.journalGainedThisLoop.length;
  const [journalSeen, setJournalSeen] = useState(0);
  useEffect(() => {
    setJournalSeen((seen) => Math.min(seen, journalFound));
  }, [journalFound]);
  useEffect(() => {
    if (tab === "world" && worldFocus) {
      const plan = g.compoundActionPlans().find(p => p.preparationId === worldFocus || p.finishId === worldFocus);
      focusWorldTask(document.getElementById(`world-action-${worldFocus}`) ??
        (plan ? document.getElementById("world-sequence-" + plan.id) : null));
    }
  }, [tab, worldFocus]);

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
      <TopBar inert={summaryOpen} onReset={() => setConfirmation("loop")} />
      <main className="main" inert={summaryOpen ? true : undefined}>
        <div className="view" style={{ marginBottom: 14 }}>
          <CharacterPanel />
        </div>

        {tab === "world" && <WorldView />}
        {tab === "map" && <MapView initialRegionId={routeFocus} onOpenJournal={() => { setFocusInkcap(true); setTab("journal"); }} />}
        {tab === "schools" && <SchoolsView />}
        {tab === "memory" && <MemoryView />}
        {tab === "journal" && <JournalView
          focusInkcap={focusInkcap}
          onOpenRoute={(id) => { setRouteFocus(id); setTab("map"); }}
          onOpenAction={(id) => { setWorldFocus(id); setTab("world"); }}
          onReadNotes={setJournalSeen}
        />}
        {tab === "settings" && <SettingsView onWipe={() => setConfirmation("save")} />}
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
            onClick={() => { setRouteFocus(undefined); setWorldFocus(undefined); setFocusInkcap(false); setTab(t.id); }}
          >
            {navigationImage(t.id) ? <img className="tab-art" alt="" src={navigationImage(t.id)} /> : <span className="glyph">{t.glyph}</span>}
            <span>{t.id === "memory" && (trackingIntroduced(g) || Object.values(g.content.skills).some((skill) => isSkillKnown(g.state, skill.id))) ? "Learning" : t.label}</span>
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
      {confirmation && !summaryOpen && (
        <ConfirmDialog
          title={confirmation === "loop" ? "End this loop?" : "Erase this save?"}
          description={confirmation === "loop"
            ? "You’ll keep your experience and knowledge. Your supplies and position will reset."
            : "This permanently erases your character, loops, and journal."}
          confirmLabel={confirmation === "loop" ? "End loop" : eraseStatus === "working" ? "Erasing…" : "Erase save"}
          busy={eraseStatus === "working"}
          error={eraseStatus === "failed" ? "The save could not be erased. Try again or cancel." : undefined}
          onCancel={() => {
            setConfirmation(null);
            setEraseStatus("ready");
          }}
          onConfirm={async () => {
            if (confirmation === "loop") {
              setConfirmation(null);
              g.voluntaryReset();
              return;
            }
            setEraseStatus("working");
            if (await g.wipeSave()) {
              setConfirmation(null);
              setEraseStatus("ready");
            } else {
              setEraseStatus("failed");
            }
          }}
        />
      )}
      <Toasts />
    </div>
  );
}

function NeedMeter({
  label,
  value,
  state,
  icon,
}: {
  label: "Hydration" | "Satiety";
  value: number;
  state: string;
  icon: string;
}) {
  const shown = formatNeed(value);
  const intensity = value <= 0 ? "critical" : value <= 40 ? "low" : value < 70 ? "warning" : "ok";
  return (
    <div className={`need-status need-${intensity}`}>
      <div className="need-status-line">
        <strong>
          <span aria-hidden="true">{icon}</span> {label} {shown}/100
        </strong>
        <span className="need-state">{state}</span>
      </div>
      <div
        className="need-bar"
        role="progressbar"
        aria-label={`${label}: ${shown} of 100, ${state}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.max(0, Math.min(100, value))}
        aria-valuetext={`${shown} of 100, ${state}`}
      >
        <div className="fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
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
  const hydrationSemantic =
    loop.hydration <= 0 && !loop.activeTask
      ? "Dehydrated"
      : hydrationState(loop.hydration);
  const satietySemantic =
    loop.satiety <= 0 && !loop.activeTask
      ? "Starving"
      : satietyState(loop.satiety);
  const survivalStockKey = Object.values(g.content.resources)
    .filter((resource) => resource.survival !== undefined)
    .map((resource) => `${resource.id}:${loop.resources[resource.id]?.toString() ?? "0"}`)
    .join("|");
  const previousNeeds = useRef({
    loopNumber: loop.loopNumber,
    hydration: hydrationSemantic,
    satiety: satietySemantic,
  });
  const [survivalAnnouncement, setSurvivalAnnouncement] = useState("");
  const terminalState = loopStateValue(g.state, g.content, "terminal_coupling");
  const terminalProjection = resolveDeadlineProjection(
    g.state,
    g.content,
    "deadline_terminal_coupling"
  );
  const couplingFailureKnown = loop.worldState.terminal_coupling_observed === true ||
    g.state.flags.deadline_terminal_exact_known === true;
  const rescueContextKnown =
    g.state.persistent.journal.topics.includes("topic_ritual_anchor") ||
    terminalState === "prevented" || terminalProjection.stage === "approximate" || terminalProjection.stage === "exact";
  const rescueStatus =
    terminalState === "prevented"
      ? `${g.friendName()} safe this loop · terminal coupling prevented`
      : terminalState === "coupled" && couplingFailureKnown
        ? `Terminal coupling completed · ${g.friendName()} could not be saved${terminalProjection.text && !terminalProjection.exact ? ` · ${terminalProjection.text}` : ""}`
        : rescueContextKnown
          ? terminalProjection.stage === "exact" || terminalProjection.stage === "approximate"
            ? `Rescue · ${terminalProjection.text}`
            : "Rescue · terminal timing unknown"
          : null;
  const rescueCountdown = terminalProjection.stage === "exact" && terminalProjection.targetSec !== null
    ? ` · ${fmtLoopTime(Math.ceil(terminalProjection.targetSec - loop.inLoopClockSec))} left`
    : null;
  const previousRescueStatus = useRef({
    loopNumber: loop.loopNumber,
    text: rescueStatus,
  });
  const [rescueAnnouncement, setRescueAnnouncement] = useState("");

  useEffect(() => {
    g.discloseSurvivalFromState();
  }, [
    g,
    loop.healthDisclosed,
    loop.hydration,
    loop.satiety,
    loop.loopNumber,
    survivalStockKey,
  ]);

  useEffect(() => {
    const previous = previousNeeds.current;
    if (previous.loopNumber !== loop.loopNumber) {
      previousNeeds.current = {
        loopNumber: loop.loopNumber,
        hydration: hydrationSemantic,
        satiety: satietySemantic,
      };
      setSurvivalAnnouncement("");
      return;
    }

    const changes: string[] = [];
    const hydrationOrder = [
      "Hydrated",
      "Thirsty",
      "Dehydrated",
      "Dehydrated — Health falling",
    ];
    const satietyOrder = [
      "Fed",
      "Hungry",
      "Starving",
      "Starving — Health falling",
    ];
    const hydrationWorsened =
      hydrationOrder.indexOf(hydrationSemantic) >
      hydrationOrder.indexOf(previous.hydration);
    const satietyWorsened =
      satietyOrder.indexOf(satietySemantic) >
      satietyOrder.indexOf(previous.satiety);
    if (
      loop.hydrationDisclosed &&
      previous.hydration !== hydrationSemantic &&
      hydrationWorsened
    ) {
      changes.push(`Hydration: ${hydrationSemantic}.`);
    }
    if (
      loop.satietyDisclosed &&
      previous.satiety !== satietySemantic &&
      satietyWorsened
    ) {
      changes.push(`Satiety: ${satietySemantic}.`);
    }
    previousNeeds.current = {
      loopNumber: loop.loopNumber,
      hydration: hydrationSemantic,
      satiety: satietySemantic,
    };
    if (changes.length > 0) setSurvivalAnnouncement(changes.join(" "));
  }, [
    hydrationSemantic,
    satietySemantic,
    loop.hydrationDisclosed,
    loop.satietyDisclosed,
    loop.loopNumber,
  ]);

  useEffect(() => {
    const previous = previousRescueStatus.current;
    if (previous.loopNumber !== loop.loopNumber) {
      previousRescueStatus.current = { loopNumber: loop.loopNumber, text: rescueStatus };
      setRescueAnnouncement("");
      return;
    }
    if (rescueStatus && rescueStatus !== previous.text) {
      setRescueAnnouncement(rescueStatus);
    }
    previousRescueStatus.current = { loopNumber: loop.loopNumber, text: rescueStatus };
  }, [loop.loopNumber, rescueStatus]);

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
  const trainingPlayback = focusedTrainingSpeed(g.content, task);
  const taskMethod =
    task?.kind === "action"
      ? (g.content.actions[task.id]?.methods.find(
          (m) => m.id === task.methodId,
        ) ?? g.content.actions[task.id]?.methods[0])
      : null;
  const forcedAction = g.forcedAction();
  const canStopTask =
    !forcedAction &&
    (task?.kind === "study" || task?.kind === "travel" || !taskMethod?.committed);
  const takingDamage =
    task?.kind === "action" &&
    (task.healthLostThisAttempt ?? 0) > 0 &&
    taskMethod?.danger !== undefined;
  const survivalPressure =
    loop.healthDisclosed &&
    loop.activeTask !== null &&
    (loop.hydration <= 0 || loop.satiety <= 0);
  const survivalPressureText =
    loop.hydration <= 0 && loop.satiety <= 0
      ? "Dehydration and starvation are reducing Health"
      : loop.hydration <= 0
        ? "Dehydration is reducing Health"
        : "Starvation is reducing Health";
  const carriedSupplies = Object.values(g.content.resources).flatMap((resource) => {
    const survival = resolvedSurvivalResource(resource);
    const quantity = loop.resources[resource.id];
    if (!survival || !quantity || quantity.lte(0)) return [];
    return [{ resource, survival, quantity }];
  });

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
              {(takingDamage || survivalPressure || severity === "Critical") && (
                <div className="health-alert">
                  {takingDamage && <span>⚠ Taking damage</span>}
                  {survivalPressure && <span>⚠ {survivalPressureText}</span>}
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

          {(loop.hydrationDisclosed || loop.satietyDisclosed) && (
            <div className="needs-grid" aria-label="Survival needs">
              {loop.hydrationDisclosed && (
                <NeedMeter
                  label="Hydration"
                  value={loop.hydration}
                  state={hydrationSemantic}
                  icon="💧"
                />
              )}
              {loop.satietyDisclosed && (
                <NeedMeter
                  label="Satiety"
                  value={loop.satiety}
                  state={satietySemantic}
                  icon="◒"
                />
              )}
            </div>
          )}

          {rescueStatus && (
            <div className="rescue-status" aria-label={rescueStatus + (rescueCountdown ?? "")}>
              <strong>{g.template(rescueStatus)}{rescueCountdown}</strong>
            </div>
          )}
          <div
            className="visually-hidden rescue-announcement"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {g.template(rescueAnnouncement)}
          </div>

          {carriedSupplies.length > 0 && (
            <div className="supplies" aria-label="Carried supplies">
              <strong className="supplies-title">Supplies</strong>
              <div className="supply-list">
                {carriedSupplies.map(({ resource, survival, quantity }) => {
                  const disclosed =
                    survival.need === "hydration"
                      ? loop.hydrationDisclosed
                      : loop.satietyDisclosed;
                  const needValue = loop[survival.need];
                  const canUse = disclosed && needValue < 100 && quantity.gte(1);
                  return (
                    <div className="supply-row" key={resource.id}>
                      <span className="supply-name">
                        <span aria-hidden="true">{resource.icon}</span>{" "}
                        {resource.displayName} ×{fmt(quantity)}
                      </span>
                      {disclosed && (
                        <span className="supply-detail">
                          +{survival.restoreAmount}{" "}
                          {survival.need === "hydration" ? "Hydration" : "Satiety"} ·{" "}
                          {survival.usePolicy === "routine" ? "routine" : "protected"}
                        </span>
                      )}
                      {canUse && (
                        <button
                          className="small supply-use"
                          onClick={() => g.useSurvivalResource(resource.id)}
                        >
                          {survival.need === "hydration" ? "Drink" : "Eat"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div
            className="visually-hidden survival-announcement"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {survivalAnnouncement}
          </div>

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
                {trainingPlayback > 1 && (
                  <div className="task-method">Focused training · {trainingPlayback.toFixed(1)}× playback</div>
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
              ) : forcedAction ? (
                <span className="hint">
                  Forced encounter — resolve {g.template(forcedAction.displayName)}
                </span>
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

function TopBar({ inert = false, onReset }: { inert?: boolean; onReset: () => void }) {
  useGameRev();
  const g = game();
  const loop = g.state.loop;
  const firstBoundLoop =
    loop.loopNumber === 1 && g.state.flags["wore_amulet_once"] === true;
  const catastropheForecast = activeCatastropheDeadlineProjection(g.state, g.content);

  return (
    <header className="topbar" inert={inert ? true : undefined}>
      {Object.values(g.content.resources)
        .filter(
          (r) =>
            r.survival === undefined &&
            (r.showFromStart || (loop.resources[r.id]?.gt(0) ?? false)),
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
          {g.state.flags.wore_amulet_once
            ? formatWorldTime(loop.inLoopClockSec)
            : "Before noon"}
        </span>
        {catastropheForecast &&
          catastropheForecast.stage !== "unknown" &&
          catastropheForecast.text && (
            <span className="res-chip catastrophe-forecast">
              {catastropheForecast.stage === "exact" && catastropheForecast.targetSec !== null
                ? `World ends in ${fmtLoopTime(Math.ceil(catastropheForecast.targetSec - loop.doomClock.elapsedSec))} · ${catastropheForecast.text}`
                : `Forecast · ${catastropheForecast.text}`}
            </span>
          )}
        <button
          className="small danger"
          disabled={firstBoundLoop}
          title={
            firstBoundLoop
              ? "The first bound loop must end in death before voluntary resets make sense."
              : "Voluntary reset — keep retained experience, magic aptitude and knowledge"
          }
          onClick={onReset}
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
  const [pacingPreset, setPacingPreset] = useState<"standard" | "shortClock">("standard");
  return (
    <div className="charselect">
      <h1>{menuLogo ? <img src={menuLogo} alt="Loopbound" /> : "LOOPBOUND"}</h1>
      <p className="tagline">
        Your best friend has been taken. In the woods there is an amulet, and
        the amulet is patient. Every meaningful attempt can teach. Every loop,
        you come back knowing more.
      </p>
      <fieldset className="pacing-choice" aria-describedby="pacing-choice-help">
        <legend>Loop pacing</legend>
        <label>
          <input type="radio" name="pacing" checked={pacingPreset === "standard"}
            onChange={() => setPacingPreset("standard")} />
          Standard
        </label>
        <label>
          <input type="radio" name="pacing" checked={pacingPreset === "shortClock"}
            onChange={() => setPacingPreset("shortClock")} />
          Short clock (experimental)
        </label>
        <p className="hint" id="pacing-choice-help">
          The short clock leaves less time to finish a route. Your choice stays with this save.
        </p>
      </fieldset>
      <p className="dim">Who are you?</p>
      <div className="genders">
        <button className="primary" onClick={() => g.selectGender("boy", pacingPreset)}>
          A boy
        </button>
        <button className="primary" onClick={() => g.selectGender("girl", pacingPreset)}>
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
