/** Field notes are shown only after a resolved practice or recognition event.
 * A job and landmark can guide the search before a teacher introduces themself. */
interface SkillGuide {
  learn: string;
  practice: string;
  coach: string;
  teacher: string;
  evidence: string[];
  search: string;
  training: string;
  exercise: string;
  lessons?: string[];
  taught?: { flag: string; learn: string };
}

export const journalSkills: Record<string, SkillGuide> = {
  swordsmanship: {
    learn: "A turn with the watch or a sword fight in the Hollow teaches the first movements.",
    practice: "Take turns in Bellhollow’s watch yard. If the sentry stops teaching you, the watch drill still works. At the self-taught limit, show your form and ask about measure and recovery.",
    coach: "Show where you left off each loop, then take a training shift. The hours you put in carry over.",
    teacher: "serah", evidence: ["serah_swordsmanship_source_known"],
    search: "Look for the guard correcting the watch drill in the village yard.",
    training: "at Bellhollow’s watch yard",
    lessons: ["act_show_serah_current_form", "act_learn_measure_and_recovery_from_serah", "act_demonstrate_swordsmanship_to_serah"],
    exercise: "act_practice_watch_swordplay",
  },
  sneaking: {
    learn: "Try quiet footwork with the watch or follow the man who slips through the Back Lanes.",
    practice: "Repeat the footwork drill or follow the man behind the cooperage. Once he hears you, that chance is gone for the day.",
    coach: "Practise the watch drill or time your steps to the ringing behind the cooperage.",
    teacher: "brandon", evidence: ["brandon_seam_lesson_known"],
    search: "Watch the man behind the cooperage in the Back Lanes. Ask about his timing when he catches you.",
    training: "behind the cooperage in Bellhollow’s Back Lanes",
    lessons: ["act_ask_brandon_about_timing", "act_learn_listening_step_from_serah", "act_follow_brandon"],
    exercise: "act_practice_quiet_footwork",
  },
  tracking: {
    learn: "Find the game trail while exploring the Hollow. Compare the marks left in the soil.",
    practice: "Drill the familiar signs on the game trail. Look for prints by the seep and check where they cross the forest road.",
    coach: "Read the marks in the wet sand at the market or return to the Hollow’s game trail.",
    teacher: "toren", evidence: ["tracking_curriculum_known"],
    search: "Find the hunter at the village market and ask about spoor.",
    training: "at Bellhollow’s market stall",
    lessons: ["act_practice_tracks_with_toren", "act_learn_tracking_from_toren"],
    exercise: "act_practice_tracking",
  },
  hunting: {
    learn: "Follow a whole animal trail. Show the hunter what you tracked, then try the approach he describes.",
    practice: "Practise the approach in the Hollow before risking a hunt.",
    coach: "Rehearse the approach in the Hollow. Try it from cover when you are ready to hunt.",
    teacher: "toren", evidence: ["hunting_curriculum_known"],
    search: "Ask the hunter at the village market about approaching game.",
    training: "at Bellhollow’s market stall",
    exercise: "act_practice_hunting",
  },
  mycology: {
    learn: "Inspect a specimen on the Hollow’s herb banks. What you learn from tasting one cap only applies to that kind.",
    practice: "Compare the fungi on the bank. Check the gills and stalk before trusting a familiar colour.",
    coach: "Return to the Hollow’s herb banks and inspect the fungi. Compare the underside of each cap.",
    teacher: "maren", evidence: ["mycology_curriculum_known", "maren_wild_herbs_requested"],
    search: "Ask the herbalist at the village bench about bank mushrooms.",
    training: "at the herbalist’s bench in Bellhollow",
    lessons: ["act_learn_mycology_from_maren"],
    exercise: "act_practice_mycology",
  },
  herbology: {
    learn: "Take the wild-herb commission and identify the leaves where they grow.",
    practice: "Gather glassleaf at the Hollow seep and silverstitch under the roots on Forest Path. After making the dressing, ask to compare the cuts.",
    coach: "Sort the cuttings at the bench or gather fresh leaves from the wild patches you remember.",
    teacher: "maren", evidence: ["maren_wild_herbs_requested", "maren_leaf_cuts_learned"],
    search: "Ask at the herbalist’s bench in the village.",
    training: "at the herbalist’s bench in Bellhollow",
    lessons: ["act_compare_leaf_cuts_with_maren"],
    exercise: "act_practice_sorting_leaf_cuts",
  },
  alchemy: {
    learn: "Lay out fresh glassleaf and silverstitch at the bench and prepare a trail dressing.",
    practice: "Make another dressing with fresh leaves next loop. Ask about the leaf cuts to learn a drill that needs no fresh batch.",
    coach: "Test the dressing fold on the splint at the bench, or brew another dressing with fresh leaves.",
    teacher: "maren", evidence: ["maren_wild_herbs_requested", "trail_dressing_recipe_known"],
    search: "Find the herbalist who prepares dressings for the ferryman.",
    training: "at the herbalist’s bench in Bellhollow",
    lessons: ["act_compare_leaf_cuts_with_maren"],
    exercise: "act_practice_dressing_fold",
  },
  magic_sense: {
    learn: "After repeated fatal workings, the lingering pull becomes familiar. A teacher can also show how it differs from your pulse.",
    practice: "Repeated magical recoil teaches at a terrible cost. Look for someone who can show you the difference safely.",
    coach: "At the basin, distinguish the pull at the rim from the sound of falling water.",
    teacher: "witch", evidence: ["scroll_life_lead", "magic_sense_teacher_terms", "magic_sense_witch_taught"],
    search: "Start with the village herbalist’s wild-herb work. Ask who else needs a steady hand.",
    training: "in the clearing off Forest Path. Help with the hare and ask about the strain",
    lessons: ["act_ask_witch_about_strain", "act_witch_basin_lesson"],
    taught: { flag: "magic_sense_witch_taught", learn: "The witch held your wrist against the wet rim. The pull stayed after her hand lifted, distinct from your pulse." },
    exercise: "act_practice_witch_basin_sense",
  },
};
