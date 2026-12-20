import faces from "./art/faces.webp";
import { bitmap, whenReady } from "./environment";
import { sprite } from "./palette";
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { detectSaveAdapter, type SaveAdapter } from "../platform/saveAdapter";
import { names, notes, type Hero } from "./content";
import {
  approach,
  begin,
  ENEMY_HP,
  finale,
  friend,
  hasWon,
  heavy,
  inspect,
  MAX_HP,
  nearby,
  objective,
  readSave,
  rewind,
  slot,
  timeLeft,
  tracking,
  turn,
  type Cue,
  type Journey,
  type Result,
} from "./game";
import { Journal } from "./FieldJournal";
import { Field, TitleLandscape } from "./Field";
import { duration, Scene } from "./Scene";
import { preloadHollowActors } from "./HollowSceneActors";
import { isMuted, play, toggleMute } from "./sound";
import "@fontsource/pixelify-sans/latin-600.css";
import "@fontsource/alegreya/latin-600.css";
import "@fontsource/alegreya/latin-800.css";
import "./hollow.css";

function Portrait({ who }: { who: Hero | "Sentry" }) {
  return <i className="portrait" data-who={who} aria-hidden="true" />;
}
function Crest() {
  return (
    <svg className="crest" viewBox="0 0 120 40" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M0 20H41L51 10M120 20H79L69 10M14 24H38L49 30M106 24H82L71 30M60 6L74 20L60 34L46 20Z" />
      <path fill="currentColor" d="M60 0L64 16L80 20L64 24L60 40L56 24L40 20L56 16Z" />
      <path fill="var(--sea)" d="M60 12L66 20L60 28L54 20Z" />
    </svg>
  );
}
function Motes() {
  return (
    <div className="motes" aria-hidden="true">
      {Array.from({ length: 22 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            top: ((i * 19) % 100) + "%",
            animationDelay: -i * 0.76 + "s",
            animationDuration: 5 + (i % 5) + "s",
          }}
        />
      ))}
    </div>
  );
}
function Status({ s }: { s: Journey }) {
  return (
    <div className="status">
      <Portrait who={s.hero} />
      <div>
        <strong>{s.hero}</strong>
        <span>
          HP {s.hp}/{MAX_HP}
        </span>
        <div className="pips">
          {Array.from({ length: MAX_HP }, (_, i) => (
            <i key={i} data-on={i < s.hp} />
          ))}
        </div>
        <small>
          Tracking {tracking(s)} <em>✦</em> Water {s.water}
        </small>
      </div>
    </div>
  );
}
function Title({
  toggle,
  reduce,
  saved,
  choose,
  resume,
}: {
  reduce: boolean;
  toggle: () => void;
  saved: Journey | null;
  choose: (who: Hero) => void;
  resume: () => void;
}) {
  const [starting, set] = useState(!saved);
  return (
    <main className="title">
      <TitleLandscape reduce={reduce} />
      {!reduce && <Motes />}
      <div className="identity">
        <Crest />
        <div className="brand">LOOPBOUND</div>
        <h1>The Hollow</h1>
        {starting ? (
          <>
            <p>{saved ? "Replace this journey with a new one?" : "Choose your hero"}</p>
            <div className="heroes">
              {(["Wren", "Kestrel"] as const).map((who) => (
                <button key={who} onClick={() => choose(who)}>
                  <Portrait who={who} />
                  <span>{who}</span>
                </button>
              ))}
            </div>
            {saved && (
              <button className="link" onClick={() => set(false)}>
                Back
              </button>
            )}
          </>
        ) : (
          saved && (
            <>
              <p>
                {saved.hero} · Loop {saved.loop} · {names[saved.zone]}
              </p>
              <div className="choices">
                <button onClick={resume}>Continue</button>
                <button onClick={() => set(true)}>New game</button>
              </div>
            </>
          )
        )}
      </div>
      <button type="button" className="motion-control" aria-pressed={!reduce} onClick={toggle}>
        <svg
          viewBox="0 0 24 20"
          width="22"
          height="20"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          aria-hidden="true"
        >
          <path d="M2 6h10V2H8v2M0 10h21V5h-4v2M4 14h12v4h-4v-2" />
        </svg>
        Scenery {reduce ? "off" : "on"}
      </button>
    </main>
  );
}
function useSave(adapter: SaveAdapter | null, s: Journey | null) {
  const [failed, fail] = useState(!adapter);
  const pending = useRef(Promise.resolve());
  useEffect(() => {
    if (!s || !adapter) return;
    let written = false;
    const save = () => {
      if (written) return;
      written = true;
      const raw = JSON.stringify(s);
      pending.current = pending.current
        .then(() => adapter.save(slot, raw))
        .then(
          () => fail(false),
          () => fail(true),
        );
    };
    const timer = window.setTimeout(save, 150);
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", save);
    };
  }, [s, adapter]);
  return failed;
}

type Panel = "field" | "notes" | "dialogue" | "watch" | "rewind";
function App({ adapter, saved }: { adapter: SaveAdapter | null; saved: Journey | null }) {
  const [s, update] = useState<Journey | null>(saved);
  const [title, showTitle] = useState(true);
  const [panel, show] = useState<Panel>("field");
  const [sound, setSound] = useState(!isMuted());
  const [message, say] = useState<Result>();
  const [anim, animate] = useState<Cue>();
  const [motion] = useState(() => matchMedia("(prefers-reduced-motion: reduce)"));
  const [reduce, setReduce] = useState(motion.matches);
  // Some Android WebViews report reduced motion for the whole session.
  // Let the player opt into scenery without changing the system preference,
  // character animations, gameplay timing or saved journey.
  const [override, setOverride] = useState<boolean>();
  const moving = override ?? !reduce;
  const toggle = () => setOverride((value) => (value === undefined ? reduce : undefined));
  useEffect(() => {
    const sheet = bitmap(faces);
    const load = () => {
      const atlas = sheet.source;
      if (!atlas) return;
      const icons = sprite(atlas, [0, 0, atlas.width, atlas.height], 40, "portrait");
      document.documentElement.style.setProperty("--portraits", "url(" + icons.toDataURL() + ")");
    };
    return whenReady([sheet], load);
  }, []);
  useEffect(() => {
    function changed() {
      setReduce(motion.matches);
      setOverride(undefined);
    }
    motion.addEventListener("change", changed);
    return () => motion.removeEventListener("change", changed);
  }, [motion]);
  const failed = useSave(adapter, s === saved ? null : s);
  const isField = !!s && !title && !s.ending && !s.battle && panel === "field" && !anim;
  const advance = useCallback((state: Journey) => update(state), []);
  const go = (result: Result) => {
    update(result.state);
    say(result);
    play(result.cue ?? (result.reward ? "found" : "menu"));
    if (result.cue && result.cue !== "ready") animate(result.cue);
    show(
      result.state.ending ? "field" : result.scene === "watch" ? "watch" : result.text ? "dialogue" : "field",
    );
  };
  useEffect(() => {
    if (!anim) return;
    const timer = window.setTimeout(() => animate(undefined), reduce ? 420 : duration(anim));
    return () => clearTimeout(timer);
  }, [anim, reduce]);
  useEffect(() => {
    if (s) preloadHollowActors(s.hero === "Wren" ? "girl" : "boy");
  }, [s?.hero]);
  function dismiss() {
    play("menu");
    show("field");
    say(undefined);
  }
  function action() {
    if (!s || !isField) return;
    if (!nearby(s)) {
      go({ state: s, text: objective(s) });
      return;
    }
    go(inspect(s));
  }
  function menu() {
    play("menu");
    show("notes");
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || anim) return;
      if (document.activeElement?.matches(".leaves") && ["ArrowUp", "ArrowDown", "Space"].includes(e.code))
        return;
      const buttons = [...document.querySelectorAll<HTMLButtonElement>("main button:not(:disabled)")];
      if (!isField && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.code)) {
        e.preventDefault();
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const delta = e.code === "ArrowLeft" || e.code === "ArrowUp" ? -1 : 1;
        buttons[index === -1 ? 0 : (index + delta + buttons.length) % buttons.length]?.focus();
      }
      if (e.repeat) return;
      if (e.code === "Escape" || e.code === "KeyM" || e.code === "KeyJ") {
        if (isField) menu();
        else if (!title && !s?.ending && !s?.battle) dismiss();
      }
      if (["KeyE", "Space", "Enter"].includes(e.code)) {
        if (
          e.code !== "KeyE" &&
          document.activeElement instanceof HTMLButtonElement &&
          document.activeElement.matches(":focus-visible")
        )
          return;
        e.preventDefault();
        if (isField) action();
        else if (
          document.activeElement instanceof HTMLButtonElement &&
          document.activeElement.matches(":focus-visible")
        )
          document.activeElement.click();
        else (document.querySelector<HTMLButtonElement>(".commands button:enabled") ?? buttons[0])?.click();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const error = failed && <div role="alert">Couldn’t save. Keep the game open.</div>;
  if (title || !s)
    return (
      <>
        <Title
          toggle={toggle}
          reduce={!moving}
          saved={s}
          choose={(who) => {
            const state = begin(who);
            showTitle(false);
            go({ state, text: notes.opening(friend(state)) });
          }}
          resume={() => {
            showTitle(false);
            show(s?.battle ? "watch" : "field");
            play("menu");
          }}
        />
        {error}
      </>
    );
  const watch = panel === "watch" || !!s.battle || (s.ending && (anim || s.ending === "lost"));
  const scene = watch ? "watch" : panel === "dialogue" ? message?.scene : undefined;
  const won = hasWon(s);
  const startLoop = () => {
    const next = rewind(s);
    go({
      state: next,
      text: objective(next),
      reward: `Loop ${next.loop}  ·  Memories kept`,
    });
  };
  return (
    <main className="game" data-zone={s.zone}>
      {scene ? (
        <Scene
          key={anim ?? "idle"}
          hero={s.hero}
          scene={scene}
          moving={moving}
          reduce={reduce}
          cue={anim ?? (scene === "spring" ? "gather" : "ready")}
        />
      ) : (
        <Field
          key={s.zone}
          state={s}
          enabled={isField}
          moving={moving}
          paused={panel === "notes" || panel === "rewind" || !!s.ending}
          update={advance}
          action={action}
          reduce={reduce}
        />
      )}
      {!scene && moving && isField && <Motes />}
      <Status s={s} />
      <div className="clock">
        <div>
          <span>Loop {s.loop}</span>
          <strong>{timeLeft(s)} min</strong>
        </div>
        {isField && (
          <button onClick={menu} aria-label="Journal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M3 5Q8 3 12 6Q16 3 21 5V19Q16 17 12 20Q8 17 3 19ZM12 6V20M6 9H9M6 12H9M15 9H18M15 12H18" />
            </svg>
          </button>
        )}
      </div>
      {isField && (
        <aside key={"name-" + s.zone} className="area">
          {names[s.zone]}
        </aside>
      )}
      {anim ? (
        <div role="status" className="outcome">
          {anim === "gather"
            ? "Filling water"
            : anim === "stealth"
              ? "Sneak past"
              : anim === "spellcast_evocation"
                ? "Evocation"
                : message?.reward}
        </div>
      ) : s.ending ? (
        <section className="box ending">
          <h2>{won ? "Beyond the gate" : s.ending === "lost" ? "The amulet stirs" : "Dusk falls"}</h2>
          <p>
            {finale(s)}{" "}
            {won
              ? `${friend(s)}’s trail goes on. This is where the Hollow chapter ends.`
              : "I keep my memories and skills."}
          </p>
          <div className="choices">
            <button onClick={startLoop}>{won ? "Play another loop" : "Wake at camp"}</button>
            <button onClick={() => showTitle(true)}>Title screen</button>
          </div>
        </section>
      ) : panel === "dialogue" ? (
        <section className="box speech">
          <Portrait who={s.hero} />
          <div>
            <h2>{s.hero}</h2>
            <p>{message?.text}</p>
            {message?.reward && <strong>{message.reward}</strong>}
          </div>
          <button onClick={dismiss} aria-label="Continue">
            ▶
          </button>
        </section>
      ) : panel === "notes" ? (
        <Journal
          state={s}
          resume={dismiss}
          rewind={() => show("rewind")}
          title={() => showTitle(true)}
          moving={moving}
          onMotion={toggle}
          sound={sound}
          onSound={() => {
            toggleMute();
            setSound(!isMuted());
          }}
        />
      ) : panel === "rewind" ? (
        <div className="veil">
          <section className="box notes">
            <h2>Return to the fire?</h2>
            <p>Keep skills and clues. Lose water, gear and this loop’s progress.</p>
            <div className="choices">
              <button onClick={menu}>Stay here</button>
              <button onClick={startLoop}>Rewind</button>
            </div>
          </section>
        </div>
      ) : (
        watch && (
          <section className="box battle">
            <div className="threat">
              <Portrait who="Sentry" />
              <div>
                <h2>
                  West sentry{" "}
                  {s.battle && (
                    <span>
                      · HP {s.battle.enemy}/{ENEMY_HP}
                    </span>
                  )}
                </h2>
                <p>
                  {s.battle
                    ? heavy(s)
                      ? "He raises his blade. Guard to counter!"
                      : "A quick cut is coming."
                    : "“Nobody goes through.”"}
                </p>
              </div>
              {!s.battle && (
                <button className="link" onClick={dismiss}>
                  Back
                </button>
              )}
            </div>
            <div className="commands">
              {s.battle ? (
                <>
                  <button onClick={() => go(turn(s, "strike"))}>
                    Strike<small>2 damage</small>
                  </button>
                  <button onClick={() => go(turn(s, "guard"))}>
                    Guard<small>Block & counter</small>
                  </button>
                  <button disabled={!s.water || s.hp === MAX_HP} onClick={() => go(turn(s, "drink"))}>
                    Drink ×{s.water}
                    <small>Heal 4 HP</small>
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => go(approach(s, "fight"))}>
                    Fight<small>1 min per turn</small>
                  </button>
                  {s.memory.quiet && (
                    <button onClick={() => go(approach(s, "sneak"))}>
                      Sneak past<small>1 min</small>
                    </button>
                  )}
                  {s.memory.flame && (
                    <button onClick={() => go(approach(s, "evocation"))}>
                      Evocation<small>1 min</small>
                    </button>
                  )}
                </>
              )}
            </div>
          </section>
        )
      )}
      {error}
    </main>
  );
}

async function boot() {
  let adapter: SaveAdapter | null = null,
    saved: Journey | null = null;
  try {
    adapter = await detectSaveAdapter();
    saved = readSave(await adapter.load(slot));
  } catch {
    adapter = null;
  }
  createRoot(document.getElementById("root")!).render(<App adapter={adapter} saved={saved} />);
}
void boot();
