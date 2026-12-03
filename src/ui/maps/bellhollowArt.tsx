interface BellhollowTerrainProps {
  backLanes: boolean;
  bellLoft: boolean;
  cartersYard: boolean;
}

const INK = "#333b32";
const LEAF = "#65754d";
const LEAF_LIGHT = "#859260";
const GRASS = "#9b9c69";
const GRASS_DARK = "#858c5a";
const DIRT = "#c0a270";
const STONE = "#cbbda0";
const STONE_SHADE = "#a79a7e";
const WOOD = "#624a38";

function Tree({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M2 8h10v2H2z" fill={GRASS_DARK} />
      <path d="M5 6h3v4H5z" fill={WOOD} />
      <path d="M5 0h5v2h2v5h-2v2H3V7H1V3h4z" fill={INK} />
      <path d="M5 1h4v2h2v3H9v2H4V6H2V4h3z" fill={LEAF} />
      <path d="M5 2h3v2h1v1H4V4h1z" fill={LEAF_LIGHT} />
    </g>
  );
}

function Cottage({ x, y, roof }: { x: number; y: number; roof: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M2 5h18v11H2z" fill={GRASS_DARK} />
      <path d="M1 6h17v8H1z" fill={INK} />
      <path d="M2 8h15v5H2z" fill={STONE} />
      <path d="M4 9h3v2H4zm8 0h3v4h-3z" fill={WOOD} />
      <path d="M4 0h10v2h2v2h2v2h1v2H0V6h1V4h2V2h1z" fill={INK} />
      <path d="M5 1h8v2h2v2h2v2H2V5h2V3h1z" fill={roof} />
      <path d="M4 5h11v1H4z" fill={INK} opacity=".26" />
    </g>
  );
}

const TREES = [
  [1, 7], [10, 2], [23, 1], [36, 3], [48, 0], [58, 3],
  [112, 3], [127, 2], [134, 12], [132, 26], [131, 42],
  [131, 64], [123, 82], [135, 82], [4, 83], [0, 63], [1, 44],
  [44, 83], [93, 85],
] as const;

/** Decorative tile-scale artwork. Discovery flags come from the caller, not from the art. */
export function BellhollowTerrain({ backLanes, bellLoft, cartersYard }: BellhollowTerrainProps) {
  return (
    <g aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges">
      <rect width="144" height="96" fill={GRASS} />
      <path d="M0 0h65v9H30v7H19v16H8v38H0zm104 0h40v96h-34v-7h13V71h6V49h3V23h-9V12h-19zM0 84h20v4h35v8H0z" fill={GRASS_DARK} />
      <path
        d="M26 17h5v1h-5zm15 7h4v1h-4zm-19 13h4v1h-4zm-5 13h5v1h-5zm1 18h5v1h-5zm17 10h4v1h-4zm18 12h3v1h-3zm38-79h4v1h-4zm27 11h4v1h-4zm4 24h3v1h-3zm1 20h5v1h-5zm-7 19h3v1h-3zm-11 7h4v1h-4z"
        fill="#adac79"
      />

      {/* Broad paths keep the playable thresholds distinct at handheld size. */}
      <path
        d="M60 96V80h-7v-9H34V47h20v-7h11V30h10v10h15v-7h25v7H98v12h-7v12h24v11H90v-4H71v9h-2v16z"
        fill="#a69469"
      />
      <path
        d="M62 96V79h-7v-9h-5v-7H36V49h20v-7h11V32h6v10h18v-7h23v3H97v12h-8v16h23v7H89v-4H69v10h-2v17z"
        fill={DIRT}
      />
      <path d="M44 42h32v4h8v17h-6v7H44v-4h-6V47h6z" fill={STONE_SHADE} />
      <path d="M45 43h30v4h8v15h-6v7H45v-4h-6V48h6z" fill={STONE} />
      <path d="M43 59h5v1h-5zm6 5h7v1h-7zm11 2h4v1h-4zm-5-7h5v1h-5zm9-5h6v1h-6zm12 1h4v1h-4zm-12-9h5v1h-5zm4 17h6v1h-6zm6-14h4v1h-4z" fill={STONE_SHADE} />

      {TREES.map(([x, y]) => <Tree key={`${x},${y}`} x={x} y={y} />)}
      <Cottage x={10} y={30} roof="#98654f" />
      <Cottage x={35} y={14} roof="#75745f" />
      <Cottage x={114} y={48} roof="#98654f" />
      <Cottage x={79} y={74} roof="#8c6b54" />

      {/* The well and the gate belong to the public square, not to a stop. */}
      <path d="M59 50h8v2h2v5h-2v2h-8v-2h-2v-5h2z" fill={INK} />
      <path d="M60 51h6v2h2v3h-2v2h-6v-2h-2v-3h2z" fill="#99978a" />
      <path d="M60 53h6v3h-6z" fill="#435e64" />
      <path d="M61 54h3v1h-3z" fill="#7c9890" />
      <path d="M56 85h17v2H56zm1-3h4v8h-4zm12 0h4v8h-4z" fill={INK} />
      <path d="M58 83h2v6h-2zm12 0h2v6h-2z" fill={WOOD} />

      {/* Market: ochre crates below a striped terracotta awning. */}
      <g transform="translate(46 54)">
        <path d="M-10-6h20v8h-2v4H-8V2h-2z" fill={INK} />
        <path d="M-9-5H9v6H-9z" fill="#aa6251" />
        <path d="M-7-5h3v6h-3zm6 0h3v6h-3zm6 0h3v6H5z" fill="#e0c48d" />
        <path d="M-7 3h5v2h-5zm8 0h6v2H1z" fill="#ba8b53" />
        <path d="M-5 2h2v1h-2zm7 0h2v1H2z" fill="#d8ad71" />
      </g>

      {/* Study hall: masonry, tall windows, open central door. */}
      <g transform="translate(99 36)">
        <path d="M-8-18H8v2h2v3h2v13H8v3H-8V0h-4v-13h2v-3h2z" fill={INK} />
        <path d="M-11-11h22v10H-11z" fill="#b1ab95" />
        <path d="M-7-17H7v2h2v3H-9v-3h2z" fill="#596e72" />
        <path d="M-6-16H6v1H-6z" fill="#7d8d87" />
        <path d="M-8-9h4v6h-4zm12 0h4v6H4zm-6 4h4v5h-4z" fill={INK} />
        <path d="M-7-8h2v4h-2zm12 0h2v4H5z" fill="#d7be81" />
        <path d="M-6 0H6v2H-6z" fill={STONE_SHADE} />
      </g>

      {/* Herb bench: green canopy and bundles hanging from the edge. */}
      <g transform="translate(105 72)">
        <path d="M-9-7H8v2h2v5H8v4H-8V0h-3v-5h2z" fill={INK} />
        <path d="M-8-6H7v2h2v3H-10v-3h2z" fill="#546b4f" />
        <path d="M-7-5h12v1H-7z" fill="#829264" />
        <path d="M-7 2H7v1H-7z" fill="#a77d51" />
        <path d="M-6-1h2v3h-2zm5 0h2v2h-2zm5 0h2v3H4z" fill="#d5c47a" />
      </g>

      {/* These features are absent from the painted layer until discovered. */}
      {backLanes && (
        <g transform="translate(29 26)" data-map-art="back-lanes">
          <path d="M-8 12h7V5h-2V0h11v3H1v2h2v8h-9v5h-3z" fill={DIRT} />
          <path d="M-7 7h3v1h-3zm6-10h7v1h-7z" fill={STONE_SHADE} />
        </g>
      )}
      {bellLoft && (
        <g transform="translate(70 20)" data-map-art="bell-loft">
          <path d="M-2-9h4v2h2v2h2v3H5v9h1v2H-6V7h1v-9h-1v-3h2v-2h2z" fill={INK} />
          <path d="M-4-2h8v9h-8z" fill={STONE} />
          <path d="M-1-8h2v2h2v2h2v1H-5v-1h2v-2h2z" fill="#596e72" />
          <path d="M-2 0h4v5h-4z" fill={INK} />
          <path d="M-1 1h2v2h1v1h-4V3h1z" fill="#d4aa5e" />
        </g>
      )}
      {cartersYard && (
        <g transform="translate(25 76)" data-map-art="carters-yard">
          <path d="M-9-4h18v11H-9z" fill={DIRT} />
          <path d="M-8-4h17v1H-8zm0 0h1v7h-1zm15 0h1v7H7z" fill={WOOD} />
          <path d="M-5-1H6v5H4v2H2V4h-4v2h-2V4h-1zm11 2h3v1H6z" fill={INK} />
          <path d="M-4 0H5v3h-9z" fill="#a77d51" />
          <path d="M-3 1h7v1h-7z" fill="#c69b67" />
        </g>
      )}
    </g>
  );
}
