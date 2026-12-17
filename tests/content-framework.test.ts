import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { composeAct1SourcePack } from "../src/content/story";
import { applyFrameworkMetadata } from "../src/content/editableContent";
import { validateEditableContent, cloneContent } from "../src/content/runtimeOverrides";
import { actionMasteryBreakdown, masteryCurveSpeed } from "../src/engine/modifiers";
import { veteranTestGame, skipDialogue } from "./helpers";

describe("location-focused Act 1 authoring packs", () => {
  it("recomposes the Act 1 inventory without loss or duplication", () => {
    const act1 = composeAct1SourcePack();

    expect(act1.packId).toBe("act1_kidnapping");
    expect(act1.npcs).toHaveLength(11);
    expect(act1.npcs?.find((npc) => npc.id === "sema")?.name).toBe("Old Sema");
    expect(act1.regions).toHaveLength(1);
    expect(act1.actions).toHaveLength(105);
    expect(act1.storyEvents).toHaveLength(128);
    expect(act1.dialogues).toHaveLength(54);
    expect(act1.loreFragments).toHaveLength(5);
    expect(act1.journalTopics).toHaveLength(60);
    expect(act1.journalTopics?.some(topic => topic.id === "topic_serah_watch_drill")).toBe(true);
    expect(act1.deposits).toHaveLength(2);

    expect(act1.actions?.[0]?.id).toBe("act_search_hedgerow");
    expect(act1.actions?.filter((action) => /act_read_candidate_screening|act_read_vane_authorization|act_calibrate_/.test(action.id)).map((action) => action.id)).toEqual([
      "act_calibrate_soulscape_terminal",
      "act_read_candidate_screening",
      "act_read_vane_authorization",
      "act_calibrate_terminal_mark",
      "act_calibrate_opening_catastrophe",
      "act_calibrate_corrected_catastrophe",
    ]);
    expect(act1.storyEvents?.[0]?.id).toBe("evt_opening");
    expect(act1.storyEvents?.some((event) => event.id === "evt_orchard_stranded")).toBe(true);
    expect(act1.storyEvents?.some((event) => event.id === "evt_act1_complete")).toBe(true);
    expect(act1.loopStateMachines).toHaveLength(2);
    expect(act1.catastropheProfiles).toHaveLength(2);
    expect(act1.deadlineKnowledge).toHaveLength(3);
  });
});

describe("editable content framework", () => {
  it("rejects a malformed earlier-loop dialogue condition in a live edit", () => {
    const content = cloneContent(applyFrameworkMetadata(loadContent()));
    const condition = content.dialogues.dlg_sema_delivery.loopVariants![0].condition;
    Object.assign(condition, { fromEarlierLoop: "true" });
    expect(() => validateEditableContent(content)).toThrow(/journalTopic fromEarlierLoop must be a boolean/);
  });

  it("applies JSON-authored map positions, mastery groups and practice tuning", () => {
    const content = applyFrameworkMetadata(loadContent());

    expect(content.regions.amulet_hollow.mapPosition).toEqual({ x: 735, y: 315 });
    expect(content.actions.act_gather_hedgerow_herbs.masteryGroup).toBe("gathering");
    expect(content.actions.act_fight_bandit_sentry.masteryGroup).toBe("combat");

    const sword = content.actions.act_fight_bandit_sentry.methods.find((method) => method.id === "method_sword")!;
    expect(sword.practice?.repsPerLoopSec).toBeCloseTo(1 / 600, 8);
  });

  it("keeps broad familiarity slower than exact-task familiarity by default", () => {
    const content = applyFrameworkMetadata(loadContent());
    const cfg = content.balance.mastery;
    const group = cfg.groups.gathering;

    const taskAtFive = masteryCurveSpeed(5, cfg.task);
    const groupAtFive = masteryCurveSpeed(5, {
      maxSpeed: group.maxSpeed ?? cfg.group.maxSpeed,
      softCapReps: group.softCapReps ?? cfg.group.softCapReps,
    });

    expect(taskAtFive).toBeGreaterThan(groupAtFive);
    expect(group.repGain).toBeLessThan(cfg.defaultTaskRepGain);
  });

  it("round-trips resolved content as plain JSON for the Content Studio", () => {
    const content = applyFrameworkMetadata(loadContent());
    const json = JSON.stringify(content);
    const restored = validateEditableContent(JSON.parse(json));
    const clone = cloneContent(restored);

    expect(clone.actions.act_fight_bandit_sentry.methods[0].baseTimeCostSec).toBeGreaterThan(0);
    expect(clone.storyEvents.length).toBe(content.storyEvents.length);
    expect(clone.balance.mastery.totalMaxSpeed).toBe(6);
  });

  it("rejects malformed and colliding work contracts in editable content", () => {
    const content = cloneContent(loadContent());
    const a = content.actions.act_train_swordplay;
    const b = content.actions.act_gather_wood;
    a.persistentWork = { key: "work_research_shared", goal: 100, unitsPerAction: 25 };
    b.persistentWork = { key: "work_research_shared", goal: 100, unitsPerAction: 25 };
    for (const method of b.methods) {
      delete method.grants;
      delete method.onceSolvedFlag;
    }
    expect(() => validateEditableContent(content)).toThrow(/duplicate persistentWork/i);
    b.persistentWork.key = "work_research_unique";
    a.persistentWork.unitsPerAction = Infinity;
    expect(() => validateEditableContent(content)).toThrow(/persistentWork.unitsPerAction/i);
    a.persistentWork.unitsPerAction = 25;
    a.persistentWork.key = "explore_amulet_hollow";
    expect(() => validateEditableContent(content)).toThrow(/research key/i);
  });

  it("rejects a fatal observation linked to a missing journal topic", () => {
    const content = cloneContent(loadContent());
    content.actions.act_taste_unknown_fungus.methods[0].danger!.deathJournalTopicId = "missing_topic";
    expect(() => validateEditableContent(content)).toThrow(/unknown death journal topic/i);
  });

  it("uses separate exact-task and group ledgers for a real action", () => {
    const g = veteranTestGame();
    const action = g.content.actions.act_gather_hedgerow_herbs;
    const method = action.methods[0];
    const mastery = actionMasteryBreakdown(g.state, g.content, action, method);

    expect(mastery.taskRepId).toBe("rep_task_act_gather_hedgerow_herbs");
    expect(mastery.groupRepId).toBe("rep_group_gathering");
    expect(mastery.taskRepGain).toBeGreaterThan(mastery.groupRepGain);
  });
});

describe("rich activity transcript", () => {
  it("logs actions, events, journal text and lore text rather than only terse breadcrumbs", () => {
    const g = veteranTestGame();
    g.state.flags.bandit_wall_cleared = true;
    g.state.loop.currentRegionId = "bandit_camp";
    g.state.loop.worldState.camp_infiltrated = true;

    expect(g.performAction("act_search_command_tent")).toBe(true);
    g.advanceLoop(2000);

    const kinds = g.state.loop.log.map((entry) => entry.kind);
    expect(kinds).toContain("action");
    expect(kinds).toContain("event");
    expect(kinds).toContain("journal");
    expect(kinds).toContain("lore");

    const journal = g.state.loop.log.find((entry) => entry.kind === "journal" && entry.title?.includes("Where They Took"));
    expect(journal?.text).toMatch(/basalt tower/i);
    const lore = g.state.loop.log.find((entry) => entry.kind === "lore" && entry.title?.includes("Bandits"));
    expect(lore?.text.length).toBeGreaterThan(20);
    skipDialogue(g);
  });
});
