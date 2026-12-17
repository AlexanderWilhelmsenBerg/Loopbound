import { orchardQuest, rescueQuest, sideJournalQuests } from "../content/journalQuests";
import type { JournalQuestDefinition, JournalStep, QuestStatus } from "../content/journalQuests";
import { allConditionsMet, conditionMet } from "../engine/conditions";
import type { Game } from "../engine/Game";
import { regionKnown } from "../engine/LoopManager";
import { D, fmt } from "../engine/num";
import type { ActionMethod } from "../model/content";
import { findKnownRoute } from "./knownRoute";

interface Destination {
  id: string;
  name: string;
  firstLeg?: string;
  here: boolean;
  blocked: boolean;
}

interface Supply {
  id: string;
  name: string;
  amount: number;
  held: string;
  ready: boolean;
  paid: boolean;
  consumed: boolean;
  sources: { text: string; actionId?: string; destination?: Destination }[];
}

export interface JournalQuestEntry {
  id: string;
  title: string;
  text: string;
  detail?: string;
  hint?: string;
  actionId?: string;
  status: QuestStatus;
  destination?: Destination;
  preparing: Supply[];
  methods: { id: string; name: string; supplies: Supply[] }[];
  story: { title?: string; text: string }[];
}

function knownDestination({ state, content }: Game, target: string | undefined, travelBlocked: boolean): Destination | undefined {
  if (!target || !regionKnown(state, content, target)) return undefined;
  const here = target === state.loop.currentRegionId;
  const path = findKnownRoute(state, content, target);
  return {
    id: target,
    name: content.regions[target].displayName,
    firstLeg: path.length > 1 ? content.regions[path[0]].displayName : undefined,
    here,
    blocked: !here && (path.length === 0 || travelBlocked),
  };
}

function projectQuest(game: Game, quest: JournalQuestDefinition, visible: Set<string>, travelBlocked: boolean): JournalQuestEntry | null {
  const { state, content } = game;
  if (!allConditionsMet(state, content, quest.introduced)) return null;
  const task = state.loop.activeTask;
  const running = task?.kind === "action" ? content.actions[task.id]?.methods.find(method => method.id === task.methodId) : undefined;
  const activeStep = (candidate: JournalStep) =>
    stepKnown(game, candidate, candidate.action === task?.id ? running?.costs : undefined);
  const step = (running && quest.steps.find(candidate =>
    candidate.action === task?.id && candidate.method === running.id && activeStep(candidate))) ?? quest.steps.find(activeStep);
  if (!step) return null;
  const action = step.action ? content.actions[step.action] : undefined;
  const destination = knownDestination(game, step.region ?? action?.regionId, travelBlocked);
  const hasActionLink = action && destination?.here && visible.has(action.id) &&
    !(action.repeatable === false && game.actionDoneThisLoop(action.id));
  const runningMethod = task?.kind === "action" && task.id === action?.id ? task.methodId : undefined;
  const methodKnown = (method: ActionMethod) =>
    game.methodDiscovered(method) && allConditionsMet(state, content,
      method.requirements?.filter(condition => condition.type !== "resourceAtLeast" && condition.type !== "region"));
  const knownMethods = destination && action ? action.methods.filter(method =>
    runningMethod ? method.id === runningMethod : (!step.method || step.method === method.id) && methodKnown(method)) : [];

  function projectSupply(id: string, amount: number, consumed = false): Supply {
    const held = state.loop.resources[id] ?? D(0);
    const sources = (quest.sources ?? []).flatMap(source => {
      if (source.resourceId !== id || !allConditionsMet(state, content, source.when)) return [];
      const sourceAction = source.action ? content.actions[source.action] : undefined;
      const region = source.region ?? sourceAction?.regionId;
      const place = knownDestination(game, region, travelBlocked);
      if (region && !place) return [];
      const actionId = place?.here && sourceAction && visible.has(sourceAction.id) &&
        !(sourceAction.repeatable === false && game.actionDoneThisLoop(sourceAction.id)) ? sourceAction.id : undefined;
      return [{ text: source.text, destination: place, actionId }];
    });
    return {
      id, amount, consumed, sources, held: fmt(held),
      name: content.resources[id]?.displayName ?? id,
      ready: held.gte(amount), paid: Boolean(runningMethod && consumed),
    };
  }

  const methods = knownMethods.map(method => {
    const carried = new Map<string, number>();
    const costs = new Map<string, number>();
    for (const requirement of [...(step.when ?? []), ...(method.requirements ?? []), ...(action?.visibleIf ?? [])]) {
      if (requirement.type !== "resourceAtLeast") continue;
      const { resourceId, amount } = requirement;
      carried.set(resourceId, Math.max(carried.get(resourceId) ?? 0, amount));
    }
    for (const { resourceId, amount } of method.costs ?? []) {
      costs.set(resourceId, (costs.get(resourceId) ?? 0) + amount);
    }
    const ids = new Set([...costs.keys(), ...carried.keys()]);
    return {
      id: method.id,
      name: method.label,
      supplies: Array.from(ids, id => projectSupply(
        id, Math.max(carried.get(id) ?? 0, costs.get(id) ?? 0), costs.has(id),
      )),
    };
  });
  const included = new Set(methods.flatMap(method => method.supplies.map(supply => supply.id)));
  const preparing = (step.supplies ?? []).filter(supply => !included.has(supply.resourceId))
    .map(({ resourceId, amount }) => projectSupply(resourceId, amount));
  const story = (quest.story ?? []).flatMap(note => {
    if (!allConditionsMet(state, content, note.when)) return [];
    if (note.topic) {
      const topic = content.journalTopics[note.topic];
      return topic && state.persistent.journal.topics.includes(note.topic)
        ? [{ title: topic.title, text: topic.entryText }] : [];
    }
    return note.text ? [{ text: note.text }] : [];
  });

  return {
    id: quest.id,
    title: quest.title,
    text: step.text,
    detail: step.detail,
    hint: step.hint,
    actionId: hasActionLink ? action.id : undefined,
    status: step.status ?? "active",
    destination, preparing, methods, story,
  };
}

function stepKnown({ state, content }: Game, step: JournalStep, paid?: ActionMethod["costs"]): boolean {
  const requirements = step.when?.filter(condition => {
    if (condition.type !== "resourceAtLeast" || !paid) return true;
    const spent = paid.filter(cost => cost.resourceId === condition.resourceId).reduce((total, cost) => total + cost.amount, 0);
    return (state.loop.resources[condition.resourceId] ?? D(0)).add(spent).lt(condition.amount);
  });
  return (!step.witnessed || state.loop.firedEvents.includes(step.witnessed)) &&
    (!step.runningAction || (state.loop.activeTask?.kind === "action" && state.loop.activeTask.id === step.runningAction)) &&
    (!step.action || Object.prototype.hasOwnProperty.call(content.actions, step.action)) &&
    (!step.unless || !conditionMet(state, content, step.unless)) &&
    allConditionsMet(state, content, requirements);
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
    steps: [{ text: "Resolve the encounter in front of you before moving on.", hint: "Open World here. The encounter must end before you can take another route.", detail: encounter.displayName, action: encounter.id }],
  } : afterRaid ? rescueQuest : orchardQuest);
  const side = sideJournalQuests.flatMap((quest) => {
    const entry = read(quest);
    return entry ? [entry] : [];
  });
  return { main, side };
}
