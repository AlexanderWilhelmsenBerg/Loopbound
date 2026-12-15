import { journalOutcomes } from "../content/journalOutcomes";
import type { LoopJournalChanges, LoopState } from "../model/types";

const outcomeByEvent = new Map(journalOutcomes.flatMap((outcome) =>
  outcome.events.map((eventId) => [eventId, outcome.id] as const),
));

export function collectJournalChanges(loop: LoopState): LoopJournalChanges {
  const outcomeIds = loop.firedEvents.flatMap((eventId) => {
    const outcome = outcomeByEvent.get(eventId);
    return outcome ? [outcome] : [];
  });
  for (const outcome of journalOutcomes) {
    if (outcome.witnessedFlag && loop.worldState[outcome.witnessedFlag] === true) outcomeIds.push(outcome.id);
  }
  return {
    topicIds: [...loop.journalGainedThisLoop],
    loreIds: [...loop.loreGainedThisLoop],
    outcomeIds: [...new Set(outcomeIds)],
  };
}
