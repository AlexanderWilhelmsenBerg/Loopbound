import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { CastFrame } from "../CastFrame";
import { type CastId, type CastLook, options, recipes } from "../cast";
import manifest from "../art/player/clips.json";
import "./workshop.css";

const idle = manifest.clips.idle;
const fields = { head: "Head", hat: "Headwear", outfit: "Outfit", coat: "Outer layer", prop: "Equipment" };
const ids = Object.keys(recipes) as CastId[];
const label = (id: string) => id.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ")
  .replace(/\b\w/g, letter => letter.toUpperCase()) || "None";

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Workshop() {
  const [actor, setActor] = useState<CastId>("sentry");
  const [looks, setLooks] = useState(recipes);
  const look = looks[actor];
  const [playing, setPlaying] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [frame, setFrame] = useState(idle.still);
  const [left, setLeft] = useState(false);
  const [times, setTimes] = useState(idle.times);
  const [id, setId] = useState<string>(actor);
  const valid = /^[a-z][a-z0-9_]*$/.test(id);

  useEffect(() => {
    if (!playing) return;
    const timeout = window.setTimeout(() => setFrame((frame + 1) % times.length), times[frame]);
    return () => window.clearTimeout(timeout);
  }, [playing, frame, times]);

  function choose(next: CastId) {
    setActor(next);
    setId(next);
  }
  function change(next: CastLook) {
    setLooks({ ...looks, [actor]: next });
  }

  return (
    <main>
      <header>
        <div><small>Loopbound &nbsp; / &nbsp; Art tools</small><h1>Character workshop</h1></div>
        <span className="badge">Act I &nbsp; · &nbsp; {ids.length} characters</span>
      </header>
      <div className="workspace">
        <aside>
          <h2>Cast</h2>
          <div className="roster">
            {ids.map(name => (
              <button key={name} aria-pressed={name === actor} onClick={() => choose(name)}>
                <svg viewBox="-18 -57 40 38" width="40" height="38" aria-hidden="true">
                  <CastFrame look={looks[name]} frame={idle.still} />
                </svg>
                {label(name)}
              </button>
            ))}
          </div>
        </aside>
        <section className="preview">
          <div className="row">
            <h2>{label(actor)}</h2>
            <button onClick={() => setLeft(!left)} aria-pressed={left}>Flip view</button>
          </div>
          <div className="stage">
            <svg viewBox="-48 -66 96 74" role="img" aria-label="Idle preview">
              <ellipse rx="15" ry="2.5" cy="-1" fill="#16252a" opacity=".52" />
              <g transform={left ? "scale(-1 1)" : undefined}><CastFrame look={look} frame={frame} /></g>
            </svg>
          </div>
          <div className="row">
            <button className="primary" onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>
            <span>Idle &nbsp; · &nbsp; {frame + 1} / {times.length}</span>
            <span>{(times.reduce((sum, t) => sum + t, 0) / 1000).toFixed(2)} s</span>
          </div>
          <div className="strip" aria-label="Idle frames" role="group">
            {times.map((time, index) => (
              <button key={index} aria-label={"Frame " + (index + 1)} aria-pressed={index === frame}
                onClick={() => { setPlaying(false); setFrame(index); }}>
                <svg viewBox="-23 -58 50 61" aria-hidden="true"><CastFrame look={look} frame={index} /></svg>
                {time}
              </button>
            ))}
          </div>
          <label className="timing">Frame hold (ms)
            <input type="range" min={50} max={1000} step={10} value={times[frame]} disabled={playing}
              onChange={e => setTimes(times.map((t, i) => i === frame ? e.target.valueAsNumber : t))} />
          </label>
          <div className="row">
            <button onClick={() => setTimes(idle.times)}>Reset timing</button>
            <button onClick={() => download("idle-times", times)}>Export timing</button>
          </div>
        </section>
        <section className="wardrobe">
          <h2>Layers</h2>
          {(Object.keys(fields) as (keyof CastLook)[]).map(slot => (
            <label key={slot}>{fields[slot]}
              <select value={look[slot]} onChange={e => change({ ...look, [slot]: e.target.value })}>
                {options[slot].map(value => <option key={value} value={value}>{label(value)}</option>)}
              </select>
            </label>
          ))}
          <button onClick={() => { change(recipes[actor]); setId(actor); }}>Reset layers</button>
          <hr />
          <label>Character ID
            <input value={id} onChange={e => setId(e.target.value)} aria-invalid={!valid} spellCheck={false} />
          </label>
          {!valid && <p role="alert">Start with a lowercase letter. Use lowercase letters, numbers and underscores.</p>}
          <button className="primary" disabled={!valid} onClick={() => download(id, { [id]: look })}>Export character</button>
        </section>
      </div>
      <footer>Pick a frame to pause and adjust its timing. Edits stay in this tab until you reload. Export to keep a copy.</footer>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Workshop />);
