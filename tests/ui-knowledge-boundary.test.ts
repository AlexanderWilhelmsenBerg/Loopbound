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
    expect(schoolsSource).toContain("of study");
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
