import { journalSkills } from "../content/journalSkills";
import type { Game } from "../engine/Game";
import { getSkillLearningSnapshot, hasSkillTechnique, isSkillKnown } from "../engine/skills";
import { journalPeopleEntries } from "./journalPeopleView";

export function journalSkillEntries(game: Game) {
  const { state, content } = game;
  const people = new Set(journalPeopleEntries(game).map(person => person.id));
  const visible = new Set(game.visibleActions().map(action => action.id));
  return Object.values(content.skills).flatMap(skill => {
    const guide = journalSkills[skill.id];
    if (!guide || !isSkillKnown(state, skill.id)) return [];
    const learning = getSkillLearningSnapshot(state, content, skill.id);
    if (!learning || learning.competence <= 0) return [];
    const knows = (id: string, evidence: string[]) => people.has(id) || evidence.some(flag => state.flags[flag]);
    const introduced = knows(guide.teacher, guide.evidence);
    const teachers = [introduced ? `${game.speakerName(guide.teacher)} · ${guide.training}.` : guide.search];
    if (skill.id === "sneaking" && knows("serah", ["skill_shadowstep_known"])) {
      teachers.push("Serah teaches quiet footwork and the loose-board drill at the watch yard.");
    }
    if (skill.id === "magic_sense" && state.flags.magic_sense_teacher_terms && !state.flags.magic_sense_witch_taught) {
      teachers.push("Bring two portions of spring water to the basin after learning the second Life scroll.");
    }
    const learned = hasSkillTechnique(state, content, skill.id);
    const technique = skill.intermediateTechnique;
    const coached = learning.trainingLimit !== "Beginner";
    const next = [technique?.lessonActionId, skill.intermediateCourseActionId, ...(guide.lessons ?? []), guide.exercise]
      .find(id => id && visible.has(id) && game.actionReady(content.actions[id]) &&
        content.actions[id].methods.some(method => game.methodAvailable(method) && game.canAffordMethod(method)));
    return [{
      id: skill.id, name: skill.name, rank: learning.rank,
      learn: guide.taught && state.flags[guide.taught.flag] ? guide.taught.learn : guide.learn,
      teachers,
      practice: coached ? guide.coach : guide.practice,
      technique: learned ? technique : undefined,
      action: next ? content.actions[next] : undefined,
    }];
  });
}
