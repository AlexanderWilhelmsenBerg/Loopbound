const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = 24 * SECONDS_PER_HOUR;
const LOOP_START_SEC = 12 * SECONDS_PER_HOUR;

function worldSeconds(elapsedSec: number): number {
  return Math.max(0, Math.floor(elapsedSec)) + LOOP_START_SEC;
}

/** Civil time begins at noon. Simulation clocks and durations stay relative. */
export function formatWorldTime(elapsedSec: number): string {
  const sec = worldSeconds(elapsedSec);
  const day = Math.floor(sec / SECONDS_PER_DAY) + 1;
  const hour = Math.floor((sec % SECONDS_PER_DAY) / SECONDS_PER_HOUR);
  const minute = Math.floor((sec % SECONDS_PER_HOUR) / 60);
  return `Day ${day} · ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function worldHour(elapsedSec: number): number {
  return (worldSeconds(elapsedSec) % SECONDS_PER_DAY) / SECONDS_PER_HOUR;
}
