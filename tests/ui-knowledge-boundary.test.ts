import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const schoolsSource = readFileSync(
  new URL("../src/ui/views/SchoolsView.tsx", import.meta.url),
  "utf8",
);
const mapSource = readFileSync(new URL("../src/ui/views/MapView.tsx", import.meta.url), "utf8");
const memorySource = readFileSync(new URL("../src/ui/views/MemoryView.tsx", import.meta.url), "utf8");
const stylesSource = readFileSync(new URL("../src/ui/styles.css", import.meta.url), "utf8");
const adminSource = readFileSync(new URL("../src/ui/views/AdminView.tsx", import.meta.url), "utf8");

describe("Schools UI knowledge boundary", () => {
  it("does not derive study presentation from the hidden catastrophe deadline", () => {
    expect(schoolsSource).not.toContain("doomClock");
    expect(schoolsSource).not.toContain("not reachable this loop");
    expect(schoolsSource).toContain("to finish this exercise");
    expect(schoolsSource).not.toContain("magicPracticeStrain");
  });
});


describe("Slice 3 Mastery UI truth boundaries", () => {
  it("derives Map action categories from visible methods and explicit Slice-2 semantics", () => {
    expect(mapSource).toContain("resolveActionSemantics");
    expect(mapSource).toContain("shownLockedMethods");
    expect(mapSource).not.toContain("method.animationCategory");
    expect(mapSource).not.toContain("method.primaryStat");
  });

  it("uses the authoritative exact completion model in Memory and Content Studio", () => {
    expect(memorySource).toContain("exactFamiliarityComplete");
    expect(memorySource).toContain("✓ Fully familiar");
    expect(memorySource).not.toContain("hardCapReps");
    expect(adminSource).toContain("effectiveExactReps(taskReps, mastery.task)");
  });

  it("lets completed Mastery rows wrap at the phone breakpoint without hiding their multiplier", () => {
    expect(stylesSource).toContain(".mastery-row { flex-wrap: wrap; }");
    expect(stylesSource).toContain(".mastery-row .val { margin-left: auto; }");
  });
});


describe("Slice 10 route and knowledge UI boundaries", () => {
  it("[S10-002,S10-031,S10-032] keeps early shortcut knowledge absent and renders effective timing with familiarity separate", () => {
    expect(mapSource).toContain("resolveTravelEdgeTime");
    expect(mapSource).not.toContain("effectiveTravelTimeSec");
    expect(mapSource).toContain("Travel · {fmtLoopTime(selectedEff)}");
    expect(mapSource).toContain("Familiar route");
    expect(mapSource).toContain("selectedRoute?.activeLabel");
    expect(mapSource).not.toContain("poi_bellhollow_back_lanes");
  });

  it("[S10-033,S10-034] gives known source/POI meaning in rendered text without inventing carried stock or hover-only discovery", () => {
    expect(mapSource).toContain("Known here");
    expect(mapSource).toContain("Known ${kind} source");
    expect(mapSource).not.toContain("water_portion");
    expect(mapSource).not.toContain("food_ration");
    const worldSource = readFileSync(new URL("../src/ui/views/WorldView.tsx", import.meta.url), "utf8");
    expect(worldSource).toContain('className="poi-hint"');
    expect(worldSource).not.toContain("title={g.template(milestone.hint)}");
  });

  it("[S10-035,S10-036] keeps map regions keyboard-operable with explicit focus/hit-target support for compact layouts", () => {
    expect(mapSource).toContain('event.key !== "Enter" && event.key !== " "');
    expect(mapSource).toContain('className="map-hit-target"');
    expect(mapSource).toContain('r="56"');
    expect(stylesSource).toContain(".map-region-node:focus-visible .map-hit-target");
    expect(stylesSource).toContain("pointer-events: all");
  });

  it("[S10-037,S10-038] Learning and normal route UI do not reserve forbidden catalogues or Slice-11 reveals", () => {
    for (const forbidden of [
      "POI catalogue",
      "teacher directory",
      "supply-source inventory",
      "Method catalogue",
      "Relief Anchor",
      "terminal coupling",
      "120-hour",
      "failed salvation",
      "rescue resolution",
    ]) {
      expect(memorySource.toLowerCase()).not.toContain(forbidden.toLowerCase());
      expect(mapSource.toLowerCase()).not.toContain(forbidden.toLowerCase());
    }
  });
});
