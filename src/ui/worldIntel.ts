import type { Game } from "../engine/Game";
import { allConditionsMet } from "../engine/conditions";
import { isSkillKnown } from "../engine/skills";

export function trackingPracticeLead(g: Game): string | null {
  if (!g.state.flags.tracking_curriculum_known) return null;
  if (g.state.persistent.journal.topics.includes("poi_hollow_game_trail")) {
    return "Toren’s lesson: compare the prints at the seep in the Hollow.";
  }
  return "Toren’s lesson: survey the Hollow until you find the deer trail in the western bracken.";
}

export function trackingIntroduced(g: Game): boolean {
  return Boolean(g.state.flags.tracking_curriculum_known) && !isSkillKnown(g.state, "tracking");
}

export function campRouteAdvisory(g: Game, regionId: string): string | null {
  if (regionId !== "bandit_camp" || !g.state.persistent.journal.topics.includes("topic_bandit_movements")) return null;
  const bypass = g.content.regions[regionId]?.arrivalEncounter?.safeIf;
  if (bypass && allConditionsMet(g.state, g.content, bypass)) return null;
  if (g.state.flags.camp_patrol_approach_known) {
    return "You know a covered approach. Getting through the opening still takes practiced quiet movement.";
  }
  return "From your patrol notes: the cart track is exposed. Trace a covered approach before going in.";
}

export function nextLoopLead(g: Game): string | null {
  if (g.state.loop.worldState["act1_completed_this_loop"] === true || !g.summary) return null;
  if (!g.state.flags.wore_amulet_once) return "You return to the orchard, before the amulet. Keep the torchlight in sight if you want to follow the riders.";
  const topics = g.state.persistent.journal.topics;
  if (g.summary.interruptedAction && g.summary.interruptedAction.actionLabel === g.content.actions.act_fight_bandit_sentry?.displayName && topics.includes("poi_hollow_campsite")) {
    return "You remember where the hunter’s sword lies. Pick it up without searching, then try drilling before facing the sentry again.";
  }
  if (g.summary.interruptedAction && g.summary.interruptedAction.actionLabel === g.content.actions.act_camp_guarded_approach?.displayName && topics.includes("topic_camp_guarded_approach")) {
    return "Reaching the camp’s edge isn’t getting inside. Return to Forest Path and look for a covered approach rather than using the cart track again.";
  }
  if (g.summary.interruptedAction?.actionLabel === g.content.actions.act_taste_unknown_fungus?.displayName &&
    topics.includes("topic_hollow_dark_ring") && !g.state.flags.silver_gill_inkcap_identified) {
    return "You remember the dark ring near the foot and the weakness that followed. At the birch, check which caps have that ring before you try anything else.";
  }
  if (g.state.loop.journalGainedThisLoop.includes("topic_bram_aftermath")) {
    return "You can go straight to the split yew off Forest Path next time. If you get there earlier, you may be able to reach the traveler alive.";
  }
  return null;
}

export function orchardAfterTheRaid(g: Game, regionId: string): string | null {
  if (regionId !== "orchard_row" || !(g.state.loop.worldState.raid_happened || g.state.flags.wore_amulet_once)) return null;
  return "The hedgerow is still here. The broken fence points toward the woods, but {friend} is gone.";
}
