import { useLayoutEffect, useState } from "react";
import { sprite, type Character } from "./palette";
import { bitmap, whenReady } from "./environment";
import { preload } from "react-dom";
import kestrel from "../ui/art/hollow-scenes/kestrel.webp";
import sentry from "../ui/art/hollow-scenes/sentry.webp";
import wren from "../ui/art/hollow-scenes/wren.webp";
import { EquippedBlade } from "./EquippedBlade";

import type { Gender } from "../ui/playerAnimation";

type Point = readonly [x: number, y: number];
type SpriteFrame = {
  bounds: readonly [left: number, top: number, right: number, bottom: number];
  center: number;
  height: number;
  hand?: Point;
  pendant?: Point;
};

type SpriteSheet = {
  url: string;
  width: number;
  height: number;
};

// Coordinates are in the source sheets. Center and bottom register the feet
// across poses with different silhouettes. Hand sockets place the live blade.
const playerArt = {
  girl: {
    sheet: { url: wren, width: 1536, height: 1024 },
    frames: {
      ready: { bounds: [145, 33, 347, 476], center: 245, height: 72, hand: [325, 295], pendant: [250, 211] },
      strike: { bounds: [575, 55, 929, 468], center: 729, height: 68, hand: [909, 202], pendant: [755, 221] },
      stepA: { bounds: [1135, 69, 1359, 468], center: 1222, height: 65, pendant: [1260, 229] },
      stepB: { bounds: [154, 569, 380, 976], center: 257, height: 65, pendant: [278, 733] },
      cast: { bounds: [595, 537, 917, 977], center: 742, height: 72, pendant: [746, 697] },
      gather: {
        bounds: [1088, 622, 1459, 958],
        center: 1202,
        height: 55,
        hand: [1430, 735],
        pendant: [1252, 781],
      },
    },
  },
  boy: {
    sheet: { url: kestrel, width: 1536, height: 1024 },
    frames: {
      ready: { bounds: [176, 47, 369, 471], center: 266, height: 72, hand: [349, 299], pendant: [286, 224] },
      strike: { bounds: [574, 67, 924, 454], center: 718, height: 66, hand: [906, 221], pendant: [785, 228] },
      stepA: { bounds: [1113, 83, 1373, 459], center: 1215, height: 65, pendant: [1263, 237] },
      stepB: { bounds: [141, 583, 387, 970], center: 253, height: 65, pendant: [301, 740] },
      cast: { bounds: [609, 545, 923, 978], center: 747, height: 72, pendant: [756, 705] },
      gather: {
        bounds: [1089, 621, 1449, 959],
        center: 1205,
        height: 55,
        hand: [1419, 749],
        pendant: [1260, 789],
      },
    },
  },
} satisfies Record<Gender, { sheet: SpriteSheet; frames: Record<string, SpriteFrame> }>;

const sentrySheet = { url: sentry, width: 2172, height: 724 };
const sentryFrames = {
  ready: { bounds: [206, 24, 513, 702], center: 351, height: 80 },
  strike: { bounds: [798, 93, 1356, 698], center: 1045, height: 72 },
  away: { bounds: [1651, 29, 1964, 700], center: 1773, height: 80 },
} satisfies Record<string, SpriteFrame>;

export function preloadHollowActors(gender: Gender) {
  preload(playerArt[gender].sheet.url, { as: "image" });
  preload(sentrySheet.url, { as: "image" });
}

function locate(frame: SpriteFrame, [x, y]: Point): [number, number] {
  const scale = frame.height / (frame.bounds[3] - frame.bounds[1]);
  return [(x - frame.center) * scale, (y - frame.bounds[3]) * scale];
}

const cels = new WeakMap<SpriteFrame, string>();
function Frame({ sheet, frame, actor }: { sheet: SpriteSheet; frame: SpriteFrame; actor: Character }) {
  const [, refresh] = useState(0);
  const url = cels.get(frame);
  useLayoutEffect(() => {
    if (url) return;
    const image = bitmap(sheet.url);
    const draw = () => {
      if (!image.source) return;
      cels.set(frame, sprite(image.source, frame.bounds, Math.round(frame.height * 1.5), actor).toDataURL());
      refresh((n) => n + 1);
    };
    return whenReady([image], draw);
  }, [sheet, frame, actor, url]);
  const [left, top, right, bottom] = frame.bounds;
  const [x, y] = locate(frame, [left, top]);
  const [farEdge] = locate(frame, [right, bottom]);
  return (
    <svg
      x={x}
      y={y}
      width={farEdge - x}
      height={frame.height}
      viewBox={`${left} ${top} ${right - left} ${bottom - top}`}
      overflow="hidden"
    >
      <image
        href={url ?? sheet.url}
        x={url ? left : 0}
        y={url ? top : 0}
        width={url ? right - left : sheet.width}
        height={url ? bottom - top : sheet.height}
        preserveAspectRatio="none"
        className="pixel-art"
        data-scene-sprite={actor}
      />
    </svg>
  );
}

export function HollowSceneActors({
  atSpring,
  cue,
  progress,
  reducedMotion,
  swing,
  gender,
}: {
  gender: Gender;
  atSpring: boolean;
  cue: string;
  progress: number;
  reducedMotion: boolean;
  swing: number;
}) {
  const fighting = cue === "combat_melee";
  const sneaking = cue === "stealth";
  const casting = cue === "spellcast_evocation";
  const step = Math.floor(progress * 20) % 8;
  const striking = fighting && swing >= 3 && swing <= 6;
  const countering = (fighting || cue === "guard") && !reducedMotion && swing > 6;
  const { sheet, frames } = playerArt[gender];
  const pose = atSpring
    ? "gather"
    : sneaking
      ? step < 4
        ? "stepA"
        : "stepB"
      : casting
        ? "cast"
        : striking
          ? "strike"
          : "ready";
  const frame: SpriteFrame = frames[pose];
  const sentryPose = sneaking ? "away" : countering ? "strike" : "ready";
  const sneakDistance = Math.round(196 * (reducedMotion ? 0.28 : progress));
  const x = atSpring ? 164 : 108 + (sneaking ? sneakDistance : striking ? 54 : countering ? 24 : 0);
  const y = atSpring ? 181 : sneaking ? 192 : 175;
  const hand = frame.hand && locate(frame, frame.hand);
  const pendant = frame.pendant && locate(frame, frame.pendant);

  return (
    <>
      {!atSpring && (
        <g
          transform={`translate(${countering ? 238 : striking ? 249 : 273} ${sneaking ? 165 : 175}) scale(-1 1)`}
          data-scene-actor="sentry"
          data-scene-pose={sentryPose}
        >
          <ellipse cy="-1" rx="18" ry="3.5" fill="#221a18" opacity=".46" />
          <Frame sheet={sentrySheet} frame={sentryFrames[sentryPose]} actor="sentry" />
        </g>
      )}
      <g className="hollow-scene-hero" data-scene-actor="protagonist">
        <g
          transform={`translate(${x} ${y})`}
          data-map-character="protagonist"
          data-character-variant={gender}
          data-scene-pose={pose}
          data-pose={atSpring ? "work" : sneaking ? "walk" : casting ? "cast" : fighting ? "sword" : "idle"}
        >
          <ellipse cy="-1" rx={striking || atSpring ? "20" : "14"} ry="3.5" fill="#221a18" opacity=".46" />
          <Frame sheet={sheet} frame={frame} actor={gender === "girl" ? "wren" : "kestrel"} />
          {pendant && (
            <g transform={`translate(${pendant.join(" ")})`} data-player-layer="amulet">
              <path fill="#4b3127" d="M-1-2H1V-1H2V2H1V3H-1V2H-2V-1H-1Z" />
              <path fill="#f3ba55" d="M-1-1h2v3h-2z" />
              <path fill="#b0f6eb" d="M0 0h1v1H0z" />
            </g>
          )}
          {hand && (fighting || cue === "ready" || cue === "guard") && (
            <EquippedBlade hand={hand} style="steel" angle={striking ? 34 : 0} />
          )}
          {atSpring && hand && (
            <g transform={`translate(${hand.join(" ")}) rotate(28)`}>
              <path fill="#183c44" d="M2 0h5v4h2v7h-9v-7h2z" />
              <path fill="#bff7ec" d="M3 1h3v4h1v4h-5v-4h1z" />
            </g>
          )}
        </g>
      </g>
    </>
  );
}
