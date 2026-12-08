import { fmtLoopTime } from "../../engine/num";
import { availableFieldLeads, pausedScrollWork } from "../fieldLeads";
import { game } from "../gameInstance";

/** Shown in the current site's World view and in Journal for any paused lead. */
export function FieldLeads({ hereOnly = false }: { hereOnly?: boolean }) {
  const g = game();
  const paused = pausedScrollWork(g, hereOnly);
  if (!paused.length) return null;
  const closed = paused.filter((item) => item.shut);
  const recoverable = paused.filter((item) => !item.shut);
  const alternatives = closed.length ? availableFieldLeads(g, pausedScrollWork(g).filter((item) => item.shut).map(x => x.school)) : [];
  const entries = (items: typeof paused) => (
    <ul>
      {items.map(({ school, place, next, clue, preparation }) => (
        <li key={school}>
          <strong>{g.template(place)} · {g.template(next)}</strong>
          {preparation.map(step => <div className="dim" key={step}>{g.template(step)}</div>)}
          {clue && <div className="dim">{g.template(clue)}</div>}
        </li>
      ))}
    </ul>
  );
  return (
    <section className="card" aria-label={closed.length ? "After a missed window" : "What the attempt taught you"}>
      {recoverable.length > 0 && <><h3>Continue the investigation</h3>{entries(recoverable)}</>}
      {closed.length > 0 && <><h3>When the site opens again</h3>{entries(closed)}</>}
      {alternatives.length > 0 && (
        <>
          <h3>Still worth doing this loop</h3>
          <p className="dim">From what you know now. Travel estimates don't include interruptions.</p>
          <ul>
            {alternatives.map(lead => (
              <li key={lead.actionId}>
                <strong>{g.template(lead.title)}</strong> in {g.template(lead.place)}
                {lead.firstLeg && ` via ${g.template(lead.firstLeg)}`} · about {fmtLoopTime(lead.seconds)}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
