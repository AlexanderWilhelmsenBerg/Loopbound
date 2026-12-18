import { useId } from "react";
import atlas from "./routeAtlas.json";
import valley from "../art/act-i-painted-valley.webp";
import uncharted from "../art/act-i-overview.webp";

const paintWidth = 1625;
const paintHeight = 968;

// Keep the shared landscape continuous. Only hide the distinctive part of an
// unknown place. Boundaries follow banks, tree lines and folds in the rock in
// coordinates of the source painting; they are not original tile rectangles.
const discoveries: Readonly<Record<string, string>> = {
  orchard_row: "M55 680 Q72 652 110 656 L175 646 Q205 642 224 670 L229 729 Q221 757 195 773 L107 775 Q70 770 56 744Z",
  orchard_gate: "M351 591 Q370 579 390 583 L413 598 414 617 Q403 641 380 643 L357 631 341 609Z",
  briar_lane: "M409 373 Q440 351 466 361 Q504 327 541 347 L560 378 553 424 532 439 Q509 436 496 418 Q480 405 451 423 L409 429 400 408Z",
  creek_ford: "M586 471 L619 467 649 481 674 498 661 517 625 524 582 513 571 495Z",
  fallen_oak: "M777 301 Q814 277 853 291 L891 313 894 343 864 362 Q826 365 783 345 L762 322Z",
  amulet_hollow: "M944 547 Q966 526 999 530 Q1033 540 1049 563 L1046 599 Q1025 621 987 619 L950 607 927 581Z",
  village_bellhollow: "M516 708 Q551 692 588 703 L654 706 681 709 695 746 692 815 676 849 Q632 862 602 852 L559 847 526 843 504 820 500 761Z",
  forest_path: "M1084 318 Q1108 299 1136 303 L1162 313 1179 340 1166 370 1108 363 1080 353 1068 335Z",
  bandit_camp: "M1438 376 Q1455 355 1491 357 L1520 352 1544 368 1561 399 1551 436 1530 450 1471 449 1437 428 1424 401Z",
  wizard_tower_outer: "M1339 128 1354 106 1384 108 1405 123 1413 153 1402 175 1389 196 1357 198 1334 176 1328 148Z",
  witch_clearing: "M1448 630 1478 606 1521 601 1547 628 1549 661 Q1532 690 1504 697 L1458 695 1434 673 1437 650Z",
  ridge_beacon: "M1090 87 1105 65 1132 67 1149 99 1145 129 1128 141 1106 139 1087 119Z",
  old_mill: "M944 792 Q964 774 995 777 L1034 786 1062 809 1053 837 1036 854 994 857 964 847 941 831Z",
  bell_relay: "M801 723 L812 700 839 696 858 710 863 737 854 763 823 767 798 752Z",
  slate_quarry: "M1184 682 1210 656 1247 649 1297 657 1334 680 1350 711 1330 743 1291 754 1246 750 1194 734 1172 710Z",
  charcoal_ring: "M1247 465 Q1266 444 1288 439 L1319 445 1331 472 1322 494 1298 510 1267 504 1244 488Z",
};

export function ActOneOverviewArt({ knownRegionIds }: { knownRegionIds: readonly string[] }) {
  const id = useId();
  const known = new Set(knownRegionIds);
  const hidden = Object.entries(discoveries).filter(([regionId]) => !known.has(regionId));
  // The opaque core of each patch is larger than the landmark by design.
  // Only neutral ground outside it transitions between the two paintings.
  return (
    <svg aria-hidden="true" pointerEvents="none" x={atlas.x} y={atlas.y}
      width={atlas.width} height={atlas.height} viewBox={`0 0 ${paintWidth} ${paintHeight}`}
      preserveAspectRatio="none" data-overview-terrain="act-i">
      <defs>
        <filter id={id + "-terrain-seam"} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <mask id={id + "-charted"} maskUnits="userSpaceOnUse" x="0" y="0" width={paintWidth} height={paintHeight}>
          <rect width={paintWidth} height={paintHeight} fill="white" />
          {hidden.map(([regionId, path]) => (
            <path key={regionId} d={path} fill="black" stroke="black" strokeWidth="12" strokeLinejoin="round"
              filter={`url(#${id}-terrain-seam)`} data-overview-cover={regionId} />
          ))}
        </mask>
      </defs>
      {hidden.length > 0 && <image href={uncharted} width={paintWidth} height={paintHeight} preserveAspectRatio="none" />}
      <image href={valley} width={paintWidth} height={paintHeight}
        mask={hidden.length > 0 ? `url(#${id}-charted)` : undefined} data-overview-paint="continuous" />
    </svg>
  );
}
