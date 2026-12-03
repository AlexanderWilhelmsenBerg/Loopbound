import { describe, expect, it } from "vitest";
import { loadContent } from "../src/content";
import { cloneContent, validateEditableContent } from "../src/content/runtimeOverrides";

function editable() {
  return cloneContent(loadContent());
}

describe("Slice 11 editable-content validation", () => {
  it("accepts the shipped Slice 11 deadline architecture", () => {
    expect(() => validateEditableContent(editable())).not.toThrow();
  });

  it("rejects drift in the 48h and 120h catastrophe profiles", () => {
    const a = editable();
    a.catastropheProfiles.catastrophe_uncorrected.absoluteDeadlineSec = 172801;
    expect(() => validateEditableContent(a)).toThrow(/172800/);

    const b = editable();
    b.catastropheProfiles.catastrophe_corrected.absoluteDeadlineSec = 431999;
    expect(() => validateEditableContent(b)).toThrow(/432000/);
  });

  it("rejects drift in the strict 36h and old-window boundaries", () => {
    const a = editable();
    const coupling = a.storyEvents.find((event) => event.id === "evt_terminal_coupling_deadline")!;
    if (coupling.trigger.type !== "inLoopBoundary") throw new Error("expected inLoopBoundary");
    coupling.trigger.sec = 129601;
    expect(() => validateEditableContent(a)).toThrow(/129600/);

    const b = editable();
    const oldWindow = b.storyEvents.find((event) => event.id === "evt_old_catastrophe_window_passed")!;
    if (oldWindow.trigger.type !== "inLoopBoundary") throw new Error("expected inLoopBoundary");
    oldWindow.trigger.sec = 172799;
    expect(() => validateEditableContent(b)).toThrow(/172800/);
  });

  it("validates hidden activity and unrevealed inactivation authoring", () => {
    const hidden = editable();
    const evt = hidden.storyEvents.find((e) => e.id === "evt_terminal_coupling_deadline")!;
    (evt as unknown as Record<string, unknown>).hideActivity = "true";
    expect(() => validateEditableContent(hidden)).toThrow(/hideActivity.*boolean/i);

    const knowledge = editable();
    knowledge.deadlineKnowledge.deadline_terminal_coupling.unobservedWhen = [
      { type: "loopState", machineId: "not_a_state_machine", state: "coupled" },
    ];
    expect(() => validateEditableContent(knowledge)).toThrow(/unobservedWhen.*not_a_state_machine/i);
  });

  it("rejects duplicate DeadlineKnowledge stage ranks", () => {
    const content = editable();
    const deadline = content.deadlineKnowledge.deadline_terminal_coupling;
    deadline.stages[1].rank = deadline.stages[0].rank;
    expect(() => validateEditableContent(content)).toThrow(/repeats stage rank/i);
  });

  it("accepts selector-free interrupts and Method-only interrupts", () => {
    const anyAction = editable();
    const event = anyAction.storyEvents.find((candidate) => candidate.id === "evt_terminal_coupling_deadline")!;
    const interrupt = event.effects.find((effect) => effect.type === "interruptActiveTask");
    if (!interrupt || interrupt.type !== "interruptActiveTask") throw new Error("missing interrupt");
    delete interrupt.actionId;
    expect(() => validateEditableContent(anyAction)).not.toThrow();

    const byMethod = editable();
    const methodEvent = byMethod.storyEvents.find((candidate) => candidate.id === "evt_terminal_coupling_deadline")!;
    const methodInterrupt = methodEvent.effects.find((effect) => effect.type === "interruptActiveTask");
    if (!methodInterrupt || methodInterrupt.type !== "interruptActiveTask") throw new Error("missing interrupt");
    delete methodInterrupt.actionId;
    methodInterrupt.methodIds = ["m_present_proof"];
    expect(() => validateEditableContent(byMethod)).not.toThrow();
  });

  it("rejects interruptActiveTask Method typos, including action-scoped typos", () => {
    const content = editable();
    const event = content.storyEvents.find((candidate) => candidate.id === "evt_terminal_coupling_deadline")!;
    const interrupt = event.effects.find((effect) => effect.type === "interruptActiveTask");
    if (!interrupt || interrupt.type !== "interruptActiveTask") throw new Error("missing interrupt");
    interrupt.methodIds = ["m_typo"];
    expect(() => validateEditableContent(content)).toThrow(/unknown Method: m_typo/i);
  });

  it("rejects evidence-prefix count gates", () => {
    const content = editable();
    content.actions.act_fuse_the_proof.visibleIf = [
      { type: "journalTopicCountAtLeast", prefix: "evidence_", count: 4 },
    ];
    expect(() => validateEditableContent(content)).toThrow(/evidence_ prefix/i);
  });

  it("rejects a rescue transition that ends the loop", () => {
    const content = editable();
    const rescue = content.storyEvents.find((event) => event.id === "evt_ending_argue")!;
    rescue.effects.push({
      type: "endLoop",
      cause: "objective_complete",
      headline: "Done",
    });
    expect(() => validateEditableContent(content)).toThrow(/successful rescue cannot end the loop/i);
  });

  it("rejects a rescue transition that sets legacy campaignComplete", () => {
    const content = editable();
    const rescue = content.storyEvents.find((event) => event.id === "evt_ending_argue")!;
    rescue.effects.push({ type: "setFlag", flag: "campaignComplete", value: true });
    expect(() => validateEditableContent(content)).toThrow(/campaignComplete/i);
  });

  it("rejects setLoopFlag writes to registered loop-state-machine IDs", () => {
    const eventContent = editable();
    const rescue = eventContent.storyEvents.find((event) => event.id === "evt_ending_argue")!;
    rescue.effects.push({ type: "setLoopFlag", flag: "terminal_coupling", value: "prevented" });
    expect(() => validateEditableContent(eventContent)).toThrow(/cannot write loop state machine "terminal_coupling"/i);

    const grantContent = editable();
    const method = grantContent.actions.act_confront_wizard.methods.find(
      (candidate) => candidate.id === "m_plead",
    )!;
    method.grants ??= [];
    method.grants.push({ type: "setLoopFlag", flag: "terminal_coupling", value: "prevented" });
    expect(() => validateEditableContent(grantContent)).toThrow(/cannot write loop state machine "terminal_coupling"/i);
  });

  it("validates DeadlineKnowledge optional field types and exact-stage source of truth", () => {
    const historical = editable();
    (historical.deadlineKnowledge.deadline_terminal_coupling as unknown as Record<string, unknown>)
      .historicalWhenInactive = "false";
    expect(() => validateEditableContent(historical)).toThrow(/historicalWhenInactive must be boolean/i);

    const prefix = editable();
    (prefix.deadlineKnowledge.deadline_terminal_coupling as unknown as Record<string, unknown>)
      .exactPrefix = 42;
    expect(() => validateEditableContent(prefix)).toThrow(/exactPrefix must be a string/i);

    const exactText = editable();
    const exactStage = exactText.deadlineKnowledge.deadline_terminal_coupling.stages.find(
      (stage) => stage.precision === "exact",
    )!;
    exactStage.text = "129600";
    expect(() => validateEditableContent(exactText)).toThrow(/exact stages cannot author text/i);
  });

  it("accepts a generic strict boundary at loop start", () => {
    const content = editable();
    content.storyEvents.push({
      id: "__loop_start_boundary",
      trigger: { type: "inLoopBoundary", sec: 0 },
      effects: [{ type: "log", text: "Loop-start boundary probe." }],
    });
    expect(() => validateEditableContent(content)).not.toThrow();
  });


  it("validates event priorities and locks the corrected-catastrophe 300/200/100 chain", () => {
    const drift = editable();
    drift.storyEvents.find((event) => event.id === "evt_act1_complete")!.priority = 400;
    expect(() => validateEditableContent(drift)).toThrow(/evt_act1_complete.*priority 100/i);

    const malformed = editable();
    const probe = malformed.storyEvents.find((event) => event.id === "evt_bandit_ambush")!;
    (probe as unknown as Record<string, unknown>).priority = Number.POSITIVE_INFINITY;
    expect(() => validateEditableContent(malformed)).toThrow(/priority.*finite/i);
  });

  it("applies rescue safety validation to exploration milestone effects", () => {
    const content = editable();
    const region = Object.values(content.regions).find(
      (candidate) => candidate.exploration?.milestones?.length,
    )!;
    const milestone = region.exploration!.milestones[0];
    milestone.effects.push(
      { type: "transitionLoopState", machineId: "terminal_coupling", to: "prevented" },
      { type: "setFlag", flag: "campaignComplete", value: true },
      { type: "endLoop", cause: "objective_complete", headline: "Done" },
    );
    expect(() => validateEditableContent(content)).toThrow(/successful rescue cannot end the loop|campaignComplete/i);
  });


  it("rejects malformed StoryEvent IDs and corrected-event profile drift", () => {
    const badId = editable();
    (badId.storyEvents[0] as unknown as Record<string, unknown>).id = 42;
    expect(() => validateEditableContent(badId)).toThrow(/StoryEvent id must be a non-blank string/i);

    const wrongProfile = editable();
    const act1 = wrongProfile.storyEvents.find((event) => event.id === "evt_act1_complete")!;
    if (act1.trigger.type !== "catastropheDeadlineReached") throw new Error("expected catastrophe hook");
    act1.trigger.profileId = "catastrophe_uncorrected";
    expect(() => validateEditableContent(wrongProfile)).toThrow(/evt_act1_complete.*catastrophe_corrected/i);
  });

  it("locks the canonical terminal_coupling physical wiring", () => {
    const initial = editable();
    initial.loopStateMachines.terminal_coupling.initialState = "prevented";
    expect(() => validateEditableContent(initial)).toThrow(/initialState must remain unresolved/i);

    const mapping = editable();
    mapping.loopStateMachines.terminal_coupling.catastropheProfileByState!.prevented =
      "catastrophe_uncorrected";
    expect(() => validateEditableContent(mapping)).toThrow(/profile mapping/i);

    const transitions = editable();
    transitions.loopStateMachines.terminal_coupling.transitions = [
      { from: "unresolved", to: "prevented" },
    ];
    expect(() => validateEditableContent(transitions)).toThrow(/transitions must remain exactly/i);
  });

  it("validates scheduled local boundaries and forced-action references", () => {
    const badSchedule = editable();
    const huntStart = badSchedule.storyEvents.find((event) => event.id === "evt_hollow_hunt_loop_start")!;
    const schedule = huntStart.effects.find((effect) => effect.type === "scheduleBoundary");
    if (!schedule || schedule.type !== "scheduleBoundary") throw new Error("missing scheduleBoundary");
    schedule.boundaryId = "missing_boundary";
    expect(() => validateEditableContent(badSchedule)).toThrow(/unknown boundary|unknown scheduled boundary/i);

    const badForce = editable();
    const found = badForce.storyEvents.find((event) => event.id === "evt_sentry_first_search_found")!;
    const force = found.effects.find((effect) => effect.type === "forceAction");
    if (!force || force.type !== "forceAction") throw new Error("missing forceAction");
    force.actionId = "missing_action";
    expect(() => validateEditableContent(badForce)).toThrow(/forceAction.*unknown action|unknown action/i);

    const badCancel = editable();
    const disengaged = badCancel.storyEvents.find((event) => event.id === "evt_sentry_disengaged")!;
    if (disengaged.trigger.type !== "actionCancelled") throw new Error("missing actionCancelled");
    disengaged.trigger.actionId = "missing_action";
    expect(() => validateEditableContent(badCancel)).toThrow(/unknown action trigger|unknown action/i);

    const badTravel = editable();
    const intercept = badTravel.storyEvents.find((event) => event.id === "evt_sentry_exit_intercept")!;
    if (intercept.trigger.type !== "travelStarted") throw new Error("missing travelStarted");
    intercept.trigger.fromRegionId = "missing_region";
    expect(() => validateEditableContent(badTravel)).toThrow(/unknown travel-start region|unknown.*region/i);
  });

});
