import type { GameState, LogEntry, LogEntryKind } from "../model/types";

const MAX_ACTIVITY_LOG = 600;

export interface ActivityLogInput {
  text: string;
  kind?: LogEntryKind;
  title?: string;
  speaker?: string;
}

/** Single path for player-visible history. Old saves remain compatible because
 * the richer metadata is optional on LogEntry. */
export function appendActivityLog(state: GameState, input: ActivityLogInput): void {
  const entry: LogEntry = {
    atLoopSec: state.loop.inLoopClockSec,
    text: input.text,
    kind: input.kind,
    title: input.title,
    speaker: input.speaker,
  };
  state.loop.log.push(entry);
  if (state.loop.log.length > MAX_ACTIVITY_LOG) {
    state.loop.log.splice(0, state.loop.log.length - MAX_ACTIVITY_LOG);
  }
}

export function humanizeId(id: string): string {
  return id
    .replace(/^(evt|act|dlg|lore|topic|gen|dep)_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
