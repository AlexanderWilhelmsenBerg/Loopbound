import { names, notes, places, siteIds, type Hero, type Place, type Point, type Zone } from "./content";
import { direction, directions, distance, step, canCross, safePosition, type Facing } from "./movement";

export const MAX_HP = 6,
  ENEMY_HP = 8,
  LIMIT = 60,
  VINE_LEVEL = 2;
export const slot = "loopbound.hollow.jrpg.v1";
export type Approach = "fight" | "sneak" | "evocation";
export type Command = "strike" | "guard" | "drink";
export type Scene = "spring" | "watch";
export type Cue = "ready" | "gather" | "combat_melee" | "stealth" | "spellcast_evocation" | "guard" | "drink";
type Ending = Approach | "lost" | "dusk" | null;
type LoopRecord = { loop: number; zone: Zone; minutes: number; ending: Ending };
type JournalData = { seen: Partial<Record<Place, number>>; history: LoopRecord[] };
export type Journey = {
  journal: JournalData;
  version: 1;
  hero: Hero;
  loop: number;
  memory: { pack: boolean; print: boolean; passage: boolean; quiet: boolean; flame: boolean };
  zone: Zone;
  position: Point;
  facing: Facing;
  hp: number;
  water: number;
  elapsed: number;
  bracer: boolean;
  battle: null | { turn: number; enemy: number };
  ending: Ending;
};
export type Result = { state: Journey; text?: string; reward?: string; scene?: Scene; cue?: Cue };

export function begin(hero: Hero): Journey {
  return {
    version: 1,
    journal: { seen: {}, history: [] },
    hero,
    loop: 1,
    memory: { pack: false, print: false, passage: false, quiet: false, flame: false },
    zone: "hollow",
    position: { x: 716, y: 693 },
    facing: "east",
    hp: MAX_HP,
    water: 0,
    elapsed: 0,
    bracer: false,
    battle: null,
    ending: null,
  };
}
export function rewind(s: Journey): Journey {
  const record = { loop: s.loop, zone: s.zone, minutes: Math.ceil(s.elapsed), ending: s.ending };
  const journal = { seen: s.journal.seen, history: [record, ...s.journal.history].slice(0, 12) };
  return { ...begin(s.hero), memory: s.memory, loop: s.loop + 1, journal };
}
export function friend(s: Journey): Hero {
  return s.hero === "Kestrel" ? "Wren" : "Kestrel";
}
export const tracking = (s: Journey) => Number(s.memory.pack) + Number(s.memory.print);
export const heavy = (s: Journey) => (s.battle?.turn ?? 0) % 2 === 1;
export const timeLeft = (s: Journey) => Math.max(0, Math.ceil(LIMIT - s.elapsed));
export const hasWon = (s: Journey) =>
  s.ending === "fight" || s.ending === "sneak" || s.ending === "evocation";

const endings = [null, "fight", "sneak", "evocation", "lost", "dusk"];
function restoreJournal(s: Journey): JournalData {
  // A zero means the fact predates the journal. Don't invent a discovery date.
  const seen: JournalData["seen"] = {};
  const learned: Partial<Record<Place, boolean>> = {
    camp: s.memory.pack,
    spring: s.memory.print,
    bridge: s.memory.quiet,
    vines: s.memory.passage,
    altar: s.memory.flame,
    chest: s.bracer,
    sentry: !!s.battle || hasWon(s) || s.ending === "lost",
  };
  for (const id of siteIds) {
    const loop = s.journal?.seen?.[id];
    if (loop !== undefined && Number.isInteger(loop) && loop >= 0 && loop <= s.loop) seen[id] = loop;
    else if (learned[id]) seen[id] = 0;
  }
  const history: LoopRecord[] = [];
  if (Array.isArray(s.journal?.history))
    for (const r of s.journal.history.slice(0, 12)) {
      if (
        r &&
        Number.isInteger(r.loop) &&
        r.loop > 0 &&
        r.loop < (history[history.length - 1]?.loop ?? s.loop) &&
        Number.isInteger(r.minutes) &&
        r.minutes >= 0 &&
        r.minutes <= LIMIT &&
        Object.keys(names).includes(r.zone) &&
        endings.includes(r.ending)
      ) {
        history.push({ loop: r.loop, minutes: r.minutes, zone: r.zone, ending: r.ending });
      }
    }
  return { seen, history };
}

export function readSave(raw: string | null): Journey | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Journey;
    const integer = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;
    if (
      s.version !== 1 ||
      !["Wren", "Kestrel"].includes(s.hero) ||
      !integer(s.loop, Number.MAX_SAFE_INTEGER) ||
      !s.loop ||
      !Object.keys(names).includes(s.zone) ||
      !directions.includes(s.facing) ||
      !Number.isFinite(s.position.x) ||
      !Number.isFinite(s.position.y) ||
      !integer(s.hp, MAX_HP) ||
      !integer(s.water, 2) ||
      typeof s.bracer !== "boolean" ||
      !Number.isFinite(s.elapsed) ||
      s.elapsed < 0 ||
      s.elapsed > LIMIT ||
      !Object.keys(begin(s.hero).memory).every(
        (k) => typeof s.memory[k as keyof Journey["memory"]] === "boolean",
      ) ||
      (s.memory.passage && tracking(s) < VINE_LEVEL) ||
      (s.zone === "ruins" && !s.memory.passage) ||
      (s.zone === "watch" && !s.memory.pack) ||
      (s.memory.flame && !s.memory.passage) ||
      !endings.includes(s.ending) ||
      (s.battle !== null &&
        (s.ending ||
          s.zone !== "watch" ||
          distance(s.position, places.sentry) > 90 ||
          !integer(s.battle.turn, LIMIT) ||
          !integer(s.battle.enemy, ENEMY_HP) ||
          !s.battle.enemy))
    )
      return null;
    const position = safePosition(s.zone, s.position);
    if (!position) return null;
    s.position = s.battle && distance(position, places.sentry) > 72 ? { x: 232, y: 260 } : position;
    s.journal = restoreJournal(s);
    return s;
  } catch {
    return null;
  }
}

export function nearby(s: Journey): Place | undefined {
  return siteIds.find((id) => places[id].zone === s.zone && distance(s.position, places[id]) <= 72);
}
export function known(s: Journey, id: Place) {
  switch (id) {
    case "camp":
      return s.memory.pack;
    case "spring":
      return s.memory.print && s.water === 2;
    case "bridge":
      return s.memory.quiet;
    case "altar":
      return s.memory.flame;
    case "chest":
      return s.bracer;
    default:
      return false;
  }
}
export function verb(s: Journey, id: Place) {
  if (id === "vines" && tracking(s) >= VINE_LEVEL) return "Slip through";
  if (known(s, id)) return "Examine";
  return places[id].verb;
}
export function objective(s: Journey): string {
  if (s.zone === "ruins")
    return s.memory.flame
      ? "Leave by the south trail. The watch lies west."
      : "Climb the steps to the altar.";
  if (s.zone === "watch")
    return s.memory.quiet
      ? "Follow the stairs up to the sentry."
      : "Watch the guard from the middle of the bridge.";
  if (!s.memory.pack) return "Search the pack beside the fire.";
  if (!s.memory.print) return "Follow the path east to the spring, or head west after the kidnappers.";
  if (!s.memory.passage) return "Look for a gap in the thorns at the northwest fork.";
  return "Take the western trail to the watch.";
}

function limit(s: Journey): Journey {
  return s.elapsed >= LIMIT ? { ...s, elapsed: LIMIT, battle: null, ending: "dusk" } : s;
}
export function walk(s: Journey, input: Facing | Point, amount: number): Journey {
  if (s.battle || s.ending || amount <= 0) return s;
  const { zone, position } = s;
  const stride = Math.min(amount, 9);
  const facing = typeof input === "string" ? input : direction(input.x - position.x, input.y - position.y);
  let next: Point;
  if (typeof input === "string") next = step(zone, position, facing, stride);
  else {
    const f = Math.min(1, stride / (distance(input, position) || 1));
    next = { x: position.x + f * (input.x - position.x), y: position.y + f * (input.y - position.y) };
    if (!canCross(zone, position, next)) return s;
  }
  if (position === next && facing === s.facing) return s;
  return limit({ ...s, position: next, facing, elapsed: s.elapsed + distance(next, position) / 225 });
}

export function cost(s: Journey, id: Place) {
  if (
    known(s, id) ||
    id === "oak" ||
    id === "sentry" ||
    (id === "west" && !s.memory.pack) ||
    (id === "vines" && tracking(s) < VINE_LEVEL)
  )
    return 0;
  return id === "altar" || id === "spring" ? 2 : 1;
}
export function inspect(s: Journey): Result {
  const id = nearby(s);
  if (!id || s.ending || s.battle) return { state: s };
  const state = limit({ ...s, elapsed: s.elapsed + cost(s, id), memory: { ...s.memory } });
  if (state.ending) return { state };
  if (s.journal.seen[id] === undefined)
    state.journal = { ...s.journal, seen: { ...s.journal.seen, [id]: s.loop } };
  const m = state.memory;
  function enter(zone: Zone, x: number, y: number, facing: Facing): Journey {
    return { ...state, zone, position: { x, y }, facing };
  }
  switch (id) {
    case "camp":
      if (m.pack) return { state, text: notes.campAgain };
      m.pack = true;
      return {
        state,
        text: notes.camp(friend(s)),
        reward: `Tracking ${tracking(state)}  ·  Western trail found`,
      };
    case "spring":
      if (known(s, id)) return { state, text: notes.full };
      m.print = true;
      state.water = 2;
      return {
        state,
        text: s.memory.print ? notes.refill : notes.spring,
        reward: s.memory.print ? "Water × 2" : `Tracking ${tracking(state)}  ·  Water × 2`,
        scene: "spring",
        cue: "gather",
      };
    case "oak":
      return { state, text: notes.oak };
    case "west":
      return m.pack ? { state: enter("watch", 1360, 416, "west") } : { state, text: notes.west };
    case "east":
      return { state: enter("hollow", 191, 547, "east") };
    case "vines":
      if (tracking(s) < VINE_LEVEL)
        return {
          state,
          text: notes.vines,
          reward: `Tracking ${tracking(s)} / ${VINE_LEVEL}  ·  Check the pack and spring`,
        };
      m.passage = true;
      return {
        state: enter("ruins", 734, 914, "north"),
        text: s.memory.passage ? undefined : notes.crossing,
      };
    case "south":
      return { state: enter("hollow", 433, 358, "south") };
    case "bridge":
      if (m.quiet) return { state, text: notes.bridge };
      m.quiet = true;
      return { state, text: notes.bridge, reward: "Sneak past learned" };
    case "altar":
      if (m.flame) return { state, text: notes.embers };
      m.flame = true;
      return { state, text: notes.altar, reward: "Evocation learned" };
    case "chest":
      state.bracer = true;
      return {
        state,
        text: s.bracer ? notes.empty : notes.chest,
        reward: s.bracer ? undefined : "Wrist guard  ·  −1 damage per hit",
      };
    case "sentry":
      return { state, scene: "watch", cue: "ready" };
  }
}

export function approach(s: Journey, choice: Approach): Result {
  if (
    s.ending ||
    s.battle ||
    nearby(s) !== "sentry" ||
    (choice === "sneak" && !s.memory.quiet) ||
    (choice === "evocation" && !s.memory.flame)
  )
    return { state: s };
  if (s.journal.seen.sentry === undefined)
    s = { ...s, journal: { ...s.journal, seen: { ...s.journal.seen, sentry: s.loop } } };
  if (choice === "fight")
    return { state: { ...s, battle: { turn: 0, enemy: ENEMY_HP } }, scene: "watch", cue: "ready" };
  return {
    state: limit({ ...s, elapsed: s.elapsed + 1, ending: choice }),
    scene: "watch",
    cue: choice === "sneak" ? "stealth" : "spellcast_evocation",
  };
}
export function turn(s: Journey, choice: Command): Result {
  if (!s.battle || s.ending || (choice === "drink" && !s.water)) return { state: s };
  const { turn, enemy } = s.battle;
  const guard = choice === "guard",
    drink = choice === "drink";
  const dealt = guard ? (heavy(s) ? 2 : 0) : drink ? 0 : 2;
  const taken = guard || dealt >= enemy ? 0 : Math.max(0, (heavy(s) ? 5 : 2) - Number(s.bracer));
  const hp = Math.max(0, Math.min(MAX_HP, s.hp + (drink ? 4 : 0)) - taken);
  const ending = hp === 0 ? "lost" : enemy <= dealt ? "fight" : null;
  return {
    state: limit({
      ...s,
      elapsed: s.elapsed + 1,
      hp,
      water: s.water - Number(drink),
      ending,
      battle: ending ? null : { turn: turn + 1, enemy: enemy - dealt },
    }),
    reward: guard
      ? dealt
        ? "Counter  −2"
        : "Blocked"
      : drink
        ? `Drink  +${Math.min(4, MAX_HP - s.hp)}   ·   Hit  −${taken}`
        : taken
          ? `Strike  −2   ·   Hit  −${taken}`
          : "Strike  −2",
    scene: "watch",
    cue: guard ? "guard" : drink ? "drink" : "combat_melee",
  };
}
export function finale(s: Journey) {
  switch (s.ending) {
    case "lost":
      return notes.lost;
    case "dusk":
      return notes.dusk;
    case "sneak":
      return notes.sneaked;
    case "evocation":
      return notes.cast;
    default:
      return notes.won;
  }
}
