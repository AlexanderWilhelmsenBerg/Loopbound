import { useId } from "react";
import "./towerMap.css";

// Native 1536 × 1024 exterior coordinates. The same ward follows the stone
// arch in the Gate close-up and in the scaled Grounds view.
const arch = "M720 533v-81l5-17 13-16 17-11 22-9 22-3 22 3 22 9 17 11 13 16 5 17v81";
const runes = [
  "M706 486v18m-6-14 6-5 6 5m-12 8h12",
  "M707 448l-6 7 6 8 6-8-6-7m0 0v15",
  "M730 412l-7 10 10-1 5-8m-13 7 8 2 5-8",
  "M754 397l6-7 6 7-6 6-6-6m6-7v13",
  "M793 383v11m-8-7 8-6 8 6-8 6-8-6",
  "M831 391l-5 6 6 6 6-6-7-6m-5 6h12",
  "M859 410l5 12 10 1m-14-6 5-5 8 4",
  "M889 446l-6 7 6 9 7-9-7-7m0 0v16",
  "M892 484v20m6-15-6-5-6 5m0 9h12",
];

export function TowerDoorGlyphs({ gateOpen }: { gateOpen: boolean }) {
  const lines = useId();
  return (
    <g className="tower-door-ward" data-map-layer="outer-glyphs"
      data-glow={gateOpen ? "dim" : "active"} pointerEvents="none" aria-hidden="true">
      <defs>
        <g id={lines}>
          <path className="tower-ward-arch" d={arch} />
          {runes.map((d) => <path key={d} className="tower-ward-rune" d={d} />)}
        </g>
      </defs>
      {!gateOpen && <use href={"#" + lines} className="tower-ward-halo" />}
      <use href={"#" + lines} className="tower-ward-cuts" />
    </g>
  );
}
