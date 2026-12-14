import { anonymousJournalSpeakers, journalPeople } from "../content/journalPeople";
import type { Game } from "../engine/Game";
import { regionKnown } from "../engine/LoopManager";

export function journalPeopleEntries(game: Game) {
  const { state, content } = game;
  const { journal } = state.persistent;
  const learnedTopics = new Set(journal.topics);
  const ids = new Set([...Object.keys(journalPeople), ...Object.keys(journal.lastSpokeWith)]);
  return [...ids].flatMap(id => {
    if (anonymousJournalSpeakers.has(id)) return [];
    const authored = Object.prototype.hasOwnProperty.call(journalPeople, id) ? journalPeople[id] : undefined;
    const meeting = Object.prototype.hasOwnProperty.call(content.npcs, id) ? journal.lastSpokeWith[id] : undefined;
    const friend = id === "best_friend" && state.meta.protagonistGender !== null;
    const notes = authored?.topics
      .filter(topic => learnedTopics.has(topic) && content.journalTopics[topic])
      .map(topic => content.journalTopics[topic]) ?? [];
    if (!meeting && !friend && notes.length === 0) return [];
    const name = meeting ? game.speakerName(id) : game.template(authored?.rememberedName ?? "");
    const place = meeting && regionKnown(state, content, meeting.regionId)
      ? content.regions[meeting.regionId]
      : undefined;
    return [{ id, name, friend, meeting, place, notes }];
  }).sort((a, b) => Number(b.friend) - Number(a.friend) || a.name.localeCompare(b.name));
}
