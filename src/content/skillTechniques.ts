import type { Condition, ContentPack, Effect, SkillDef } from "../model/content";

const village = "village_bellhollow";
const hollow = "amulet_hollow";
const clearing = "witch_clearing";
const flag = (flag: string, equals = true): Condition => ({ type: "flag", flag, equals });
const note = (topicId: string): Condition => ({ type: "journalTopic", topicId });
const skill = (skillId: string): Condition => ({ type: "skillKnown", skillId });
const torenPresent: Condition = { type: "loopFlag", flag: "toren_transporting_bram_this_loop", equals: false };
const episodeMastery = { taskRepGain: 0, groupRepGain: 0 };
const belowIntermediate = (skillId: string): Condition => ({ type: "skillRankBelow", skillId, rank: "Intermediate" });
const knowsSerahCourse: Condition[] = [flag("serah_swordsmanship_source_known"), {
  type: "skillCeilingAtLeast", skillId: "swordsmanship", value: 50,
}];

type Technique = NonNullable<SkillDef["intermediateTechnique"]>;
type Lesson = Pick<Technique, "name" | "description" | "speed"> & {
  skillId: string;
  teacher: string;
  lines: [string, string, string];
  region?: string;
  conditions?: Condition[];
};

const lessons: Lesson[] = [
  {
    skillId: "swordsmanship", teacher: "serah", name: "Power Slash",
    description: "Double the speed of your sword attack against the Hollow sentry.",
    speed: { multiplier: 2, methodIds: ["method_sword"] },
    lines: ["You made the bag jump. Now find your guard before it swings back.", "Do I start closer?", "Start where you can stop. Put your weight behind one cut when he opens up, then get your sword back between you."],
  }, {
    skillId: "sneaking", teacher: "brandon", name: "Slow Breath",
    description: "Slip past the west sentry or cross the known camp watch gap twice as fast.",
    conditions: [note("topic_brandon_heard_you")],
    speed: { multiplier: 2, methodIds: ["m_infiltrate_camp", "method_slip_past"] },
    lines: ["You take one big breath every time you stop. I can hear when you're about to move.", "What do I do when I run out of air?", "Stay put and breathe low. Then choose the next sound to move under. You were almost doing it already."],
  }, {
    skillId: "tracking", teacher: "toren", name: "Cartography",
    description: "Survey twice as fast and mark known places on the Routes map. Your marks stay across loops.",
    conditions: [torenPresent],
    lines: ["A bend, a seep, a deer print. Which of those will still be there after rain?", "The bend. I could find it from the split in the roots you drew.", "Put the bend on your map. Draw the turn from where your feet will be. A line through a tree does a cart no good."],
  }, {
    skillId: "hunting", teacher: "toren", name: "Wind Direction",
    speed: { multiplier: 2, methodIds: ["m_hunt_boar_downwind"] },
    description: "Approach the Hollow boar from downwind to keep your scent away and spend less time exposed.",
    conditions: [torenPresent],
    lines: ["See the rag on the rail? It's blowing right where you meant to walk.", "Could I use the birches to hold my scent?", "Check again at the first trunk. Circle downwind so the air comes from the boar toward you. Make sure you've left yourself a way out."],
  }, {
    skillId: "mycology", teacher: "maren", name: "Gill Check",
    description: "Compare silver-gill inkcaps and gather known inkcaps or lanterncaps more quickly.",
    speed: { multiplier: 2, methodIds: ["m_compare_sema_inkcap", "m_gather_sema_inkcap", "m_gather_hollow_lanterncap"] },
    lines: ["Turn both caps over. What stays different when the light goes bad?", "The gill ends. One stops short of the stalk.", "That's what you check first. If the cap's too broken to tell, put it back."],
  }, {
    skillId: "herbology", teacher: "maren", name: "Clean Cut",
    description: "Gather glassleaf and silverstitch faster at wild patches you already know.",
    speed: { multiplier: 2, methodIds: ["m_gather_glassleaf", "m_gather_silverstitch"] },
    lines: ["Hold the leaf up. See those pale loops where it meets the stem?", "I thought they were the veins I was meant to cut through.", "Cut above them. You'll keep the useful part and leave the plant enough to grow back."],
  }, {
    skillId: "alchemy", teacher: "maren", name: "Cold Fold",
    description: "Prepare a known trail dressing more quickly using the usual fresh ingredients.",
    speed: { multiplier: 2, methodIds: ["m_brew_known_trail_dressing"] },
    lines: ["Fold it onto the cloth cold. Now bend a finger inside it.", "It stays shut at the knuckle this time.", "Good. The ferryman can row with that one. Leave the hot pot for the jobs that really need it."],
  }, {
    skillId: "magic_sense", teacher: "witch", region: clearing, name: "Detect Magic",
    description: "Study twice as fast and notice traces of magic at the Hollow stones and the tower threshold.",
    conditions: [flag("magic_sense_witch_taught")],
    lines: ["Hear the drop? That's water. Wait till the ripples settle. What's still pulling?", "Along the rim where you took your hand away.", "Start where it pulls. Learn on a mark you already know, and leave it alone while you're listening."],
  },
];

const known = (id: string) => `technique_${id}`;
const fieldwork = { primaryStat: "instruction:fieldwork", animationCategory: "study_solo", mastery: episodeMastery };

export function installSkillTechniques(core: ContentPack, pack: ContentPack): void {
  const actions = pack.actions ??= [];
  const topics = pack.journalTopics ??= [];
  const events = pack.storyEvents ??= [];
  const dialogues = pack.dialogues ??= [];
  const flags = pack.flagsDefined ??= [];
  (pack.npcs ??= []).push({ id: "brandon", name: "Brandon", role: "minor" });

  function scene(id: string, title: string, regionId: string, visibleIf: Condition[], topicId: string,
    entryText: string, lines: [string, string][], effects: Effect[] = []) {
    actions.push({
      id, displayName: title, regionId, category: "Social", exertion: "None",
      persistence: ["persistentCompletion"], repeatable: false, visibleIf,
      methods: [{ ...fieldwork, id: `m_${id.slice(4)}`, label: title, baseTimeCostSec: 360 }],
    });
    const dialogueId = `dlg_${id.slice(4)}`;
    topics.push({ id: topicId, title, category: "people", entryText });
    dialogues.push({ id: dialogueId, pausesSim: true, lines: lines.map(([speaker, text]) => ({ speaker, text })) });
    events.push({ id: `evt_${id.slice(4)}`, displayName: title, trigger: { type: "actionPerformed", actionId: id }, effects: [
      ...effects, { type: "grantJournal", topicId }, { type: "showDialogue", dialogueId },
    ] });
  }

  for (const lesson of lessons) {
    const { skillId, name, description, speed, teacher, lines } = lesson;
    const techniqueFlag = known(skillId);
    const id = `act_learn_${techniqueFlag}`;
    const definition = (pack.skills ?? []).find(entry => entry.id === skillId)
      ?? core.skills?.find(entry => entry.id === skillId);
    if (!definition) throw new Error(`Unknown technique skill ${skillId}`);
    definition.intermediateTechnique = { name, description, flag: techniqueFlag, lessonActionId: id, speed };
    if (skillId === "swordsmanship") definition.intermediateCourseActionId = "act_continue_sword_training_with_serah";
    flags.push(techniqueFlag);
    scene(id, `Learn ${name}`, lesson.region ?? village,
      [{ type: "skillRankAtLeast", skillId, rank: "Intermediate" }, ...(lesson.conditions ?? []), flag(techniqueFlag, false)],
      `topic_${techniqueFlag}`, description,
      [[teacher, lines[0]], ["player", lines[1]], [teacher, lines[2]]], [{ type: "setFlag", flag: techniqueFlag, value: true }]);
  }

  const course = "act_continue_sword_training_with_serah";
  const demonstration = "act_show_serah_current_form";
  const ungraduated = belowIntermediate("swordsmanship");
  const showedForm: Condition = { type: "loopFlag", flag: "serah_swordsmanship_demo_complete", equals: true };
  const needsDemonstration: Condition = { type: "loopFlag", flag: "serah_swordsmanship_demo_complete", equals: false };
  const shiftAvailable: Condition = { type: "loopFlag", flag: "serah_sword_shift_spent", equals: false };
  const creditedPracticePerShift = 8 * 3600;
  const supervisedShiftSec = 4 * 3600;
  flags.push("serah_sword_shift_spent", "serah_course_practice_acknowledged");
  actions.push({
    id: demonstration, displayName: "Show Serah where you left off", regionId: village,
    description: "The watch starts its drill from the first form every morning. Show Serah where you can start today.",
    category: "Train", exertion: "Light", persistence: ["loopLocalPhysicalOutcome"], repeatable: false,
    visibleIf: [...knowsSerahCourse, ungraduated, needsDemonstration],
    methods: [{ ...fieldwork, id: "m_show_serah_current_form", label: "Show her the form you remember", baseTimeCostSec: 300,
      animationCategory: "train_swordsmanship", grants: [{ type: "setLoopFlag", flag: "serah_swordsmanship_demo_complete", value: true }],
    }],
  }, {
    id: course, displayName: "Continue Swordsmanship with Serah", regionId: village,
    description: "Serah corrects each pass as you drill, so coached practice counts double. Train for up to four hours per loop. Bring food and water. The practice you put in stays with you if you stop or the loop ends.",
    category: "Train", exertion: "Light", persistence: ["persistentProgress", "persistentCompletion"], repeatable: true,
    visibleIf: [...knowsSerahCourse, ungraduated, shiftAvailable],
    persistentWork: { key: "work_serah_sword_course", goal: 35 * 3600, unitsPerAction: creditedPracticePerShift, completionEffects: [
      { type: "setFlag", flag: "technique_swordsmanship", value: true },
      { type: "grantJournal", topicId: "topic_technique_swordsmanship" },
      { type: "showDialogue", dialogueId: "dlg_learn_technique_swordsmanship" },
    ] },
    methods: [{ ...fieldwork, id: "m_continue_serah_sword_training", label: "Take the watch's training shift", baseTimeCostSec: supervisedShiftSec,
      animationCategory: "train_swordsmanship", requirements: [{ ...showedForm, unmetHint: "Show Serah your form at the watch yard first this loop." }],
    }],
  });
  events.push({
    id: "evt_serah_accepts_returning_form", trigger: { type: "actionPerformed", actionId: demonstration }, repeatable: true,
    hideActivity: true, effects: [{ type: "log", text: "Serah lets you skip the first line of the drill once she sees where you can start." }],
  }, {
    id: "evt_serah_sword_shift_starts", trigger: { type: "actionStarted", actionId: course }, repeatable: true,
    hideActivity: true, effects: [{ type: "setLoopFlag", flag: "serah_sword_shift_spent", value: true }],
  }, {
    id: "evt_serah_sword_shift_first_complete", trigger: { type: "actionPerformed", actionId: course },
    hideActivity: true, conditions: [flag("serah_course_practice_acknowledged", false)], effects: [
      { type: "setFlag", flag: "serah_course_practice_acknowledged", value: true }, { type: "log", text: "Practice is teaching you again." },
    ],
  }, {
    id: "evt_reconcile_old_serah_drill", trigger: { type: "stateRestored" }, repeatable: true, hideActivity: true,
    conditions: [{ type: "skillCeilingAtLeast", skillId: "swordsmanship", value: 50 }],
    effects: [{ type: "interruptActiveTask", actionId: "act_practice_watch_swordplay", logText: "Your previous watch drill has ended." }],
  }, {
    id: "evt_reconcile_serah_shift", trigger: { type: "stateRestored" }, repeatable: true, hideActivity: true,
    conditions: [needsDemonstration],
    effects: [{ type: "interruptActiveTask", actionId: course, logText: "Show Serah your current form before taking a training shift." }],
  });

  flags.push("brandon_cooperage_known", "brandon_seam_lesson_known", "brandon_followed_this_loop");
  scene("act_notice_brandon", "Watch the man behind the cooperage", village,
    [note("poi_bellhollow_back_lanes"), flag("brandon_cooperage_known", false)], "topic_brandon_cooperage",
    "A man in the Back Lanes moves when the cooper's hoops ring. You know where to get onto the path behind him.",
    [["narration", "Two hoops ring against the wall. The man under the eaves moves on the second ring. The purse is gone from the cooper's peg before the ringing stops."]],
    [{ type: "setFlag", flag: "brandon_cooperage_known", value: true }]);

  actions.push({
    id: "act_follow_brandon", displayName: "Follow the man through the Back Lanes",
    description: "Move with the noise from the cooperage. The longer you stay unheard, the more of his route you can study. You get one chance each loop.",
    regionId: village, category: "Stealth", exertion: "Light", persistence: ["loopLocalPhysicalOutcome", "persistentProgress"],
    repeatable: false, visibleIf: [flag("brandon_cooperage_known"), flag(known("sneaking"), false), { type: "loopFlag", flag: "brandon_followed_this_loop", equals: false }],
    methods: [{ ...fieldwork, id: "m_follow_brandon", label: "Stay behind him while the lane is noisy", baseTimeCostSec: 600,
      skillRelationship: { skillId: "sneaking", performance: "none", pursuitSecPerCompetence: 60,
        practice: { quality: 6, challengeProfileId: "adaptive_self_practice" } },
    }],
  });
  topics.push({ id: "topic_brandon_heard_you", category: "people", title: "Where Brandon heard you",
    entryText: "Brandon heard your second step after the cooper's ringing stopped. Move during the noise and stop before it ends." });
  dialogues.push({ id: "dlg_brandon_heard_you", pausesSim: true, lines: [
    { speaker: "brandon", text: "I'm Brandon. I heard your sleeve on the wall. You can stand up." },
    { speaker: "player", text: "I thought I'd timed it with the hoops." },
    { speaker: "brandon", text: "You did the first step. You took the second after the ringing stopped." },
  ], loopVariants: [{
    condition: { type: "journalTopic", topicId: "topic_brandon_heard_you", fromEarlierLoop: true },
    overrideLineIndex: 1,
    text: "I tried moving only under the ringing this time. Which step did you hear?",
  }] });
  events.push({
    id: "evt_start_following_brandon", trigger: { type: "actionStarted", actionId: "act_follow_brandon" }, repeatable: true, hideActivity: true,
    effects: [{ type: "setLoopFlag", flag: "brandon_followed_this_loop", value: true }],
  }, {
    id: "evt_brandon_detects_follower", trigger: { type: "actionPerformed", actionId: "act_follow_brandon" }, repeatable: true, hideActivity: true,
    effects: [{ type: "grantJournal", topicId: "topic_brandon_heard_you" }, { type: "showDialogue", dialogueId: "dlg_brandon_heard_you" }],
  });
  scene("act_ask_brandon_about_timing", "Ask Brandon how he timed his steps", village,
    [note("topic_brandon_heard_you"), flag("brandon_seam_lesson_known", false), { type: "skillCeilingBelow", skillId: "sneaking", value: 50 }],
    "topic_brandon_timing", "Brandon showed you how to choose cover by sound. Following him or using Serah's drills lets you practice the lesson.",
    [["player", "You were past the door before the cooper even looked up. How did he miss you?"],
      ["brandon", "He turns to lift the hoops, same time every pass. Find the sound that goes with the turn. I'll keep an ear out for you." ]],
    [{ type: "setFlag", flag: "brandon_seam_lesson_known", value: true }, { type: "raiseSkillCeilingAtLeast", skillId: "sneaking", value: 50 }]);

  function exercise(id: string, name: string, regionId: string, skillId: string, seconds: number, quality: number, visibleIf: Condition[]) {
    actions.push({ id, displayName: name, regionId, category: "Train", exertion: "None",
      persistence: ["persistentProgress"], repeatable: true, visibleIf: [...visibleIf, belowIntermediate(skillId)],
      methods: [{ ...fieldwork, id: `m_${id.slice(4)}`, label: name, baseTimeCostSec: seconds,
        skillRelationship: { skillId, performance: "none", practice: { quality, challengeProfileId: "adaptive_self_practice" } },
      }],
    });
  }
  exercise("act_practice_witch_basin_sense", "Distinguish the basin's pull from falling water", clearing, "magic_sense", 1800, 9,
    [skill("magic_sense"), flag("magic_sense_witch_taught")]);
  exercise("act_practice_dressing_fold", "Test a dressing fold on Maren's splint", village, "alchemy", 1500, 6,
    [flag("maren_leaf_cuts_learned")]);
  exercise("act_practice_sorting_leaf_cuts", "Sort Maren's glassleaf and silverstitch cuttings", village, "herbology", 1500, 6,
    [flag("maren_leaf_cuts_learned")]);
  exercise("act_practice_tracks_with_toren", "Read tracks Toren makes in wet sand", village, "tracking", 1500, 4,
    [flag("tracking_curriculum_known"), torenPresent]);

  const boar = actions.find(action => action.id === "act_hunt_boar");
  const covered = boar?.methods.find(method => method.id === "m_hunt_boar_prepared");
  if (boar && covered) {
    const downwind = flag(known("hunting"));
    boar.methods.push({ ...covered, id: "m_hunt_boar_downwind", label: "Circle downwind through the seep",
      discoveredIf: [downwind], requirements: [...(covered.requirements ?? []), downwind],
      danger: covered.danger && { ...covered.danger, healthDamagePerHour: 32 },
    });
  }

  const signs: { id: string; region: string; title: string; clue: string; description: string; conditions: Condition[] }[] = [
    { id: "shrine_residue", region: hollow, title: "Trace the pull beneath the silent shrine",
      clue: "The standing stones feel quiet, but you can still feel a slight pull underfoot.",
      description: "One seam still tugs after the light has gone. The pull ends at the damp foot of the middle stone.",
      conditions: [note("poi_hollow_shrine"), { type: "loopFlag", flag: "sentry_hunt_active", equals: false }] },
    { id: "tower_residue", region: "wizard_tower_outer", title: "Listen for a working under the threshold",
      clue: "The spell on the tower gate seems quiet. You can feel a second pull beneath it.",
      description: "A faint pull comes from beneath the hinge and travels inward. Something beyond the threshold is still drawing, even when the marks outside go dark.", conditions: [] },
  ];
  for (const sign of signs) {
    const actionId = `act_detect_${sign.id}`;
    const topicId = `topic_detect_${sign.id}`;
    const discovered = `detected_${sign.id}`;
    const noticed = `noticed_${sign.id}`;
    flags.push(discovered, noticed);
    topics.push({ id: topicId, category: "intel", title: sign.title, entryText: sign.description });
    const visibleIf = [flag(known("magic_sense")), flag(discovered, false), ...sign.conditions];
    actions.push({ id: actionId, displayName: sign.title, description: sign.clue, regionId: sign.region,
      category: "Study", exertion: "None", repeatable: false, persistence: ["persistentCompletion"],
      visibleIf,
      methods: [{ ...fieldwork, id: `m_detect_${sign.id}`, label: "Follow the faint pull without touching", baseTimeCostSec: 600 }],
    });
    const noticeEffects: Effect[] = [{ type: "setFlag", flag: noticed, value: true }, { type: "log", text: sign.clue }];
    const noticeConditions = [...visibleIf, flag(noticed, false)];
    events.push({ id: `evt_notice_${sign.id}`, trigger: { type: "location", regionId: sign.region },
      conditions: noticeConditions, effects: noticeEffects, hideActivity: true,
    }, { id: `evt_detect_${sign.id}`, trigger: { type: "actionPerformed", actionId }, effects: [
      { type: "setFlag", flag: discovered, value: true }, { type: "grantJournal", topicId }, { type: "log", text: sign.description },
    ] });
    if (sign.region === hollow) {
      events.push({ id: "evt_notice_shrine_on_wake", trigger: { type: "loopStart" }, priority: -50, hideActivity: true,
        conditions: [{ type: "region", regionId: hollow }, ...noticeConditions], effects: noticeEffects,
      }, { id: "evt_notice_shrine_after_sentry", trigger: { type: "actionPerformed", actionId: "act_fight_bandit_sentry" },
        priority: -50, hideActivity: true, conditions: noticeConditions, effects: noticeEffects,
      });
    }
  }
  flags.push("witch_tower_pull_known");
  scene("act_ask_witch_about_tower_pull", "Ask the witch about the pull under the tower", clearing,
    [flag(known("magic_sense")), note("topic_detect_tower_residue"), flag("witch_tower_pull_known", false)],
    "topic_witch_tower_pull", "The witch says an unlit mark can still be feeding a separate working. The draw ran inward at the tower.",
    [["player", "The line at the tower went dark. Something below the hinge kept drawing inward."],
      ["witch", "Then darkness only tells you what the stone is doing. Follow the draw to see what it's feeding."]],
    [{ type: "setFlag", flag: "witch_tower_pull_known", value: true }]);
}
