interface JournalOutcome {
  id: string;
  text: string;
  events: string[];
  witnessedFlag?: string;
}

/** Explicitly witnessed changes. Quiet physical boundaries are excluded. */
export const journalOutcomes: JournalOutcome[] = [
  { id: "west_path", events: ["evt_sentry_down"], text: "You got past the sentry and opened the west path." },
  { id: "camp_entry", events: ["evt_camp_reveal"], witnessedFlag: "done_act_infiltrate_bandit_camp", text: "You got inside the bandit camp." },
  { id: "sema_key", events: ["evt_sema_delivery"], text: "You brought Sema a fresh inkcap and earned use of her key." },
  { id: "cabinet", events: ["evt_magic_cabinet_opened"], text: "You opened Sema’s cabinet." },
  { id: "charcoal", events: ["evt_poll_receives_charcoal"], text: "You delivered Bess’s charcoal to Poll." },
  { id: "bell", events: ["evt_pike_tests_storm_bell"], text: "You and Orren got the storm bell ringing again." },
  { id: "late_yew", events: ["evt_bram_shelter_aftermath"], text: "You found the traveler too late and learned the direct way down to the yew." },
  { id: "bram_cart", events: ["evt_bram_on_cart", "evt_bram_on_cart_with_bell"], text: "You helped Toren get Bram onto the cart for Bellhollow." },
  { id: "bram_bed", events: ["evt_bram_visited"], text: "You saw Bram resting at Maren’s bench." },
  { id: "bram_awake", events: ["evt_bram_met_after_rest"], text: "You spoke with Bram after he woke." },
  { id: "friend_late", events: ["evt_terminal_coupling_observed_working", "evt_terminal_coupling_observed_arriving"], text: "You witnessed the aftermath of the ritual at the tower." },
  { id: "friend_plea", events: ["evt_ending_plead"], text: "You asked Vane to release {friend}, and he refused." },
  { id: "friend_safe", events: ["evt_ending_argue", "evt_ending_fight"], text: "You rescued {friend} and stopped the ritual." },
];
