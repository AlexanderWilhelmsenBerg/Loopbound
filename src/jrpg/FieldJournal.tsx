import { useState } from "react";
import { names } from "./content";
import { timeLeft, type Journey } from "./game";
import { entries, sections, type Section } from "./journalEntries";
import "./journal.css";

type Props = {
  state: Journey;
  moving: boolean;
  onMotion: () => void;
  sound: boolean;
  onSound: () => void;
  resume: () => void;
  rewind: () => void;
  title: () => void;
};
export function Journal({ state: s, moving, onMotion, sound, onSound, resume, rewind, title }: Props) {
  const [section, select] = useState<Section>("Quests");
  return (
    <div className="veil journal-veil">
      <section className="journal" aria-label="Journal">
        <header>
          <h2>Journal</h2>
          <span>{names[s.zone]}</span>
          <small>
            Loop {s.loop} · {timeLeft(s)} min
          </small>
        </header>
        <nav aria-label="Journal sections">
          {sections.map((tab) => (
            <button key={tab} aria-pressed={tab === section} onClick={() => select(tab)}>
              {tab}
            </button>
          ))}
        </nav>
        <div className="leaves" key={section} tabIndex={0} role="region" aria-label={section}>
          {entries(s, section).map((item) => (
            <article key={item.title}>
              {item.portrait && <i className="portrait" data-who={item.portrait} aria-hidden="true" />}
              <div>
                <div className="entry-title">
                  <h3>{item.title}</h3>
                  {item.label && <small>{item.label}</small>}
                </div>
                <p>{item.text}</p>
              </div>
            </article>
          ))}
          {section === "Quests" && (
            <p className="instructions">
              Tap a trail or drag the stick to move. Press A near a glint to interact. Walking and actions
              spend time. On a keyboard, use arrows or WASD, E to act and J for the journal.
            </p>
          )}
        </div>
        <footer>
          <button onClick={resume}>Resume</button>
          <button onClick={onSound}>Sound {sound ? "on" : "off"}</button>
          <button aria-pressed={moving} onClick={onMotion}>
            Scenery {moving ? "on" : "off"}
          </button>
          <button onClick={rewind}>Rewind</button>
          <button onClick={title}>Title</button>
        </footer>
      </section>
    </div>
  );
}
