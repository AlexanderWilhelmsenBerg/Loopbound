import { useEffect, useRef } from "react";
import { BANDIT_WATCH_TOPIC, campWatchForecast } from "../../engine/campWatch";
import { regionKnown } from "../../engine/LoopManager";
import { FieldLeads } from "./FieldLeads";
import { game, useGameRev } from "../gameInstance";
import { fmtLoopTime } from "../../engine/num";
import { safeDeadlineTimestampText } from "../../engine/deadlines";

const CATEGORY_ORDER = ["intel", "people", "places", "lore"] as const;
const CATEGORY_LABELS: Record<string, string> = {
  intel: "Intel",
  people: "People",
  places: "Places",
  lore: "Lore",
};

/** Journal (spec §9.6, §11.2.7): persistent, route-independent knowledge.
 *  Every topic is tagged with the region where it was first learned. */
export function JournalView({ onOpenRoute, focusInkcap = false }: { onOpenRoute?: (id: string) => void; focusInkcap?: boolean } = {}) {
  useGameRev();
  const g = game();
  const journal = g.state.persistent.journal;
  const inkcapId = "topic_silver_gill_inkcap";
  const commissionId = "topic_sema_commission";
  const inkcap = journal.topics.includes(inkcapId) ? g.content.journalTopics[inkcapId] : null;
  const mergeInkcap = inkcap && journal.topics.includes(commissionId);
  const learnedInkcapThisLoop = g.state.loop.journalGainedThisLoop.includes(inkcapId);
  const knowsHollow = regionKnown(g.state, g.content, "amulet_hollow");
  const inkcapNote = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focusInkcap) inkcapNote.current?.focus();
  }, [focusInkcap]);

  return (
    <div className="view">
      <h2 className="screen-title">Journal</h2>
      <p className="dim">
        What you know, across every divergent loop. Different routes can teach the same truth — it
        only has to be learned once, ever.
      </p>

      <FieldLeads />

      {CATEGORY_ORDER.map((cat) => {
        const topics = journal.topics
          .filter((id) => !mergeInkcap || id !== inkcapId)
          .map((id) => g.content.journalTopics[id])
          .filter((t) => t && t.category === cat);
        if (topics.length === 0) return null;
        return (
          <div key={cat} className="card">
            <h3>{CATEGORY_LABELS[cat]}</h3>
            {topics.map((t) => (
              <div key={t.id} className="journal-topic">
                <div>
                  <span className="cat-tag">{CATEGORY_LABELS[t.category]}</span>
                  {t.evidenceKind && (
                    <span className="evidence-kind">{t.evidenceKind}</span>
                  )}
                  <strong>{g.template(t.title)}</strong>
                </div>
                <div className="dim">{g.template(t.entryText)}</div>
                {t.id === BANDIT_WATCH_TOPIC && <p className="hint">{campWatchForecast(g.state)}</p>}
                {inkcap && (t.id === commissionId || (t.id === inkcapId && !mergeInkcap)) && (
                  <div ref={inkcapNote} tabIndex={-1} className={learnedInkcapThisLoop ? "journal-update new" : "journal-update"}>
                    {learnedInkcapThisLoop && <strong>Learned this loop: </strong>}
                    {t.id === commissionId && <span>{g.template(inkcap.entryText)} </span>}
                    {knowsHollow && onOpenRoute && (
                      <button type="button" className="small" onClick={() => onOpenRoute("amulet_hollow")}>
                        Show inkcap patch on Routes
                      </button>
                    )}
                  </div>
                )}
                <div className="where">
                  Learned in {g.content.regions[journal.discoveredIn[t.id]]?.displayName ?? "the field"}
                  {journal.discoveredVia[t.id] ? ` — ${journal.discoveredVia[t.id].replace(/^evt_/, "").replace(/_/g, " ")}` : ""}
                </div>
              </div>
            ))}
          </div>
        );
      })}
      {journal.topics.length === 0 && (
        <div className="card dim">Empty. Listen, scout, eavesdrop — the world is full of things worth knowing twice.</div>
      )}

      {g.state.persistent.lore.length > 0 && (
        <div className="card">
          <h3>Lore Fragments</h3>
          {g.state.persistent.lore.map((id) => {
            const frag = g.content.loreFragments[id];
            if (!frag) return null;
            return (
              <div key={id} className="journal-topic">
                <strong>{g.template(frag.title)}</strong>
                <div className="dim">{g.template(frag.text)}</div>
              </div>
            );
          })}
        </div>
      )}

      {g.state.persistent.achievements.length > 0 && (
        <div className="card">
          <h3>Achievements</h3>
          <div className="dim">
            {g.state.persistent.achievements.map((a) => a.replace(/_/g, " ")).join(" · ")}
          </div>
        </div>
      )}

      {g.state.persistent.loopHistory.length > 0 && (
        <div className="card">
          <h3>Loop History</h3>
          {[...g.state.persistent.loopHistory]
            .reverse()
            .slice(0, 12)
            .map((rec) => (
              <div key={rec.loopNumber} className="journal-topic">
                <strong>Loop {rec.loopNumber}</strong>{" "}
                <span className="dim">
                  — {rec.cause.replace(/_/g, " ")} after {safeDeadlineTimestampText(g.state, g.content, rec.inLoopDurationSec, fmtLoopTime)}; +{rec.muscleMemoryGained} muscle memory
                </span>
                {rec.notable.length > 0 && <div className="where">{rec.notable.map((n) => g.template(n)).join(" · ")}</div>}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
