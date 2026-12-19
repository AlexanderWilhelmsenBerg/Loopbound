import { names, notes, places, siteIds, type Hero, type Place } from "./content";
import { friend, objective, timeLeft, tracking, VINE_LEVEL, type Journey } from "./game";

export const sections = ["Quests", "Skills", "Notes", "People", "Loops"] as const;
export type Section = (typeof sections)[number];
type Entry = { title: string; text: string; label?: string; portrait?: Hero | "Sentry" };

const outcomes = {
  fight: "Won the duel",
  sneak: "Slipped past the sentry",
  evocation: "Darkened the gate",
  dusk: "Caught by dusk",
  lost: "Fell to the sentry",
};

export function entries(s: Journey, section: Section): Entry[] {
  const {
    memory: m,
    journal: { seen, history },
  } = s;
  const other = friend(s);
  const found = (id: Place) => seen[id] !== undefined;
  const guard = found("sentry") || m.quiet;
  switch (section) {
    case "Quests": {
      const list: Entry[] = [
        { title: "Find " + other, portrait: other, label: "Current quest", text: objective(s) },
      ];
      if (m.pack)
        list.push({
          title: "The western trail",
          text: "Two pairs of boots left the fire together. I can follow them west from camp.",
          label: "Trail found",
        });
      if (m.print || found("vines"))
        list.push({
          title: m.passage ? "The Lost Court" : "The thorn wall",
          text: m.passage
            ? "The gap beneath the thorns leads to a ruined court. I know the way back."
            : tracking(s) >= VINE_LEVEL
              ? "I can follow the prints through the thorns at the northwest fork."
              : m.pack
                ? "Follow the smaller trail east to the spring."
                : "Search the camp for another set of prints.",
          label: m.passage ? "Passage found" : "Tracking " + tracking(s) + " / " + VINE_LEVEL,
        });
      if (!m.pack && !m.print) list.push({ title: "The kidnapping", text: notes.opening(other) });
      return list;
    }
    case "Skills": {
      const list: Entry[] = [
        {
          title: "Tracking " + tracking(s),
          label: "Kept across loops",
          text:
            m.print && m.pack
              ? "I can tell the bare footprints from the boot tracks and follow both trails."
              : m.print
                ? "I can pick out the shape of a bare heel in the mud."
                : m.pack
                  ? "I know the kidnappers’ boot marks. The smaller trail runs east."
                  : "Look for distinct sets of tracks. Each new clue sharpens my eye.",
        },
      ];
      if (m.quiet)
        list.push({
          title: "Sneak past",
          label: "1 min",
          text: "Move with the creak of the bridge while the guard looks away.",
        });
      if (m.flame)
        list.push({
          title: "Evocation",
          label: "1 min",
          text: "Call the blue flame to put out the torches at the gate.",
        });
      return list;
    }
    case "Notes": {
      const list: Entry[] = [];
      const add = (id: Place, text: string) => {
        if (found(id))
          list.push({ title: places[id].title, text, label: seen[id] ? "Loop " + seen[id] : "Remembered" });
      };
      if (m.pack) add("camp", notes.camp(other));
      add("oak", notes.oak);
      if (m.print) add("spring", notes.spring);
      add("vines", m.passage ? notes.crossing : notes.vines);
      if (!m.pack) add("west", notes.west);
      if (m.quiet) add("bridge", notes.bridge);
      if (m.flame) add("altar", notes.altar);
      add("chest", notes.chest);
      if (!list.length) list.push({ title: "By the fire", text: notes.opening(other) });
      return list;
    }
    case "People": {
      const list: Entry[] = [
        {
          title: other,
          portrait: other,
          label: "Missing",
          text: m.pack
            ? "The scrap I found in the pack came from " + other + "’s sleeve."
            : "Taken from camp while the fire was still burning.",
        },
        {
          title: s.hero,
          portrait: s.hero,
          label: "You",
          text:
            found("oak") || s.loop > 1
              ? "When the amulet brings me back, I remember what I learned."
              : "I woke beside the fire. I have until dusk to find " + other + ".",
        },
      ];
      if (guard)
        list.unshift({
          title: "West sentry",
          portrait: "Sentry",
          text: m.quiet ? notes.bridge : "He bars the western gate. I’ll have to get past him.",
        });
      return list;
    }
    case "Loops":
      return [
        {
          title: "Loop " + s.loop + " · " + names[s.zone],
          label: timeLeft(s) + " min left",
          text:
            "Water " +
            s.water +
            " / 2" +
            (s.bracer ? " · Wrist guard equipped" : "") +
            ". Supplies and gear reset. Skills, notes and discoveries stay with me.",
        },
        ...history.map((r) => {
          const placesSeen = siteIds.filter((id) => seen[id] === r.loop).map((id) => places[id].title);
          return {
            title: "Loop " + r.loop + " · " + (r.ending ? outcomes[r.ending] : "Rewound"),
            label: r.minutes + " min",
            text: [names[r.zone], ...placesSeen].join(" · "),
          };
        }),
      ];
  }
}
