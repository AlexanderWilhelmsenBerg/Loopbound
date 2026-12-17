import { useEffect, useRef, useState } from "react";
import { journalOutcomes } from "../../content/journalOutcomes";
import { BANDIT_WATCH_TOPIC, campWatchForecast } from "../../engine/campWatch";
import { regionKnown } from "../../engine/LoopManager";
import { collectJournalChanges } from "../../engine/journalHistory";
import { taskRemembered } from "../../engine/taskMemory";
import type { LoopJournalChanges } from "../../model/types";
import { FieldLeads } from "./FieldLeads";
import { game, useGameRev } from "../gameInstance";
import { fmtLoopTime } from "../../engine/num";
import { resolveDeadlineProjection, safeDeadlineTimestampText } from "../../engine/deadlines";
import { journalQuestEntries, type JournalQuestEntry } from "../journalQuestView";
import { CastPortrait } from "../CastSprite";
import { journalPeopleEntries } from "../journalPeopleView";
import { journalSkillEntries } from "../journalSkillView";
import "./journal.css";

const CATEGORY_ORDER = ["intel", "people", "places", "lore"] as const;
const CATEGORY_LABELS: Record<string, string> = {
  intel: "Clues",
  people: "People",
  places: "Places",
  lore: "Lore",
};

const sections = ["Quests", "Skills", "Notes", "People", "Loops"] as const;
type Section = typeof sections[number];
type JournalLinks = {
  onOpenRoute?: (id: string) => void;
  onOpenAction?: (id: string) => void;
};

export function JournalView({ onOpenRoute, onOpenAction, onReadNotes, focusInkcap = false }: JournalLinks & {
  focusInkcap?: boolean;
  onReadNotes?: (count: number) => void;
} = {}) {
  useGameRev();
  const [section, setSection] = useState<Section>(focusInkcap ? "Notes" : "Quests");
  const noteCount = game().state.loop.journalGainedThisLoop.length;
  useEffect(() => {
    if (section === "Notes") onReadNotes?.(noteCount);
  }, [section, noteCount, onReadNotes]);
  return (
    <div className="view journal-view">
      <h2 className="screen-title">Journal</h2>
      <div className="journal-sections" role="group" aria-label="Journal sections">
        {sections.map((item) => (
          <button key={item} type="button" aria-pressed={section === item} onClick={() => setSection(item)}>{item}</button>
        ))}
      </div>
      {section === "Quests" && <QuestPage onOpenRoute={onOpenRoute} onOpenAction={onOpenAction} />}
      {section === "Skills" && <SkillsPage onOpenAction={onOpenAction} />}
      {section === "Notes" && <NotesPage onOpenRoute={onOpenRoute} focusInkcap={focusInkcap} />}
      {section === "People" && <PeoplePage onOpenRoute={onOpenRoute} />}
      {section === "Loops" && <LoopPage />}
    </div>
  );
}

function SkillsPage({ onOpenAction }: Pick<JournalLinks, "onOpenAction">) {
  const skills = journalSkillEntries(game());
  if (!skills.length) return <p className="dim">Finish a first attempt to record what you learned and where to practise.</p>;
  return (
    <div className="journal-page">
      {skills.map(({ id, name, rank, learn, practice, teachers, technique, action }) => (
        <section key={id} className="card journal-skill" aria-label={name}>
          <h3>{name} <span className="dim">· {rank}</span></h3>
          <dl>
            <dt>How to learn</dt><dd>{learn}</dd>
            <dt>Practice</dt><dd>{practice}</dd>
            <dt>Who can help</dt>{teachers.map(teacher => <dd key={teacher}>{teacher}</dd>)}
            {technique && <><dt>{technique.name}</dt><dd>{technique.description}</dd></>}
          </dl>
          {action && onOpenAction && (
            <button type="button" onClick={() => onOpenAction(action.id)}>Show task · {game().template(action.displayName)}</button>
          )}
        </section>
      ))}
    </div>
  );
}

function PeoplePage({ onOpenRoute }: Pick<JournalLinks, "onOpenRoute">) {
  const g = game();
  const people = journalPeopleEntries(g);
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const matches = people.filter(person => person.name.toLocaleLowerCase().includes(query));
  return (
    <div className="journal-page">
      {people.length > 1 && (
        <label className="journal-search">
          <span>Find a person</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
      )}
      {matches.length === 0 && <p className="dim">{people.length ? "No names match." : "Names you learn will appear here."}</p>}
      {matches.map(({ id, name, friend, meeting, place, notes }) => (
        <section key={id} className="card journal-person" aria-label={name}>
          {meeting && <CastPortrait actor={id} />}
          <h3>{name}</h3>
          {friend && <p>My best friend</p>}
          {meeting && (
            <div className="journal-quest-route">
              <p className="dim">Last spoke {place && <>in <strong>{g.template(place.displayName)}</strong> </>}· {meeting.loopNumber === g.state.loop.loopNumber ? "This loop" : `Loop ${meeting.loopNumber}`}</p>
              {place && place.id !== g.state.loop.currentRegionId && onOpenRoute && (
                <button type="button" onClick={() => onOpenRoute(place.id)}>Show last location</button>
              )}
            </div>
          )}
          {notes.map(note => (
            <details key={note.id}>
              <summary>{g.template(note.title)}</summary>
              <p>{g.template(note.entryText)}</p>
            </details>
          ))}
        </section>
      ))}
    </div>
  );
}

const questLabels = {
  active: "Next step",
  waiting: "Waiting",
  nextLoop: "Next loop",
  done: "Done this loop",
  learned: "Remembered",
} as const;

function QuestPage(links: JournalLinks) {
  const g = game();
  const { main, side } = journalQuestEntries(g);
  const deadline = main?.id === "rescue" && main.status === "active"
    ? resolveDeadlineProjection(g.state, g.content, "deadline_terminal_coupling").text
    : null;
  const active = side.filter((q) => q.status !== "done" && q.status !== "learned");
  const finished = side.filter((q) => q.status === "done" || q.status === "learned");
  const completed = Object.values(g.content.actions).filter((action) => taskRemembered(g.state, g.content, action));
  return (
    <div className="journal-page">
      {main && <section className="card journal-main-quest" aria-label="Main quest">
        <QuestEntry key={main.id} entry={main} main deadline={deadline} {...links} />
      </section>}
      <FieldLeads />
      {(active.length > 0 || finished.length > 0) && (
        <section className="card journal-quest-list" aria-label="Side quests">
          <h3>Side quests</h3>
          {active.map((entry) => <QuestEntry key={entry.id} entry={entry} {...links} />)}
          {finished.length > 0 && (
            <details>
              <summary>Done or remembered ({finished.length})</summary>
              {finished.map((entry) => <QuestEntry key={entry.id} entry={entry} {...links} />)}
            </details>
          )}
        </section>
      )}
      {completed.length > 0 && (
        <section className="card" aria-label="Completed tasks">
          <details>
            <summary>Completed tasks ({completed.length})</summary>
            <ul className="journal-completed-tasks">
              {completed.map((action) => (
                <li key={action.id}>
                  <strong>{g.template(action.displayName)}</strong>
                  <span className="dim"> · {g.template(g.content.regions[action.regionId].displayName)}</span>
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}
    </div>
  );
}

function QuestEntry({ entry, main, deadline, onOpenAction, onOpenRoute }: JournalLinks & {
  entry: JournalQuestEntry;
  main?: boolean;
  deadline?: string | null;
}) {
  const g = game();
  const { destination, actionId, methods, story } = entry;
  const showsSupplies = methods.some(method => method.supplies.length > 0);
  const links = { onOpenAction, onOpenRoute };
  return (
    <details className="journal-quest" open={main || undefined}>
      <summary className="journal-quest-summary">
        <span className="journal-quest-heading">
          <span className="journal-quest-title">{g.template(entry.title)}</span>
          <span className={`journal-quest-status ${entry.status}`}>{questLabels[entry.status]}</span>
        </span>
        <span className="journal-objective">{g.template(entry.text)}</span>
      </summary>
      <div className="journal-quest-body">
        {destination && (
          <div className="journal-quest-route">
            <p>
              <strong>{destination.name}</strong>
              {destination.here && " · Here"}
              {destination.blocked ? " · Route blocked this loop" : destination.firstLeg && ` · Via ${destination.firstLeg}`}
            </p>
            <QuestJump actionId={actionId} destination={destination} {...links} />
          </div>
        )}
        {entry.hint && <p className="journal-hint"><strong>Hint</strong> {g.template(entry.hint)}</p>}
        {entry.preparing.length > 0 && (
          <div className="journal-requirements">
            <h4>Gather for this quest</h4>
            <SupplyList supplies={entry.preparing} {...links} />
          </div>
        )}
        {showsSupplies && (
          <div className="journal-requirements">
            <h4>Items for this step</h4>
            {methods.map(method => (
              <div key={method.id} className="journal-supply-method">
                {methods.length > 1 && <strong>{g.template(method.name)}</strong>}
                {method.supplies.length > 0
                  ? <SupplyList supplies={method.supplies} {...links} />
                  : <p className="dim">No items consumed.</p>}
              </div>
            ))}
          </div>
        )}
        {entry.detail && <p className="journal-step-detail dim">{g.template(entry.detail)}</p>}
        {deadline && <p className="hint">{deadline}</p>}
        {story.length > 0 && (
          <details className="journal-quest-story">
            <summary>Quest story</summary>
            <ol>
              {story.map((note, index) => (
                <li key={index}>
                  {note.title && <strong>{g.template(note.title)}</strong>}
                  <p>{g.template(note.text)}</p>
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>
    </details>
  );
}

function QuestJump({ destination, actionId, onOpenAction, onOpenRoute, source = false }: JournalLinks & {
  destination?: JournalQuestEntry["destination"];
  actionId?: string;
  source?: boolean;
}) {
  if (actionId && onOpenAction) {
    return <button type="button" onClick={() => onOpenAction(actionId)}>{source ? "Show source action" : "Show action"}</button>;
  }
  if (destination && !destination.here && onOpenRoute) {
    return <button type="button" onClick={() => onOpenRoute(destination.id)}>{source ? "Show source route" : "Show route"}</button>;
  }
  return null;
}

function SupplyList({ supplies, ...links }: JournalLinks & { supplies: JournalQuestEntry["preparing"] }) {
  const g = game();
  return (
    <ul className="journal-supplies">
      {supplies.map(supply => (
        <li key={supply.id}>
          <div className="journal-supply">
            <strong>{supply.amount} × {g.template(supply.name)}</strong>
            <span className={supply.ready || supply.paid ? "journal-packed" : "journal-missing"}>
              {supply.paid ? "Spent at start" : `${supply.held} carried · ${supply.ready ? "Ready" : "Still needed"}`}
            </span>
          </div>
          {supply.consumed && !supply.paid && <p className="dim">Used when you start</p>}
          {supply.sources.map((source, index) => (
            <div className="journal-supply-source" key={index}>
              <p>{g.template(source.text)}{source.destination && <span className="journal-source-place"> · {g.template(source.destination.name)}</span>}</p>
              <QuestJump source destination={source.destination} actionId={source.actionId} {...links} />
            </div>
          ))}
        </li>
      ))}
    </ul>
  );
}

function NotesPage({ onOpenRoute, focusInkcap }: Pick<JournalLinks, "onOpenRoute"> & { focusInkcap: boolean }) {
  const g = game();
  const journal = g.state.persistent.journal;
  const [search, setSearch] = useState("");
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

  const query = search.trim().toLocaleLowerCase();
  const matches = (...parts: string[]) => g.template(parts.join(" ")).toLocaleLowerCase().includes(query);
  const topics = journal.topics
    .filter((id) => !mergeInkcap || id !== inkcapId)
    .flatMap((id) => {
      const topic = g.content.journalTopics[id];
      const region = g.content.regions[journal.discoveredIn[id]]?.displayName ?? "";
      const extra = mergeInkcap && id === commissionId ? inkcap.entryText : "";
      return topic && matches(topic.title, topic.entryText, region, extra) ? [topic] : [];
    });
  const fragments = g.state.persistent.lore.flatMap((id) => {
    const frag = g.content.loreFragments[id];
    return frag && matches(frag.title, frag.text) ? [frag] : [];
  });

  return (
    <div className="journal-page">
      {journal.topics.length + g.state.persistent.lore.length > 0 && (
        <label className="journal-search">
          <span>Search notes</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
      )}
      {CATEGORY_ORDER.map((cat) => {
        const categoryTopics = topics.filter((topic) => topic.category === cat);
        if (categoryTopics.length === 0) return null;
        return (
          <section key={cat} className="card">
            <h3>{CATEGORY_LABELS[cat]}</h3>
            {categoryTopics.map((t) => (
              <div key={t.id} className="journal-topic">
                <div>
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
                </div>
              </div>
            ))}
          </section>
        );
      })}
      {topics.length === 0 && fragments.length === 0 && (
        <p className="dim">{query ? "No notes match your search." : "Discoveries you remember will appear here."}</p>
      )}

      {fragments.length > 0 && (
        <section className="card">
          <h3>Lore Fragments</h3>
          {fragments.map((frag) => (
              <div key={frag.id} className="journal-topic">
                <strong>{g.template(frag.title)}</strong>
                <div className="dim">{g.template(frag.text)}</div>
              </div>
          ))}
        </section>
      )}

      {!query && g.state.persistent.achievements.length > 0 && (
        <div className="card">
          <h3>Achievements</h3>
          <div className="dim">
            {g.state.persistent.achievements.map((a) => a.replace(/_/g, " ")).join(" · ")}
          </div>
        </div>
      )}

    </div>
  );
}

function LoopPage() {
  const g = game();
  const { loop, persistent } = g.state;
  const current = collectJournalChanges(loop);
  const history = [...persistent.loopHistory].reverse();
  const previous = history[0];
  const earlier = previous?.journalChanges;
  const pastOnly = earlier?.outcomeIds.filter((id) => !current.outcomeIds.includes(id)) ?? [];
  const hasCurrent = current.topicIds.length > 0 || current.loreIds.length > 0 || current.outcomeIds.length > 0;
  const causes = {
    death: "Died",
    voluntary_reset: "Reset",
    objective_complete: "Objective completed",
    doom_clock_expired: "World ended",
  };
  return (
    <div className="journal-page">
      <section className="card" aria-label="This loop">
        <h3>This loop · {loop.loopNumber}</h3>
        {hasCurrent ? <LoopChanges changes={current} previous={earlier?.outcomeIds} /> : (
          <p className="dim">No discoveries or quest events recorded yet.</p>
        )}
        {previous && pastOnly.length > 0 && <OutcomeList caption={`From Loop ${previous.loopNumber}`} ids={pastOnly} />}
      </section>
      {history.length > 0 && (
        <section className="card journal-history">
          <h3>Loop History</h3>
          {history.map((rec) => (
            <details className="journal-topic" key={rec.loopNumber}>
              <summary>
                <strong>Loop {rec.loopNumber}</strong>
                <span className="dim"> · {causes[rec.cause]} after {safeDeadlineTimestampText(g.state, g.content, rec.inLoopDurationSec, fmtLoopTime)}</span>
              </summary>
              <p className="dim">+{rec.muscleMemoryGained} muscle memory</p>
              {rec.journalChanges && <LoopChanges changes={rec.journalChanges} />}
              {rec.notable.length > 0 && <ul>{rec.notable.map((line, index) => <li key={index}>{g.template(line)}</li>)}</ul>}
            </details>
          ))}
        </section>
      )}
    </div>
  );
}

function OutcomeList({ caption, ids, previous }: { caption: string; ids: string[]; previous?: string[] }) {
  const g = game();
  const outcomes = ids.flatMap((id) => {
    const outcome = journalOutcomes.find((item) => item.id === id);
    return outcome ? [outcome] : [];
  });
  return outcomes.length > 0 && <div className="journal-loop-list">
    <h4>{caption}</h4>
    <ul>{outcomes.map((outcome) => (
      <li key={outcome.id}>{g.template(outcome.text)} {previous?.includes(outcome.id) && <span className="dim">Also happened last loop</span>}</li>
    ))}</ul>
  </div>;
}

function LoopChanges({ changes, previous }: { changes: LoopJournalChanges; previous?: string[] }) {
  const g = game();
  const learned = [
    ...changes.topicIds.map((id) => ({ id, title: g.content.journalTopics[id]?.title })),
    ...changes.loreIds.map((id) => ({ id, title: g.content.loreFragments[id]?.title })),
  ].flatMap(({ id, title }) => title ? [{ id, title }] : []);
  return (
    <>
      <OutcomeList caption="What happened" ids={changes.outcomeIds} previous={previous} />
      {learned.length > 0 && (
        <div className="journal-loop-list">
          <h4>Knowledge to carry forward</h4>
          <ul>{learned.map(({ id, title }) => <li key={id}>{g.template(title)}</li>)}</ul>
        </div>
      )}
    </>
  );
}
