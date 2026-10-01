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
});
