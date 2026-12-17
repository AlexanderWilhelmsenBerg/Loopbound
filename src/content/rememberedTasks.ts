import type { Condition } from "../model/content";
import { ALL_SCHOOLS } from "../model/types";

const flag = (flag: string): Condition => ({ type: "flag", flag, equals: true });
const topic = (topicId: string): Condition => ({ type: "journalTopic", topicId });

/** Evidence of the specific completed lesson or discovery. Physical follow-ups
 * (fetch the known sword, reopen the tower, brew another dressing) remain jobs. */
export type TaskEvidence = Condition | { type: "skillCeilingAtLeast"; skillId: string; value: number };
export const rememberedTaskEvidence: Record<string, TaskEvidence[]> = {
  act_scavenge_sword: [flag("known_old_campsite_sword")],
  act_watch_camp_relief: [topic("topic_bandit_watch_window")],
  // Older saves predate Serah's Journal note. She alone taught this ceiling.
  act_learn_measure_and_recovery_from_serah: [
    flag("serah_swordsmanship_source_known"), { type: "skillCeilingAtLeast", skillId: "swordsmanship", value: 50 },
  ],
  act_learn_quiet_footwork_from_serah: [flag("skill_shadowstep_known")],
  act_learn_tracking_from_toren: [flag("tracking_curriculum_known")],
  act_learn_mycology_from_maren: [flag("mycology_curriculum_known")],
  act_learn_hunting_from_toren: [flag("hunting_curriculum_known")],
  act_learn_field_dressing_from_toren: [flag("field_dressing_known")],
  act_learn_listening_step_from_serah: [topic("topic_serah_listening_step")],
  act_notice_brandon: [topic("topic_brandon_cooperage")],
  act_ask_brandon_about_timing: [topic("topic_brandon_timing")],
  act_detect_shrine_residue: [topic("topic_detect_shrine_residue")],
  act_detect_tower_residue: [topic("topic_detect_tower_residue")],
  act_ask_witch_about_tower_pull: [topic("topic_witch_tower_pull")],
  act_taste_hollow_lanterncap: [flag("hollow_lanterncap_known")],
  act_ask_sema_about_archive: [flag("sema_commission_known")],
  act_show_sema_lanterncap: [flag("sema_lanterncap_rejected")],
  act_maren_request_wild_herbs: [flag("maren_wild_herbs_requested")],
  act_compare_leaf_cuts_with_maren: [topic("topic_maren_leaf_cuts")],
  act_ask_poll_about_charcoal: [flag("orm_charcoal_order_known")],
  act_read_poll_mill_slate: [topic("topic_poll_mill_round")],
  act_follow_orm_cart: [flag("orm_alder_shelf_known")],
  act_inspect_pike_storm_bell: [flag("pike_rope_guide_known")],
  act_speak_with_bram_after_rest: [topic("topic_bram_courier")],
  act_search_command_tent: [flag("camp_command_tent_searched")],
  act_search_reliquary_tent: [flag("camp_amulet_tent_searched")],
  act_search_quartermaster_tent: [flag("camp_better_sword_known")],
  act_find_sema_reference_scrolls: [flag("magic_reference_sources_modern")],
  act_sema_reference_scrolls: [topic("topic_sema_reading_table_leads")],
  act_practice_first_shrine_glyph: [topic("topic_glyph_first_repair")],
  act_watch_hollow_shrine_glyphs: [flag("glyph_shrine_trace_known")],
  act_test_glyph_release: [topic("topic_glyph_release")],
  // A recorded attempt can predate the repair of out-of-order formula flags.
  act_read_hollow_shrine_glyphs: [flag("magic_glyphs_tier_2_known")],
  act_copy_tower_lock: [topic("topic_tower_lock_copy")],
  act_ask_sema_about_first_working: [topic("topic_sema_glyphs_i")],
  act_show_sema_shrine_words: [topic("topic_sema_glyphs_ii")],
  act_decipher_tower_lock_with_sema: [topic("topic_tower_counterstroke")],
  act_decipher_tower_lock_alone: [topic("topic_tower_counterstroke_alone")],
  act_ask_witch_about_strain: [flag("magic_sense_teacher_terms")],
  act_witch_basin_lesson: [flag("magic_sense_witch_taught")],
  act_read_tower_spill: [flag("magic_sense_tower_drain_known")],
  act_study_ritual_rings: [flag("ritual_layout_memorized")],
  act_read_anchor_bindings: [topic("evidence_living_anchor")],
  act_trace_mana_flows: [topic("evidence_flow_imbalance")],
  act_run_scale_calculation: [topic("evidence_scale_error")],
  act_fuse_the_proof: [topic("evidence_unified_proof")],
  act_read_candidate_screening: [topic("evidence_candidate_screening")],
  act_read_vane_authorization: [topic("evidence_vane_authorization")],
  act_read_soulscape_authorization: [topic("evidence_vane_authorization")],
  act_calibrate_soulscape_terminal: [topic("knowledge_terminal_coupling_exact")],
  act_compare_soulscape_returns: [topic("note_soulscape_readings")],
  act_braid_soulscape_theory: [topic("note_soulscape_design")],
  act_calibrate_terminal_mark: [topic("knowledge_terminal_coupling_exact")],
  act_calibrate_opening_catastrophe: [topic("knowledge_catastrophe_uncorrected_exact")],
  act_calibrate_corrected_catastrophe: [topic("knowledge_catastrophe_corrected_exact")],
  act_stolen_grimoires: ALL_SCHOOLS.map((school) => flag(`magic_${school}_tier_3_known`)),
  act_tower_field_library: ALL_SCHOOLS.map((school) => flag(`magic_${school}_tier_4_known`)),
  act_vane_master_folios: ALL_SCHOOLS.map((school) => flag(`magic_${school}_tier_5_known`)),
};

for (const skillId of ["swordsmanship", "sneaking", "tracking", "hunting", "mycology", "herbology", "alchemy", "magic_sense"]) {
  rememberedTaskEvidence[`act_learn_technique_${skillId}`] = [topic(`topic_technique_${skillId}`)];
}

/** These facts have several sources (including older versions of the game).
 * Only the action that actually finished can be filed under its name. */
export const recordCompletedAction = new Set([
  "act_scout_patrols", "act_eavesdrop_camp", "act_observe_vane_ward", "act_read_hollow_shrine_glyphs",
]);

for (const school of ALL_SCHOOLS.filter((id) => id !== "glyphs")) {
  for (const beat of ["intro", "trial", "reward"]) {
    const step = `scroll_${school}_${beat}`;
    rememberedTaskEvidence[`act_${step}`] = [topic(`topic_${step}`)];
    if (beat === "reward") rememberedTaskEvidence[`act_${step}`].push(flag(`magic_${school}_tier_2_known`));
  }
}
