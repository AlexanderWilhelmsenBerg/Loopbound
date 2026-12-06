import type { Condition, ContentPack } from "../model/content";

const machineId = "wounded_traveler";
const cutoff = 6 * 3600;
const dayTwo = 24 * 3600;
const cutoffLabel = `Day 1 · ${String(cutoff / 3600).padStart(2, "0")}:00`;
const arrival = "bram_handcart_arrival";
const find = "act_find_bram_shelter";
const bind = "act_bind_bram_wound";
const carry = "act_help_bram_to_handcart";
const visit = "act_visit_bram_at_maren";
const speak = "act_speak_with_bram_after_rest";
const shelterKnown = "bram_shelter_known";
const foundHere = "bram_found_this_loop";

const phase = (state: string): Condition => ({ type: "loopState", machineId, state });
const noMastery = () => ({ taskRepGain: 0, groupRepGain: 0 });

export function installWoundedTraveler(pack: ContentPack): void {
  (pack.flagsDefined ??= []).push(shelterKnown);
  (pack.npcs ??= []).push({ id: "bram", name: "Bram", role: "minor", gender: "boy" });
  (pack.loopStateMachines ??= []).push({
    id: machineId,
    initialState: "bleeding",
    states: ["bleeding", "bandaged", "on_handcart", "in_bed", "awake", "dead"],
    transitions: [
      { from: "bleeding", to: "bandaged" },
      { from: "bleeding", to: "dead" },
      { from: "bandaged", to: "on_handcart" },
      { from: "bandaged", to: "dead" },
      { from: "on_handcart", to: "in_bed" },
      { from: "in_bed", to: "awake" },
    ],
  });

  (pack.actions ??= []).push(
    {
      id: find,
      displayName: "Look below the Forest Path",
      description: "A strip of coat cloth is caught low on a thorn. Under it, someone dragged a heel where most people step over the bank.",
      regionId: "forest_path",
      category: "Search",
      exertion: "Light",
      persistence: ["loopLocalPhysicalOutcome", "persistentCompletion"],
      repeatable: true,
      visibleIf: [
        { type: "flag", flag: "wore_amulet_once", equals: true },
        { type: "loopFlag", flag: foundHere, equals: false },
      ],
      methods: [
        {
          id: "m_follow_bram_drag",
          label: "Follow the drag mark through the bracken",
          primaryStat: "instruction:fieldwork",
          animationCategory: "explore",
          baseTimeCostSec: 1200,
          mastery: noMastery(),
          discoveredIf: [{ type: "flag", flag: shelterKnown, equals: false }],
        },
        {
          id: "m_return_to_bram_shelter",
          label: "Go straight to the split yew",
          primaryStat: "instruction:fieldwork",
          animationCategory: "explore",
          baseTimeCostSec: 120,
          mastery: noMastery(),
          discoveredIf: [{ type: "flag", flag: shelterKnown, equals: true }],
        },
      ],
    },
    {
      id: bind,
      displayName: "Bind Bram’s wound",
      description: `His sash will do if you hold it in place while you tie it. Get him onto Toren’s cart before the sixth bell (${cutoffLabel}).`,
      regionId: "forest_path",
      category: "Treat",
      exertion: "Light",
      persistence: ["loopLocalPhysicalOutcome"],
      repeatable: false,
      visibleIf: [{ type: "loopFlag", flag: foundHere, equals: true }, phase("bleeding")],
      methods: [
        {
          id: "m_bind_bram_with_sash",
          label: "Fold his sash and bind it firmly",
          primaryStat: "instruction:fieldwork",
          animationCategory: "gather",
          baseTimeCostSec: 720,
          mastery: noMastery(),
        },
        {
          id: "m_bind_bram_with_dressing",
          label: "Use one fresh trail dressing",
          primaryStat: "instruction:fieldwork",
          animationCategory: "gather",
          baseTimeCostSec: 300,
          mastery: noMastery(),
          costs: [{ resourceId: "trail_dressing", amount: 1 }],
          discoveredIf: [{ type: "flag", flag: "trail_dressing_recipe_known", equals: true }],
        },
      ],
    },
    {
      id: carry,
      displayName: "Help Toren lift Bram onto his handcart",
      description: `Toren has stopped on the path with his game cart. Get Bram aboard before ${cutoffLabel} so Toren can take him straight to Maren.`,
      regionId: "forest_path",
      category: "Utility",
      exertion: "Moderate",
      persistence: ["loopLocalPhysicalOutcome"],
      repeatable: false,
      visibleIf: [{ type: "loopFlag", flag: foundHere, equals: true }, phase("bandaged")],
      methods: [{
        id: "m_help_bram_to_handcart",
        label: "Help Bram up and send the cart to Bellhollow",
        primaryStat: "instruction:fieldwork",
        animationCategory: "gather",
        baseTimeCostSec: 720,
        mastery: noMastery(),
      }],
    },
    {
      id: visit,
      displayName: "Check on Bram at Maren’s bench",
      description: "Maren has hung a blanket across the alcove. You can see Bram asleep on her spare bed.",
      regionId: "village_bellhollow",
      category: "Social",
      exertion: "None",
      persistence: ["persistentCompletion"],
      repeatable: false,
      visibleIf: [phase("in_bed")],
      methods: [{
        id: "m_visit_bram_in_bed",
        label: "Ask Maren how he is doing",
        primaryStat: "instruction:fieldwork",
        animationCategory: "study_solo",
        baseTimeCostSec: 180,
        mastery: noMastery(),
      }],
    },
    {
      id: speak,
      displayName: "Speak to Bram after his rest",
      description: "Bram has his boots on again and his satchel in his lap. He leaves it there when he sees you.",
      regionId: "village_bellhollow",
      category: "Social",
      exertion: "None",
      persistence: ["persistentCompletion"],
      repeatable: false,
      visibleIf: [phase("awake")],
      methods: [{
        id: "m_speak_to_bram",
        label: "Ask where he was headed",
        primaryStat: "instruction:fieldwork",
        animationCategory: "study_solo",
        baseTimeCostSec: 300,
        mastery: noMastery(),
      }],
    },
  );

  (pack.storyEvents ??= []).push(
    {
      id: "evt_bram_shelter_alive",
      trigger: { type: "actionPerformed", actionId: find },
      conditions: [phase("bleeding")],
      effects: [
        { type: "setFlag", flag: shelterKnown, value: true },
        { type: "setLoopFlag", flag: foundHere, value: true },
        { type: "grantJournal", topicId: "topic_bram_shelter" },
        { type: "grantJournal", topicId: "topic_bram_wound" },
        { type: "showDialogue", dialogueId: "dlg_bram_found" },
      ],
    },
    {
      id: "evt_bram_shelter_aftermath",
      trigger: { type: "actionPerformed", actionId: find },
      conditions: [phase("dead")],
      effects: [
        { type: "setFlag", flag: shelterKnown, value: true },
        { type: "setLoopFlag", flag: foundHere, value: true },
        { type: "grantJournal", topicId: "topic_bram_shelter" },
        { type: "grantJournal", topicId: "topic_bram_aftermath" },
        { type: "showDialogue", dialogueId: "dlg_bram_aftermath" },
      ],
    },
    {
      id: "evt_bram_bound",
      trigger: { type: "actionPerformed", actionId: bind },
      conditions: [phase("bleeding")],
      effects: [
        { type: "transitionLoopState", machineId, to: "bandaged" },
        { type: "log", text: "The binding holds when Bram lies still. Toren is hauling his game cart up the path. Wave him down while there is time." },
      ],
    },
    {
      id: "evt_bram_on_cart",
      trigger: { type: "actionPerformed", actionId: carry },
      conditions: [phase("bandaged")],
      effects: [
        { type: "transitionLoopState", machineId, to: "on_handcart" },
        { type: "scheduleBoundary", boundaryId: arrival, delaySec: 1200 },
        { type: "showDialogue", dialogueId: "dlg_bram_handcart" },
      ],
    },
    ...(["bleeding", "bandaged"] as const).map(stage => ({
      id: `evt_bram_cutoff_${stage}`,
      hideActivity: true,
      trigger: { type: "inLoopBoundary" as const, sec: cutoff },
      conditions: [phase(stage)],
      effects: [
        { type: "transitionLoopState" as const, machineId, to: "dead" },
        { type: "setLoopFlag" as const, flag: foundHere, value: false },
        {
          type: "interruptActiveTask" as const,
          actionId: stage === "bleeding" ? bind : carry,
          logText: "Bram goes still. When you call his name, he does not answer.",
        },
      ],
    })),
    {
      id: "evt_bram_reaches_maren",
      hideActivity: true,
      trigger: { type: "scheduledBoundary", boundaryId: arrival },
      conditions: [phase("on_handcart")],
      effects: [{ type: "transitionLoopState", machineId, to: "in_bed" }],
    },
    {
      id: "evt_bram_after_day_one",
      hideActivity: true,
      trigger: { type: "inLoopBoundary", sec: dayTwo },
      conditions: [phase("in_bed")],
      effects: [
        { type: "transitionLoopState", machineId, to: "awake" },
        { type: "interruptActiveTask", actionId: visit, logText: "A chair scrapes beyond Maren’s curtain. Bram is awake." },
      ],
    },
    {
      id: "evt_bram_visited",
      trigger: { type: "actionPerformed", actionId: visit },
      conditions: [phase("in_bed")],
      effects: [{ type: "showDialogue", dialogueId: "dlg_bram_in_bed" }],
    },
    {
      id: "evt_bram_met_after_rest",
      trigger: { type: "actionPerformed", actionId: speak },
      conditions: [phase("awake")],
      effects: [
        { type: "grantJournal", topicId: "topic_bram_courier" },
        { type: "showDialogue", dialogueId: "dlg_bram_after_rest" },
      ],
    },
  );

  (pack.dialogues ??= []).push(
    {
      id: "dlg_bram_found",
      pausesSim: true,
      lines: [
        { speaker: "narration", text: "Below the split yew, the man has wedged his satchel under his side. You can see his hand tremble even when the ferns are still." },
        { speaker: "bram", text: "Bram. I thought if I stayed off the path, whoever did this would keep walking." },
        { speaker: "narration", text: "His sash is soaked through. He needs to be on the road to Maren before the sixth bell." },
      ],
    },
    {
      id: "dlg_bram_aftermath",
      pausesSim: true,
      lines: [
        { speaker: "narration", text: "Under the split yew, someone has pressed a satchel to a wound. His fingers are cold. You take a moment to fold his coat over him." },
        { speaker: "narration", text: "The split yew is just under the bend, where you step off between the two roots. You can get here sooner." },
      ],
    },
    {
      id: "dlg_bram_handcart",
      pausesSim: true,
      lines: [
        { speaker: "toren", text: "Bram? I’ve cleared this track for him a dozen times. Lift on my count. I’ll have him at Maren’s in twenty minutes. You can come on when you’re ready." },
        { speaker: "bram", text: "The bag goes with me." },
        { speaker: "toren", text: "It’s under your elbow. Hold my sleeve if the road gets rough." },
      ],
    },
    {
      id: "dlg_bram_in_bed",
      pausesSim: true,
      lines: [
        { speaker: "maren", text: "Toren brought him in with the bandage still holding. He’s got a place here for the rest of the day. Let him have his sleep." },
        { speaker: "narration", text: "Bram’s hand has fallen open on top of the blanket. His satchel is tucked beneath the bed where he can find it when he wakes." },
      ],
    },
    {
      id: "dlg_bram_after_rest",
      pausesSim: true,
      lines: [
        { speaker: "bram", text: "Maren said I owe you my hide. I take letters to Ashcourt. Next time you're on that road, ask for my cousin Nella. She knows which doors stay open after dark." },
        { speaker: "bram", text: "Tell her the satchel got back with its owner. She’ll say that’s the usual arrangement." },
      ],
    },
  );

  (pack.journalTopics ??= []).push(
    { id: "topic_bram_shelter", category: "places", title: "The split yew", entryText: "Leave the Forest Path between the roots below the bend. The split yew hides a hollow in the bracken. You can go straight to it next loop." },
    { id: "topic_bram_wound", category: "people", title: "Bram on the Forest Path", entryText: "Bram was bleeding fast under the yew. Bind the wound and send him to Maren with Toren before the sixth bell. A proper dressing would be quicker than folding his sash." },
    { id: "topic_bram_aftermath", category: "people", title: "Too late at the yew", entryText: "The traveler had died by the time you reached him. The drag mark and the coat cloth are there earlier. Next loop go straight to the shelter and see if you can get him to Maren." },
    { id: "topic_bram_courier", category: "people", title: "Bram’s road to Ashcourt", entryText: "On the morning after Toren brought him to Maren’s, Bram said he carries letters to Ashcourt. His cousin Nella knows which doors stay open after dark." },
  );
}
