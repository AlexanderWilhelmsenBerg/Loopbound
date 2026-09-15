import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const schoolsSource = readFileSync(
  new URL("../src/ui/views/SchoolsView.tsx", import.meta.url),
  "utf8",
);

describe("Schools UI knowledge boundary", () => {
  it("does not derive study presentation from the hidden catastrophe deadline", () => {
    expect(schoolsSource).not.toContain("doomClock");
    expect(schoolsSource).not.toContain("not reachable this loop");
    expect(schoolsSource).toContain("of study");
  });
});
