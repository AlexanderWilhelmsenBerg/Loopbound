import type { Condition } from "../model/content";
import { scrollQuests } from "./scrollQuests";
import { appointmentReminder, appointmentRestrictions } from "./scrollQuestTypes";
import authored from "./journal-authoring.json";

export type QuestStatus = "active" | "waiting" | "nextLoop" | "done" | "learned";

export interface JournalSupply {
  resourceId: string;
  amount: number;
}

export interface JournalSupplySource {
  resourceId: string;
  text: string;
  region?: string;
  action?: string;
  when?: Condition[];
}

export interface JournalStoryNote {
  text?: string;
  topic?: string;
  when?: Condition[];
}

export interface JournalStep {
  text: string;
  hint?: string;
  detail?: string;
  action?: string;
  region?: string;
  status?: QuestStatus;
  when?: Condition[];
  unless?: Condition;
  witnessed?: string;
  runningAction?: string;
  /** Recorded preparation for a later hand-off. Exact execution costs come from the Method. */
  supplies?: JournalSupply[];
  method?: string;
}

export interface JournalQuestDefinition {
  id: string;
  title: string;
  introduced?: Condition[];
  steps: JournalStep[];
  sources?: JournalSupplySource[];
  story?: JournalStoryNote[];
}

const hollow = "amulet_hollow";
const forest = "forest_path";
const village = "village_bellhollow";
const camp = "bandit_camp";
const tower = "wizard_tower_outer";
const chamber = "wizard_tower_inner";
const flag = (flag: string, equals = true): Condition => ({ type: "flag", flag, equals });
const loop = (flag: string, equals = true): Condition => ({ type: "loopFlag", flag, equals });
const note = (topicId: string): Condition => ({ type: "journalTopic", topicId });
const at = (regionId: string): Condition => ({ type: "region", regionId });
const phase = (machineId: string, state: string): Condition => ({ type: "loopState", machineId, state });
const carry = (resourceId: string): Condition => ({ type: "resourceAtLeast", resourceId, amount: 1 });
const oneEach = (...items: string[]): JournalSupply[] => items.map(resourceId => ({ resourceId, amount: 1 }));
const skill = (skillId: string, competence: number): Condition => ({ type: "skillAtLeast", skillId, competence });
const aptitude = (school: "glyphs" | "life" | "manaControl" | "transmutation" | "manaFusion" | "evocation", level: number): Condition =>
  ({ type: "aptitudeAtLeast", school, level });
const rescued = phase("terminal_coupling", "prevented");
const bound = flag("wore_amulet_once");
const beforeBinding = flag("wore_amulet_once", false);
const westOpen = loop("path_open");
const ritual = note("topic_ritual_anchor");
const unlockedRitual = phase("terminal_coupling", "unresolved");
const theory = flag("soulscape_experiment_known");
const noTheory = flag("soulscape_experiment_known", false);
const proofRecords = [note("evidence_candidate_screening"), note("evidence_vane_authorization")];
const knownProof = note("evidence_unified_proof");
const ringCopy = note("evidence_glyph_grammar");
const readings = flag("soulscape_readings_known");
const noReadings = flag("soulscape_readings_known", false);
const openTower = loop("gate_open");
const soulscapeSteps: JournalStep[] = [
  { when: [ritual, theory, ...proofRecords, unlockedRitual, openTower, loop("soulscape_construct_ready")], text: "Show Vane what happens when he closes the return.", hint: "Bring him to the witness while the ritual can still be stopped.", action: "act_confront_wizard", method: "m_demonstrate_soulscape" },
  { when: [ritual, theory, ...proofRecords, unlockedRitual, openTower], text: "Rebuild the witness construct before you show Vane the test.", hint: "In Vane's study, copy the remembered grooves into a fresh offcut. This loop's construct needs a little mana.", action: "act_rebuild_soulscape" },
  { when: [ritual, theory, ...proofRecords, openTower, flag("terminal_lock_observed_once")], unless: flag("deadline_terminal_exact_known"), text: "Calibrate the observed lock against the tower's phase marks.", hint: "The regulator kept the record after the lock. Mark the exact time before trying the rescue again.", action: "act_calibrate_soulscape_terminal" },
  { when: [ritual, theory, ...proofRecords, phase("terminal_coupling", "coupled")], status: "nextLoop", text: "Return early next loop and demonstrate the theory.", hint: "The theory and records carry over. Rebuild the witness in the study before the ritual locks.", region: chamber },
  { when: [ritual, openTower], unless: note("evidence_candidate_screening"), text: "Read the candidate screening record in Vane's study.", hint: "Switch to Vane's study on the chamber map and check the intake desk.", action: "act_read_candidate_screening" },
  { when: [ritual, openTower, readings], unless: note("evidence_vane_authorization"), text: "Find the signed order behind the anchor protocol.", hint: "The regulator shows a second feed. Check whether Vane signed off on that risk.", action: "act_read_soulscape_authorization" },
  { when: [ritual, openTower, note("evidence_living_anchor")], unless: note("evidence_vane_authorization"), text: "Find out what Vane authorized.", hint: "Look for his signed authorization in the chamber records.", action: "act_read_vane_authorization" },
  { when: [ritual, openTower, aptitude("glyphs", 2)], unless: ringCopy, text: "Follow the outer ring from the inlet to the return.", hint: "Copy the glyphs from the edge of the chamber and compare the isolated test branch in Vane's sketch.", action: "act_study_ritual_rings" },
  { when: [ritual, ringCopy, noTheory, readings], unless: aptitude("manaFusion", 1), text: "Master Mana Fusion I so you can join the two readings.", hint: "With practical Evocation and Mana Control, revisit the stolen scroll at the bandit camp. Its margins point to a test seal." },
  { when: [ritual, ringCopy, noTheory, readings], unless: aptitude("transmutation", 1), text: "Master Transmutation I to make the theory repeatable.", hint: "You have both readings. In Bellhollow, ask about the quarryman's spoiled marker so you can shape your own witness later." },
  { when: [ritual, ringCopy, noTheory, readings, openTower], text: "Braid the two readings into a prediction Vane can test.", hint: "Use the two readings you remember at the workbench in Vane's study.", action: "act_braid_soulscape_theory" },
  { when: [ritual, ringCopy, noTheory, noReadings, openTower, aptitude("manaControl", 1), aptitude("life", 2), note("evidence_living_anchor")], text: "Match your direct reading of the anchor to the regulator's trace.", hint: "In Vane's study, compare it against his documented blank-slate result; no second stand-in is needed.", action: "act_compare_soulscape_returns", method: "m_compare_soulscape_with_life" },
  { when: [ritual, ringCopy, noTheory, noReadings, loop("soulscape_witness_spent")], status: "nextLoop", text: "Next loop, set the witness in the return instead.", hint: "The inlet burned through the strip. Begin again with a fresh slate offcut at the study bench.", region: chamber },
  { when: [ritual, ringCopy, noTheory, noReadings], unless: aptitude("transmutation", 1), text: "Master Transmutation I to make an empty stand-in for the anchor.", hint: "In Bellhollow, ask about the quarryman's spoiled marker and follow the docket." },
  { when: [ritual, ringCopy, noTheory, noReadings], unless: aptitude("manaControl", 1), text: "Master Mana Control I to feed two tests the same charge.", hint: "In Bellhollow, ask why the old mill wheel stutters and follow the return channel." },
  { when: [ritual, ringCopy, noTheory, noReadings, openTower, loop("soulscape_witness_ready")], text: "Compare the empty slate's return with the recorded living return.", hint: "The phase regulator still has the final readings even after the ritual locks.", action: "act_compare_soulscape_returns" },
  { when: [ritual, ringCopy, noTheory, noReadings, openTower, loop("soulscape_slate_cut")], text: "Choose which groove should keep the imprint.", hint: "Use what you learned at the mill. The brightest part is not necessarily the evidence.", action: "act_fit_soulscape_witness" },
  { when: [ritual, ringCopy, noTheory, noReadings, openTower], text: "Shape a slate stand-in from the discarded assay plate.", hint: "The offcuts are on Vane's study bench.", action: "act_shape_soulscape_slate", detail: "Life II and Maren's dressing offer a direct read of the bindings, but this experiment does not need Life magic." },
];

const towerGate = [westOpen, note("topic_wizard_trail"), flag("tower_conversion_observed")];
const glyphFoundation = flag("magic_glyphs_foundation_known");
const glyphsTwo = flag("magic_glyphs_tier_2_known");
const words = note("topic_glyph_release");
const counterstroke = flag("tower_counterstroke_known");
const towerCopy = note("topic_tower_lock_copy");
const shrinePractised: JournalStep = {
  when: [words, glyphsTwo, aptitude("glyphs", 2)], status: "learned",
  text: "You can work Join, Hold and Release. Sema can compare those words with another inscription.",
};
const shrineSteps: JournalStep[] = [
  { when: [words, glyphsTwo], hint: "In Schools, choose Glyphs again. The shrine taught the form. Repeating it makes it reliable.", text: "Practise the joined words in Schools to reach Glyphs II." },
  { when: [loop("sentry_hunt_active")], status: "waiting", hint: "Stay under cover on the Hollow side of the west path until the search ends.", text: "Get past the sentry before working at the standing stones.", region: hollow },
  { when: [flag("school_glyphs_known", false)], hint: "Look for three stones west of the spring. Start with a loose chip.", text: "Try Sema’s repair mark on a loose chip at the standing stones.", action: "act_practice_first_shrine_glyph" },
  { unless: aptitude("glyphs", 1), text: "Practise the repair in Schools to master Glyphs I.", hint: "Choose Glyphs in Schools. Finish one exercise at a time and stop if the pull lingers." },
  { unless: note("topic_glyph_margin"), hint: "Look low on the stones, below the bright crack.", text: "Compare the shallow copies at the bases of the standing stones.", action: "act_study_glyph_margin" },
  { when: [loop("glyph_shrine_edge_spent")], status: "nextLoop", hint: "The stone resets with the Hollow. Go back to the spring as soon as the path is safe.", text: "Return when the working edge is whole.", region: hollow, detail: "The live trace glazed the thin edge. You remember the words you read." },
  { when: [loop("glyph_shrine_chalk_spent"), carry("water_portion")], hint: "Take the water to the standing stones west of the spring.", text: "Wash loose chalk off the old trace.", action: "act_clean_hollow_shrine_glyphs" },
  { when: [loop("glyph_shrine_chalk_spent")], hint: "Look under the north bank for the Cold Spring.", text: "Fetch water to wash loose chalk off the old trace.", action: "act_fill_water_at_hollow_spring", supplies: oneEach("water_portion") },
  { when: [flag("glyph_shrine_trace_known", false)], hint: "Check the back of the middle stone against the copy at its foot.", text: "Trace the forward branch and see what holds the split.", action: "act_watch_hollow_shrine_glyphs" },
  { unless: words, hint: "Go around the middle stone and find where the short line comes through.", text: "Follow the warning stroke round to the far face.", action: "act_test_glyph_release" },
  { hint: "Return to the edge by the spring while the stone is still dull.", text: "Work Join, Hold and Release together on the clear stone.", action: "act_read_hollow_shrine_glyphs" },
];

const defaultOrchardQuest: JournalQuestDefinition = {
  id: "orchard",
  title: "An evening at the orchard",
  introduced: [beforeBinding, loop("raid_happened", false)],
  steps: [{ hint: "Start in Orchard Row. Look for the walk with {friend} in World.", text: "Walk with {friend} through Orchard Row.", action: "act_walk_with_wren" }],
};

const defaultRescueQuest: JournalQuestDefinition = {
  id: "rescue",
  title: "Find {friend}",
  steps: [
    { when: [rescued], status: "done", text: "You got {friend} out of the tower in this loop.", detail: "The rescue can be repeated after a reset." },
    { when: [beforeBinding, at(hollow), loop("done_act_search_hollow")], hint: "Stay in the Hollow. Look for the amulet among the things you can use here.", text: "Put on the amulet you found.", action: "act_wear_amulet" },
    { when: [beforeBinding, at(hollow)], hint: "Check the Hollow floor in the path of the last torch.", text: "Search where something caught the torchlight.", action: "act_search_hollow" },
    { when: [beforeBinding, at("fallen_oak")], hint: "Leave the oak on the side where the riders disappeared into the trees.", text: "Follow the riders from the Fallen Oak into the woods.", region: hollow },
    { when: [beforeBinding, at("creek_ford"), loop("trail_found")], hint: "Cross to the bank with the fresh tracks and head for the fallen tree.", text: "Pick up the trail beyond the ford.", region: "fallen_oak" },
    { when: [beforeBinding, at("creek_ford")], hint: "Stay at the ford and read the mud on the far bank before travelling on.", text: "Look for where the hoofprints leave the water.", action: "act_read_creek_trail" },
    { when: [beforeBinding, at("briar_lane")], hint: "Take Briar Lane downhill to the water.", text: "Follow the tracks to the creek.", region: "creek_ford" },
    { when: [beforeBinding, at("orchard_gate")], hint: "Watch for the torch dipping beyond the stile.", text: "Take the lane beyond the Old Stile.", region: "briar_lane" },
    { when: [beforeBinding, loop("chase_started")], hint: "Leave Orchard Row by the gate. Look for the Old Stile on Routes.", text: "Follow the torchlight past the Old Stile.", region: "orchard_gate" },
    { when: [beforeBinding], hint: "Start the chase from Orchard Row while you can still see their torches.", text: "Follow the riders who took {friend}.", action: "act_follow_bandits" },
    { when: [bound, loop("sentry_hunt_active")], unless: { type: "loopNumberAtLeast", loop: 2 }, hint: "Stay in the Hollow and listen for the sentry’s footsteps.", text: "Keep to cover while the sentry searches the Hollow.", region: hollow },
    { when: [bound, loop("sentry_hunt_active"), loop("done_act_hide_in_hollow", false), flag("known_old_campsite_sword", false)], hint: "Use the cover in the Hollow first. Watch where the sentry turns back.", text: "Take cover and look for a way past the sentry.", action: "act_hide_in_hollow" },
    { when: [bound, loop("sentry_hunt_active"), loop("has_sword", false), flag("known_old_campsite_sword")], hint: "Go straight to the old camp in the Hollow. You know where to look now.", text: "Pick up the sword at the campsite you remember.", action: "act_get_known_sword" },
    { when: [bound, loop("sentry_hunt_active"), loop("has_sword", false)], hint: "Check the camp left behind by the riders before stepping onto the west path.", text: "Search the abandoned campsite for the sword.", action: "act_scavenge_sword" },
    { when: [bound, loop("path_open", false), loop("gate_open", false)], hint: "Look for the sentry on the Hollow’s west path before trying to leave.", text: "Get past the sentry to open the west path.", action: "act_fight_bandit_sentry", detail: "Open the way through the Hollow first. What you learned on earlier attempts still helps." },
    { when: [openTower, ritual, noTheory, unlockedRitual, knownProof, ...proofRecords], hint: "Take your notes to Vane in the ritual chamber and choose the proof when you confront him.", text: "Present the unified proof to Vane before the ritual locks.", action: "act_confront_wizard", method: "m_present_proof" },
    { when: [openTower, ritual, unlockedRitual, aptitude("evocation", 3), aptitude("manaFusion", 2), ringCopy, note("evidence_living_anchor")], hint: "Confront Vane by the central pedestal once you have 60 mana.", text: "Disrupt the ritual before it locks.", action: "act_confront_wizard", method: "m_disrupt_by_force" },
    ...soulscapeSteps,
    { when: [openTower, ritual, flag("terminal_lock_observed_once"), flag("trail_dressing_recipe_known"), aptitude("life", 2)], unless: note("evidence_living_anchor"), text: "Read the bindings around {friend}.", hint: "Your Life practice can still read the phase regulator's remaining imprint.", action: "act_read_anchor_bindings" },
    { when: [loop("terminal_coupling_observed")], status: "nextLoop", hint: "On the next run, retrace your route to the chamber before stopping for more evidence.", text: "Reach {friend} before the ritual locks on the next loop.", detail: "You can still investigate in the chamber and carry that evidence back." },
    { when: [loop("gate_open")], hint: "Go through the open gate and follow the passage to the ritual chamber.", text: "Search inside the tower for {friend}.", region: chamber },
    { when: [westOpen, note("topic_wizard_trail"), counterstroke, aptitude("glyphs", 2)], hint: "Start at the hinge on the outside of the tower gate.", text: "Trace the counterstroke at the tower gate.", action: "act_crack_tower_gate_lock" },
    { when: towerGate, unless: towerCopy, hint: "Stay outside the tower and take a rubbing by the hinge.", text: "Copy the cuts on the tower gate. Mark which side faces the hinge.", action: "act_copy_tower_lock" },
    { when: [...towerGate, towerCopy, aptitude("glyphs", 3), flag("magic_glyphs_tier_3_known")], hint: "Stay at Tower Approach and compare the cut behind the hinge with the marks you learned in the stolen grimoires.", text: "Decipher the tower gate on your own.", action: "act_decipher_tower_lock_alone" },
    { when: [...towerGate, towerCopy, words, glyphsTwo, aptitude("glyphs", 2)], hint: "Take the copy back to the writing table in Bellhollow’s archive.", text: "Redraw the gate’s cuts for Sema and read them together.", action: "act_decipher_tower_lock_with_sema" },
    ...shrineSteps.map(step => ({ ...step, when: [...towerGate, glyphFoundation, ...(step.when ?? [])] })),
    { when: [...towerGate, flag("sema_commission_known")], hint: "Open Sema’s inkcap entry under Side quests for the next lead.", text: "Follow Sema’s inkcap quest to learn the Glyphs foundation.", detail: "The shrine’s words will help you and Sema read the gate copy." },
    { when: towerGate, hint: "Look for the keeper of the writing table in Bellhollow.", text: "Ask Sema about the archive to start learning Glyphs.", action: "act_ask_sema_about_archive" },
    { when: [westOpen, note("topic_wizard_trail")], hint: "Leave the camp by Forest Path and take the trail marked in the command tent.", text: "Follow the delivery trail to the tower.", region: tower },
    { when: [westOpen, loop("camp_infiltrated")], hint: "Look among the papers in the command tent before leaving camp.", text: "Find where the captive was delivered.", action: "act_search_command_tent" },
    { when: [westOpen, flag("camp_patrol_approach_known"), skill("tracking", 5), skill("sneaking", 5)], hint: "Start from Forest Path and approach the camp from cover.", text: "Use the watch gap to enter the camp.", action: "act_infiltrate_bandit_camp", detail: "Follow the covered approach from Forest Path." },
    { when: [westOpen, flag("camp_patrol_approach_known"), flag("skill_shadowstep_known", false)], hint: "Look for the watch drill at the edge of Bellhollow’s market square.", text: "Ask Serah about quiet footwork.", action: "act_learn_quiet_footwork_from_serah" },
    { when: [westOpen, flag("camp_patrol_approach_known")], hint: "Return to the watch yard in Bellhollow for the footwork drill.", text: "Practise quiet footwork before trying the covered approach.", action: "act_practice_quiet_footwork" },
    { when: [westOpen, skill("tracking", 5)], hint: "On Forest Path, follow the patrol’s prints off the cart track.", text: "Trace a way around the guarded cart track.", action: "act_trace_camp_approach" },
    { when: [westOpen, flag("tracking_curriculum_known"), note("poi_hollow_game_trail")], hint: "Go back to the game trail in the Hollow and compare the prints there.", text: "Practise reading spoor until you can follow the patrol’s tracks.", action: "act_practice_tracking" },
    { when: [westOpen, flag("tracking_curriculum_known")], hint: "Explore the Hollow in World. Watch for a line of animal prints.", text: "Survey the Hollow for the game trail Toren described.", action: "act_explore_amulet_hollow" },
    { when: [westOpen, note("topic_bandit_movements"), phase("wounded_traveler", "on_handcart")], status: "waiting", hint: "Wait for the handcart to reach Maren’s bench before looking for him at the market.", text: "Toren is bringing Bram to Maren.", region: village, detail: "Ask Toren about the patrol’s tracks when he returns to his market stall." },
    { when: [westOpen, note("topic_bandit_movements")], hint: "Check the hunter’s stall in Bellhollow’s market.", text: "Ask Toren how to read the patrol’s tracks.", action: "act_learn_tracking_from_toren" },
    { hint: "Leave by the west path. Watch the cart road from cover on Forest Path.", text: "Scout the riders’ patrols from Forest Path.", action: "act_scout_patrols" },
  ],
};

const sema: JournalQuestDefinition = {
  id: "sema",
  title: "Sema’s inkcap",
  introduced: [flag("sema_commission_known")],
  steps: [
    { when: [flag("magic_reference_scrolls_seen")], status: "learned", text: "You can read the cabinet scroll and remember Sema’s other leads.", detail: "You retain the foundation. Any cabinet access you still need must be earned again." },
    { when: [flag("magic_glyphs_foundation_known")], hint: "Return to the archive table and ask about the gaps on the shelf.", text: "Ask Sema where the other scrolls went.", action: "act_find_sema_reference_scrolls" },
    { when: [loop("magic_cabinet_open"), carry("sema_archive_key")], hint: "Stay at the open cabinet in Bellhollow’s archive. Each section you finish stays with you.", text: "Read the next section of the Glyphs scroll.", action: "act_read_magic_foundation_glyphs", detail: "Understanding carries forward. Practical Aptitude comes from using what you learn." },
    { when: [carry("sema_archive_key")], hint: "Check the locked shelf beside the archive table.", text: "Use Sema’s key to open the cabinet.", action: "act_rare_magic_shelf" },
    { when: [carry("inkcap_sample"), loop("sema_commission_delivered", false)], hint: "Return to Bellhollow’s archive while you still have the specimen.", text: "Bring the fresh specimen to Sema.", action: "act_deliver_sema_materials" },
    { when: [flag("silver_gill_inkcap_identified")], hint: "Look on the sheltered side of the fallen birch in the Hollow.", text: "Pick a fresh inkcap at the fallen birch.", action: "act_gather_sema_inkcap", supplies: oneEach("inkcap_sample"), detail: "You remember the sheltered side where it grows." },
    { when: [note("poi_hollow_herb_banks"), flag("mycology_curriculum_known"), flag("sema_lanterncap_rejected")], hint: "Return to the fallen birch. Compare the ribs with what you remember.", text: "Compare the pale ribs with the cap Sema ruled out.", action: "act_identify_sema_inkcap" },
    { when: [note("poi_hollow_herb_banks"), note("topic_hollow_dark_ring")], hint: "Revisit the damp bank in the Hollow with your earlier tasting in mind.", text: "Compare the pale-rib specimen with the mushroom you remember.", action: "act_identify_sema_inkcap" },
    { when: [flag("mycology_curriculum_known"), carry("hollow_lanterncap")], hint: "Find Sema at the archive table in Bellhollow.", text: "Take the dimpled cap to Sema to check whether it stains.", action: "act_show_sema_lanterncap" },
    { when: [note("poi_hollow_herb_banks"), flag("mycology_curriculum_known"), flag("hollow_lanterncap_known")], hint: "Check the dry pocket above the spring.", text: "Gather a dimpled cap to show Sema.", action: "act_gather_hollow_lanterncap", supplies: oneEach("hollow_lanterncap") },
    { when: [note("poi_hollow_herb_banks"), flag("mycology_curriculum_known")], hint: "Look uphill from the damp bank for a drier pocket.", text: "Check the caps near the dry side of the birch.", action: "act_taste_hollow_lanterncap" },
    { when: [note("poi_hollow_herb_banks")], hint: "Look along the bank in the Hollow, or ask the village herbalist what to compare.", text: "Investigate the mushrooms where the bank is damp.", region: hollow, detail: "Use Sema’s clue and your own observations before bringing her anything." },
    { when: [flag("mycology_curriculum_known")], hint: "Follow Maren’s directions along the bank in the Hollow.", text: "Look for the fallen birch Maren described.", action: "act_follow_maren_to_fallen_birch" },
    { hint: "Explore the Hollow along the water. The village herbalist may know what grows there.", text: "Survey the Hollow for the herb banks.", action: "act_explore_amulet_hollow" },
  ],
};

const sack = oneEach("orm_charcoal_sack");
const charcoal: JournalQuestDefinition = {
  id: "charcoal",
  title: "Bess’s charcoal",
  introduced: [flag("orm_charcoal_order_known")],
  steps: [
    { when: [loop("orm_sack_delivered_this_loop")], status: "done", text: "Poll has the dry charcoal. His offcut is available for Orren’s repair." },
    {
      when: [carry("orm_charcoal_sack"), note("topic_poll_mill_round")],
      hint: "Follow Poll’s round. If the forge is quiet, check the cart at the mill.", text: "Bring the dry sack to Poll in Bellhollow.",
      detail: "His slate puts him at the mill from Day 1 · 14:00 to 15:00 and at the forge before and after.",
      action: "act_deliver_orm_charcoal",
    },
    { when: [carry("orm_charcoal_sack")], hint: "Start at the forge. If Poll has stepped out, check the slate by the mill door.", text: "Bring the sack you’re carrying to Poll in Bellhollow.", action: "act_deliver_orm_charcoal" },
    { when: [loop("orm_shelf_closed_this_loop"), flag("orm_alder_shelf_known")], status: "nextLoop", hint: "Return to the Forest Path bend and take the short way to the alders.", text: "Collect the sack at Bess’s alder shelf before Day 1 · 16:00.", region: forest, detail: "You remember the shelf and can go straight there.", supplies: sack },
    { when: [flag("orm_alder_shelf_known")], hint: "Follow the cart marks off Forest Path to the dry shelf under the alders.", text: "Collect the charcoal before Bess leaves at Day 1 · 16:00.", action: "act_fetch_orm_charcoal", supplies: sack },
    { when: [loop("orm_shelf_closed_this_loop")], hint: "Look for a single cart track dusted black at the bend.", text: "Follow Bess’s cart signs on Forest Path for next time.", action: "act_follow_orm_cart", detail: "The pickup window is over. You can still look for the dry shelf.", supplies: sack },
    { hint: "Leave the main track where you see charcoal dust by the bend.", text: "Follow the cart signs near the bend on Forest Path.", action: "act_follow_orm_cart", supplies: sack },
  ],
};

const bell: JournalQuestDefinition = {
  id: "bell",
  title: "Orren’s storm bell",
  introduced: [flag("pike_rope_guide_known")],
  steps: [
    { when: [loop("pike_storm_bell_fixed_this_loop")], status: "done", text: "The storm bell carries down the road this loop." },
    { when: [loop("orm_sack_delivered_this_loop")], hint: "Climb back up with Orren and line the guide up with the old nail marks.", text: "Fit Poll’s grooved offcut at the bell loft.", action: "act_fix_pike_rope_guide", method: "m_fit_poll_offcut", detail: "Poll set the offcut aside after you delivered Bess’s charcoal." },
    { hint: "Go back up to Bell Loft in Bellhollow. Look for the bright groove where the rope rubs the beam.", text: "Refit the rope guide in Bell Loft.", action: "act_fix_pike_rope_guide", detail: "Rework the old guide or bring a piece of wood." },
  ],
};

const traveler: JournalQuestDefinition = {
  id: "traveler",
  title: "Below the cart bend",
  steps: [
    { when: [phase("wounded_traveler", "awake"), rescued, note("topic_bram_courier"), loop("done_act_ask_bram_about_nella", false)], hint: "Go back behind the curtain at Maren’s bench in Bellhollow.", text: "Ask Bram how Nella will know who sent you.", action: "act_ask_bram_about_nella" },
    { when: [loop("done_act_ask_bram_about_nella")], status: "done", text: "Bram told you how to introduce yourself to Nella in Ashcourt." },
    { witnessed: "evt_bram_met_after_rest", status: "done", text: "Bram recovered and told you about Nella in Ashcourt." },
    { when: [at(village), phase("wounded_traveler", "awake"), rescued], hint: "Check behind the curtain at the herbalist’s bench in Bellhollow.", text: "Speak to Bram at Maren’s bench.", action: "act_speak_with_bram_after_rest" },
    { witnessed: "evt_bram_visited", status: "waiting", hint: "Return to Maren’s bench in Bellhollow later and check behind the curtain.", text: "You left Bram asleep at Maren’s bench.", region: village, detail: "Look in on him when you return." },
    { when: [at(village), phase("wounded_traveler", "in_bed")], hint: "Visit the herbalist’s bench in Bellhollow. The bed is out of sight from the street.", text: "Check on Bram behind the curtain at Maren’s bench.", action: "act_visit_bram_at_maren" },
    { witnessed: "evt_bram_on_cart_with_bell", hint: "Head back along the road to Bellhollow and look behind the herbalist’s curtain.", text: "Follow Toren’s cart to Maren’s bench.", region: village, detail: "Orren can clear the road now that the bell rings." },
    { witnessed: "evt_bram_on_cart", hint: "Head back along the road to Bellhollow and look behind the herbalist’s curtain.", text: "Follow Toren’s cart to Maren’s bench.", region: village },
    { witnessed: "evt_bram_shelter_aftermath", status: "nextLoop", hint: "Start from Forest Path. Take the turn below the cart track before following any other leads.", text: "Go straight to the split yew early next loop.", region: forest, detail: "Step down through the two exposed roots below the cart bend. Bring a dressing if you have one." },
    { when: [loop("bram_found_this_loop"), phase("wounded_traveler", "bandaged")], hint: "Return to the shelter below the bend. The handcart needs a clear way back to the road.", text: "Help Toren load Bram before six in the evening.", action: "act_help_bram_to_handcart" },
    { when: [loop("bram_found_this_loop"), phase("wounded_traveler", "bleeding")], hint: "Go down to the shelter below the bend. Check what you can use before going back for supplies.", text: "Bind Bram’s wound so Toren can move him.", action: "act_bind_bram_wound" },
    { when: [flag("bram_shelter_known")], hint: "On Forest Path, step down between the two roots below the cart track.", text: "Return straight to the split yew below the bend.", action: "act_find_bram_shelter" },
    { when: [loop("bram_bess_help_this_loop")], hint: "Leave Forest Path at the bend and look downhill where the cloth caught.", text: "Check the coat cloth below the bend that Bess pointed out.", action: "act_find_bram_shelter" },
  ],
};

const dressingLeaves = oneEach("glassleaf", "silverstitch");
const maren: JournalQuestDefinition = {
  id: "maren",
  title: "Maren’s wild-herb commission",
  introduced: [flag("maren_wild_herbs_requested")],
  steps: [
    { when: [flag("trail_dressing_recipe_known"), flag("scroll_life_lead", false)], hint: "Return to the herbalist’s bench in Bellhollow and show her the fold.", text: "You learned Maren’s dressing. Ask what she needs a hand with next.", action: "act_scroll_life_intro" },
    { when: [loop("trail_dressing_brewed_this_loop")], status: "done", text: "You made a trail dressing with Maren this loop.", detail: "You remember the recipe and where to gather the leaves." },
    { when: [loop("trail_dressing_setup_this_loop"), flag("trail_dressing_recipe_known")], hint: "Stay at the bench in Bellhollow. The leaves you laid out are ready to use.", text: "Brew the dressing from the leaves you laid out.", action: "act_brew_known_trail_dressing" },
    { when: [loop("trail_dressing_setup_this_loop")], hint: "Go back to the workbench in Bellhollow while the leaves are laid out.", text: "Follow Maren’s directions to brew a trail dressing.", action: "act_brew_trail_dressing" },
    { when: [carry("glassleaf"), carry("silverstitch")], hint: "Bring the leaves together to the herbalist in Bellhollow.", text: "Lay both fresh leaves out on Maren’s bench.", action: "act_maren_lay_out_wild_herbs", supplies: dressingLeaves },
    { when: [flag("wild_glassleaf_known", false)], hint: "Search the damp ground by the Hollow spring for the first leaf Maren described.", text: "Identify glassleaf by the Hollow seep.", action: "act_identify_glassleaf", supplies: dressingLeaves },
    { unless: carry("glassleaf"), hint: "Return to the seep in the Hollow. You can pick from the patch you remember.", text: "Gather glassleaf from the patch by the seep.", action: "act_gather_glassleaf", supplies: dressingLeaves },
    { when: [flag("wild_silverstitch_known", false)], hint: "Leave the Hollow by the west path. Look under the old roots along Forest Path.", text: "Identify silverstitch under the old roots on Forest Path.", action: "act_identify_silverstitch", supplies: dressingLeaves },
    { hint: "Return to the root bank on Forest Path and pick a fresh leaf.", text: "Gather silverstitch under the old roots.", action: "act_gather_silverstitch", supplies: dressingLeaves },
  ],
};

// The introduction names a landmark. Supply clues only follow observation.
const fieldHints = {
  life: { site: "At the fork on Forest Path, look for green ties leading to the hut.", supply: "Check the sheltered bank above the Hollow spring. Keep the soil around the root." },
  evocation: { site: "Climb from Forest Path to the wall overlooking the cart road.", supply: "Look in the watchkeeper’s kit in Bellhollow for an uncracked pane." },
  manaControl: { site: "Take the mill path from Bellhollow. Stand on the bank where you can see both channels.", supply: "Look for willow shoots beside the fallen birch in the Hollow." },
  magitek: { site: "Take the road out of Bellhollow towards the birches and look under the relay hood.", supply: "Check Poll’s shallow parts drawer in Bellhollow for a fitting with three notches." },
  transmutation: { site: "Take the quarry cut above Forest Path and look for the assayer’s tray.", supply: "Search the waterline at the Hollow spring for a whole flake with a pale vein." },
  manaFusion: { site: "Leave the cart road on Forest Path for the old charcoal clearing. Look for the two channels.", supply: "Return to the bandit camp and check beneath the supply rack for an unused pair of slips." },
};

const fieldwork: JournalQuestDefinition[] = scrollQuests.map(({ school, site, appointment, intro, observe, gather, trial, reward }) => {
  const prefix = `scroll_${school}`;
  const hints = fieldHints[school];
  const observed = flag(`${prefix}_observed`);
  const tried = flag(`${prefix}_tried`);
  const hours = appointment && appointmentReminder(appointment);
  const supplies = oneEach(`${prefix}_supply`);
  return {
    id: prefix,
    title: site?.displayName ?? intro.title,
    introduced: [flag(`${prefix}_lead`)],
    steps: [
      ...(school === "life" ? [{
        when: [flag("trail_dressing_recipe_known", false)], hint: "Find the herbalist in Bellhollow and ask about wild herbs.", text: "Return to Maren’s bench and help her prepare the ferryman’s trail dressing.", region: village,
      }] : []),
      { when: [flag(`magic_${school}_tier_2_known`)], status: "learned", text: "You remember both field scrolls." },
      { when: [tried, { type: "aptitudeBelow", school, level: 1 }], text: "Practise the first scroll to Aptitude I before returning.", hint: "Open Schools and practise this form until tier 1 reads Mastered. Stop between exercises if the pull lingers.", detail: hours },
      ...(appointment ? appointmentRestrictions(prefix, appointment).flatMap(({ condition, status, scene, plan }) => {
        const step = { when: [observed, condition], status, text: scene };
        const atSite = { ...step, hint: hints.site, region: observe.regionId, detail: plan };
        return status === "waiting" ? [{
          ...step, hint: hints.supply, unless: carry(`${prefix}_supply`), action: `act_${prefix}_gather`, detail: `${gather.title}. ${plan}`, supplies,
        }, atSite] : [{ ...atSite, detail: `${plan} ${gather.title}.` }];
      }) : []),
      ...(school === "transmutation" ? [{
        when: [observed, carry(`${prefix}_supply`), loop(`${prefix}_fracture_checked_this_loop`, false)],
        hint: "Take the flake back to the assayer’s bench above Forest Path.", text: "Inspect the cross-cut before attempting the working.", action: "act_scroll_transmutation_inspect_fracture",
      }] : []),
      { when: [tried, carry(`${prefix}_supply`)], text: reward.title, hint: hints.site, action: `act_${prefix}_reward`, detail: hours, supplies },
      { when: [observed, carry(`${prefix}_supply`)], text: trial.title, hint: hints.site, action: `act_${prefix}_trial`, detail: hours },
      { when: [observed], text: gather.title, hint: hints.supply, action: `act_${prefix}_gather`, detail: hours, supplies },
      { text: intro.memory, hint: hints.site, action: `act_${prefix}_observe` },
    ],
  };
});

const shrine: JournalQuestDefinition = {
  id: "hollow_glyph_words",
  title: "Words in the Hollow stone",
  introduced: [glyphFoundation],
  steps: [shrinePractised, ...shrineSteps],
};

const serahCourse: JournalQuestDefinition = {
  id: "serah_sword_course",
  title: "Serah's watch training",
  introduced: [flag("serah_swordsmanship_source_known"), { type: "skillCeilingAtLeast", skillId: "swordsmanship", value: 50 }],
  steps: [
    { when: [flag("technique_swordsmanship")], status: "learned", text: "You completed the course and remember Power Slash." },
    { when: [{ type: "skillRankAtLeast", skillId: "swordsmanship", rank: "Intermediate" }], hint: "Go to the watch yard at the edge of Bellhollow’s market.", text: "Ask Serah to show you Power Slash.", action: "act_learn_technique_swordsmanship" },
    { when: [loop("serah_swordsmanship_demo_complete", false)], hint: "Look for the watch drill by the market. Show your form before taking a shift.", text: "Find Serah at Bellhollow’s watch yard and show her the form you remember.", action: "act_show_serah_current_form" },
    { runningAction: "act_continue_sword_training_with_serah", hint: "Stay in the watch yard for as much of this shift as you can spare.", text: "You’re practicing with the watch. The time you spend here carries forward.", action: "act_continue_sword_training_with_serah" },
    { when: [loop("serah_sword_shift_spent")], status: "waiting", region: village, hint: "Start the next shift back at the watch yard by Bellhollow’s market.", text: "This loop’s training shift is spoken for.", detail: "Your lived practice carries forward. Show Serah your form again when you come back next loop." },
    { hint: "Return to the watch yard with food and water before you commit the rest of the day.", text: "Take a training shift with the watch.", action: "act_continue_sword_training_with_serah", detail: "Coached practice counts double. A full four-hour shift earns eight hours toward the course. Bring water and food if you plan to stay." },
  ],
};

export const defaultJournalQuests = [
  defaultOrchardQuest, defaultRescueQuest, sema, shrine, charcoal, bell, traveler, maren, serahCourse, ...fieldwork,
];

type JournalOverride = Partial<JournalQuestDefinition> & Pick<JournalQuestDefinition, "id">;

export function materializeJournalQuests(edits: JournalOverride[]): JournalQuestDefinition[] {
  const byId = new Map(edits.map(quest => [quest.id, quest]));
  const defaults = new Set(defaultJournalQuests.map(quest => quest.id));
  return [
    ...defaultJournalQuests.map(quest => ({ ...quest, ...byId.get(quest.id) })),
    // The authoring validator requires complete definitions for newly added IDs.
    ...edits.filter(quest => !defaults.has(quest.id)) as JournalQuestDefinition[],
  ];
}

const journalQuests = materializeJournalQuests(authored.quests as JournalOverride[]);
export const [orchardQuest, rescueQuest, ...sideJournalQuests] = journalQuests;
