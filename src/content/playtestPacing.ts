/** Save-scoped alternative to the standard authored Act 1 clocks.
 * Content Studio continues to edit the canonical values, not a player's preset.
 */
export const SHORT_CLOCK_PACING = {
  boundarySeconds: new Map<string, number>([
    ["evt_terminal_coupling_deadline", 5 * 3600],
    ["evt_old_catastrophe_window_passed", 12 * 3600],
  ]),
  catastropheSeconds: new Map<string, number>([
    ["catastrophe_uncorrected", 12 * 3600],
  ]),
  approximateTiming: new Map<string, string>([
    ["terminal_approximate", "The terminal lock comes early on the first day."],
    ["uncorrected_observed", "Around the middle of the first day."],
    ["uncorrected_instrumented_approximate", "Near the middle of the first day's remembered window."],
  ]),
};
