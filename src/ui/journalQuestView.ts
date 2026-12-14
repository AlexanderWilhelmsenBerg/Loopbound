import { orchardQuest, rescueQuest, sideJournalQuests } from "../content/journalQuests";
import type { JournalQuestDefinition, JournalStep, QuestStatus } from "../content/journalQuests";
import { allConditionsMet, conditionMet } from "../engine/conditions";
import type { Game } from "../engine/Game";
import { regionKnown } from "../engine/LoopManager";
import { findKnownRoute } from "./knownRoute";

export interface JournalQuestEntry {
  id: string;
  title: string;
  text: string;
  detail?: string;
  actionId?: string;
  status: QuestStatus;
  destination?: { id: string; name: string; firstLeg?: string; here: boolean; blocked: boolean };
}

function projectQuest(game: Game, quest: JournalQuestDefinition, visible: Set<string>, travelBlocked: boolean): JournalQuestEntry | null {
  const { state, content } = game;
  if (!allConditionsMet(state, content, quest.introduced)) return null;
  const step = quest.steps.find((candidate) => stepKnown(game, candidate));
  if (!step) return null;
  const target = step.region ?? (step.action && content.actions[step.action]?.regionId);
  let destination: JournalQuestEntry["destination"];
  if (target && regionKnown(state, content, target)) {
    const here = target === state.loop.currentRegionId;
    const path = findKnownRoute(state, content, target);
    destination = {
      id: target,
      name: content.regions[target].displayName,
      firstLeg: path.length > 1 ? content.regions[path[0]].displayName : undefined,
      here,
      blocked: !here && (path.length === 0 || travelBlocked),
    };
  }
  const hasActionLink = destination?.here && step.action && visible.has(step.action) &&
    !(content.actions[step.action].repeatable === false && game.actionDoneThisLoop(step.action));
  return {
    id: quest.id,
    title: quest.title,
    text: step.text,
    detail: step.detail,
    actionId: hasActionLink ? step.action : undefined,
    status: step.status ?? "active",
    destination,
  };
}

function stepKnown({ state, content }: Game, step: JournalStep): boolean {
  return (!step.witnessed || state.loop.firedEvents.includes(step.witnessed)) &&
    (!step.runningAction || (state.loop.activeTask?.kind === "action" && state.loop.activeTask.id === step.runningAction)) &&
    (!step.action || Object.prototype.hasOwnProperty.call(content.actions, step.action)) &&
    (!step.unless || !conditionMet(state, content, step.unless)) &&
    allConditionsMet(state, content, step.when);
}

export function journalQuestEntries(game: Game) {
  const { flags, loop } = game.state;
  const visible = new Set(game.visibleActions().map((action) => action.id));
  const encounter = game.forcedAction();
  const travelBlocked = encounter !== null;
  const read = (quest: JournalQuestDefinition) => projectQuest(game, quest, visible, travelBlocked);
  const afterRaid = flags.wore_amulet_once === true || loop.worldState.raid_happened === true;
  const main = read(afterRaid && encounter ? {
    ...rescueQuest,
    steps: [{ text: "Resolve the encounter in front of you before moving on.", detail: encounter.displayName, action: encounter.id }],
  } : afterRaid ? rescueQuest : orchardQuest);
  const side = sideJournalQuests.flatMap((quest) => {
    const entry = read(quest);
    return entry ? [entry] : [];
  });
  return { main, side };
}
