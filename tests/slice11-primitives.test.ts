import { describe, expect, it } from "vitest";
import { evaluateEvents } from "../src/engine/EventEngine";
import { newTestGame, veteranTestGame } from "./helpers";

function fireFlagEvent(
  g: ReturnType<typeof newTestGame>,
  flag: string,
): string[] {
  return evaluateEvents(
    {
      state: g.state,
      content: g.content,
      showDialogue: () => undefined,
      endLoop: () => undefined,
      grantAptitudeXp: () => undefined,
      grantResource: () => undefined,
      toast: () => undefined,
      playMusicCue: () => undefined,
    },
    { kind: "flagSet", flag },
  );
}

describe("Slice 11 generic primitive invariants", () => {
  it("fails closed when setLoopFlag targets a registered loop-state machine", () => {
    const g = veteranTestGame();
    g.content.storyEvents.push({
      id: "__reserved_loop_state_write",
      trigger: { type: "flagSet", flag: "__reserved_write_probe" },
      effects: [
        { type: "setLoopFlag", flag: "terminal_coupling", value: "prevented" },
      ],
    });

    fireFlagEvent(g, "__reserved_write_probe");

    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.state.loop.doomClock).toMatchObject({
      profileId: "catastrophe_uncorrected",
      totalDurationSec: 172800,
    });
  });

  it("fails closed when a Method grant targets a registered loop-state machine", () => {
    const g = veteranTestGame();
    g.state.loop.currentRegionId = "amulet_hollow";
    g.content.actions.__reserved_loop_grant = {
      id: "__reserved_loop_grant",
      displayName: "Reserved loop-state grant probe",
      regionId: "amulet_hollow",
      repeatable: false,
      category: "Utility",
      exertion: "None",
      persistence: [],
      methods: [
        {
          id: "m_reserved_loop_grant",
          label: "Probe reserved loop state",
          primaryStat: "muscleMemory:investigation",
          animationCategory: "idle",
          baseTimeCostSec: 1,
          grants: [
            { type: "setLoopFlag", flag: "terminal_coupling", value: "prevented" },
          ],
        },
      ],
    };

    expect(g.performAction("__reserved_loop_grant", "m_reserved_loop_grant")).toBe(true);
    g.advanceLoop(1);

    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.state.loop.doomClock.profileId).toBe("catastrophe_uncorrected");
  });

  it("selector-free interruptActiveTask cancels travel", () => {
    const g = veteranTestGame();
    g.state.loop.worldState.path_open = true;
    expect(g.travelTo("forest_path")).toBe(true);
    expect(g.state.loop.activeTask?.kind).toBe("travel");

    g.content.storyEvents.push({
      id: "__interrupt_any_travel",
      trigger: { type: "flagSet", flag: "__interrupt_any_travel_probe" },
      effects: [{ type: "interruptActiveTask" }],
    });

    fireFlagEvent(g, "__interrupt_any_travel_probe");

    expect(g.state.loop.activeTask).toBeNull();
    expect(g.state.loop.currentRegionId).toBe("amulet_hollow");
  });

  it("selector-free interruptActiveTask cancels study", () => {
    const g = veteranTestGame();
    g.state.loop.activeTask = {
      kind: "study",
      id: "evocation",
      label: "Study Evocation",
      totalLoopSec: 100,
      remainingLoopSec: 100,
      animationCategory: "study",
    };
    g.content.storyEvents.push({
      id: "__interrupt_any_study",
      trigger: { type: "flagSet", flag: "__interrupt_any_study_probe" },
      effects: [{ type: "interruptActiveTask" }],
    });

    fireFlagEvent(g, "__interrupt_any_study_probe");

    expect(g.state.loop.activeTask).toBeNull();
  });

  it("action selectors do not cancel travel", () => {
    const g = veteranTestGame();
    g.state.loop.worldState.path_open = true;
    expect(g.travelTo("forest_path")).toBe(true);
    expect(g.state.loop.activeTask?.kind).toBe("travel");

    g.content.storyEvents.push({
      id: "__interrupt_action_only",
      trigger: { type: "flagSet", flag: "__interrupt_action_only_probe" },
      effects: [
        { type: "interruptActiveTask", actionId: "act_confront_wizard" },
      ],
    });

    fireFlagEvent(g, "__interrupt_action_only_probe");

    expect(g.state.loop.activeTask?.kind).toBe("travel");
  });

  it("ends the loop even when catastrophe observation content throws", () => {
    const g = veteranTestGame();
    g.content.storyEvents.push({
      id: 42,
      repeatable: true,
      trigger: {
        type: "catastropheDeadlineReached",
        profileId: "catastrophe_uncorrected",
      },
      effects: [{ type: "log", text: "Malformed observation probe." }],
    } as any);
    g.state.loop.doomClock.elapsedSec = g.state.loop.doomClock.totalDurationSec;
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.totalDurationSec;

    expect(() => g.advanceLoop(1)).not.toThrow();
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.summary?.cause).toBe("doom_clock_expired");
  });


  it("catastrophe observation cannot replace physical expiry with endLoop", () => {
    const g = veteranTestGame();
    g.content.storyEvents.push({
      id: "__bad_expiry_end_loop",
      repeatable: true,
      priority: 1000,
      trigger: {
        type: "catastropheDeadlineReached",
        profileId: "catastrophe_uncorrected",
      },
      effects: [
        {
          type: "endLoop",
          cause: "objective_complete",
          headline: "Wrong ending",
        },
      ],
    });
    g.state.loop.doomClock.elapsedSec = g.state.loop.doomClock.totalDurationSec;
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.totalDurationSec;

    g.advanceLoop(1);

    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.summary?.cause).toBe("doom_clock_expired");
  });

  it("catastrophe observation cannot transition physical loop state", () => {
    const g = veteranTestGame();
    g.content.storyEvents.push({
      id: "__bad_expiry_transition",
      repeatable: true,
      priority: 1000,
      trigger: {
        type: "catastropheDeadlineReached",
        profileId: "catastrophe_uncorrected",
      },
      effects: [
        {
          type: "transitionLoopState",
          machineId: "terminal_coupling",
          to: "prevented",
        },
      ],
    });
    g.state.loop.doomClock.elapsedSec = g.state.loop.doomClock.totalDurationSec;
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.totalDurationSec;

    g.advanceLoop(1);

    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.state.loop.doomClock).toMatchObject({
      profileId: "catastrophe_uncorrected",
      totalDurationSec: 172800,
    });
  });

  it("catastrophe observation cannot interrupt the active task before expiry", () => {
    const g = veteranTestGame();
    g.state.loop.activeTask = {
      kind: "action",
      id: "act_confront_wizard",
      methodId: "m_force",
      label: "Malformed expiry interruption probe",
      totalLoopSec: 300,
      remainingLoopSec: 300,
      animationCategory: "combat",
    };
    g.content.storyEvents.push({
      id: "__bad_expiry_interrupt",
      repeatable: true,
      priority: 1000,
      trigger: {
        type: "catastropheDeadlineReached",
        profileId: "catastrophe_uncorrected",
      },
      effects: [
        {
          type: "interruptActiveTask",
          logText: "Malformed expiry interrupted the task.",
        },
      ],
    });
    g.state.loop.doomClock.elapsedSec = g.state.loop.doomClock.totalDurationSec;
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.totalDurationSec;

    g.advanceLoop(1);

    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.state.loop.worldState["engine:lastInterruptedTask"]).toBeUndefined();
    expect(
      g.state.loop.log.some((entry) => entry.text === "Malformed expiry interrupted the task.")
    ).toBe(false);
  });

  it("catastrophe observation policy propagates through nested flag events", () => {
    const g = veteranTestGame();
    g.content.storyEvents.push(
      {
        id: "__bad_expiry_nested_source",
        repeatable: true,
        priority: 1000,
        trigger: {
          type: "catastropheDeadlineReached",
          profileId: "catastrophe_uncorrected",
        },
        effects: [{ type: "setFlag", flag: "__bad_expiry_nested_flag", value: true }],
      },
      {
        id: "__bad_expiry_nested_escape",
        repeatable: true,
        trigger: { type: "flagSet", flag: "__bad_expiry_nested_flag" },
        effects: [
          {
            type: "endLoop",
            cause: "objective_complete",
            headline: "Nested wrong ending",
          },
        ],
      },
    );
    g.state.loop.doomClock.elapsedSec = g.state.loop.doomClock.totalDurationSec;
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.totalDurationSec;

    g.advanceLoop(1);

    expect(g.state.flags.__bad_expiry_nested_flag).toBe(true);
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.summary?.cause).toBe("doom_clock_expired");
  });


  it("catastrophe observation policy survives aptitude level-up event cascades", () => {
    const g = veteranTestGame();
    g.state.flags.school_evocation_known = true;
    g.state.persistent.aptitude.evocation.level = 0;
    g.state.persistent.aptitude.evocation.xp = g.state.persistent.aptitude.evocation.xp.mul(0);

    g.content.storyEvents.push(
      {
        id: "__bad_expiry_aptitude_source",
        repeatable: true,
        priority: 1000,
        trigger: {
          type: "catastropheDeadlineReached",
          profileId: "catastrophe_uncorrected",
        },
        effects: [
          {
            type: "grantAptitudeXp",
            school: "evocation",
            amount: 100,
            sourceType: "appliedUse",
          },
        ],
      },
      {
        id: "__bad_expiry_aptitude_escape",
        repeatable: true,
        trigger: {
          type: "aptitudeAtLeast",
          school: "evocation",
          level: 1,
        },
        effects: [
          {
            type: "transitionLoopState",
            machineId: "terminal_coupling",
            to: "prevented",
          },
          {
            type: "endLoop",
            cause: "objective_complete",
            headline: "Aptitude cascade escaped observation confinement",
          },
        ],
      },
    );
    g.state.loop.doomClock.elapsedSec = g.state.loop.doomClock.totalDurationSec;
    g.state.loop.inLoopClockSec = g.state.loop.doomClock.totalDurationSec;

    g.advanceLoop(1);

    expect(g.state.persistent.aptitude.evocation.level).toBeGreaterThanOrEqual(1);
    expect(g.state.loop.worldState.terminal_coupling).toBe("unresolved");
    expect(g.state.loop.doomClock).toMatchObject({
      profileId: "catastrophe_uncorrected",
      totalDurationSec: 172800,
    });
    expect(g.state.loop.ended?.cause).toBe("doom_clock_expired");
    expect(g.summary?.cause).toBe("doom_clock_expired");
  });

  it("settles a zero-second strict boundary synchronously on fresh-loop start", () => {
    const g = newTestGame();
    g.content.storyEvents.push({
      id: "__loop_start_zero_boundary_runtime",
      trigger: { type: "inLoopBoundary", sec: 0 },
      effects: [{ type: "setLoopFlag", flag: "__zero_boundary_fired", value: true }],
    });

    expect(g.state.loop.worldState.__zero_boundary_fired).toBeUndefined();
    g.selectGender("boy");

    expect(g.state.loop.inLoopClockSec).toBe(0);
    expect(g.state.loop.worldState.__zero_boundary_fired).toBe(true);
    expect(g.state.loop.resolvedBoundaries).toContain("__loop_start_zero_boundary_runtime");
  });

});
