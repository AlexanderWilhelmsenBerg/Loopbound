import type { GameState } from "../model/types";
import { fmtLoopTime } from "./num";

export const BANDIT_RAID_ACTION = "act_dawn_raid";
export const BANDIT_WATCH_TOPIC = "topic_bandit_watch_window";

const HOUR = 3600;
const OPEN = 10 * 60;
const CLOSE = 30 * 60;

export function campWatchWindow(clockSec: number) {
  const hourStart = Math.floor(clockSec / HOUR) * HOUR;
  const start = hourStart + OPEN;
  const end = hourStart + CLOSE;
  return clockSec < end
    ? { start, end }
    : { start: start + HOUR, end: end + HOUR };
}

export function fitsCampWatchWindow(startSec: number, endSec: number): boolean {
  if (!Number.isFinite(startSec) || !Number.isFinite(endSec) ||
    startSec < 0 || endSec < startSec) return false;
  const window = campWatchWindow(startSec);
  return startSec >= window.start && endSec < window.end - 1e-6;
}

export function campWatchForecast(state: GameState): string | null {
  if (!state.persistent.journal.topics.includes(BANDIT_WATCH_TOPIC)) return null;
  const now = state.loop.inLoopClockSec;
  const window = campWatchWindow(now);
  const open = now >= window.start;
  const seconds = (open ? window.end : window.start) - now;
  return `Supply tent watch gap ${open ? "closes" : "opens"} in ${fmtLoopTime(Math.ceil(seconds))} (:10-:30 each hour).`;
}
