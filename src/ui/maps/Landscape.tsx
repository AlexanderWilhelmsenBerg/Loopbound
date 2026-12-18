import { memo, useId } from "react";
import forest from "../art/hollow-trees.png";
import village from "../art/village/modular-village.png";
import cart from "../art/locations/cart-empty.png";
import stump from "../art/locations/stump-wood.png";
import rock from "../art/locations/stone-rubble-cone.png";
import tent from "../art/locations/tent-open-tan.png";
import patched from "../art/locations/tent-patched.png";
import supply from "../art/locations/tent-large-russet.png";
import command from "../art/locations/pavilion-red-pennant.png";
import fire from "../art/locations/campfire-cooking.png";
import table from "../art/village/carters-ledger.png";
import tower from "../art/tower/tower-exterior.png";
import lamp from "../art/village/lantern-post.png";
import hut from "../art/village/new-moss-cottage.png";
import mill from "../art/village/riverbank-mill-house.png";
import wheel from "../art/village/riverbank-mill-wheel.png";
import wall from "../art/locations/wall-ruin-moss-left.png";
import { FieldDetail } from "./FieldDetail";
import orchard from "../art/locations/tree-bright-oak.png";
import basket from "../art/village/produce-crate.png";
import type { AreaLayout } from "./areaState";

// Width and height are in plan units. The bottom centre is the ground contact.
const images: Record<string, [string, number, number]> = {
  tent: [tent, 4.6, 4.6], patched: [patched, 4, 4.2], supply: [supply, 4.6, 4.5],
  command: [command, 4.8, 4.2], fire: [fire, 2.7, 2.6], table: [table, 2.8, 2],
  tower: [tower, 19.5, 13], lamp: [lamp, 1.7, 2.4],
  basket: [basket, 1.4, 1.4], wall: [wall, 2.8, 2.8],
  house: [hut, 5.6, 5.4], mill: [mill, 7.2, 5.6], wheel: [wheel, 2.4, 2.9],
  cart: [cart, 2.8, 2.5], stump: [stump, 1, 1], rock: [rock, 2.6, 2],
};
const cells: Record<string, [number, number, number, number, number]> = {
  birch: [0,320,96,64,3.5], thicket: [64,256,32,32,1.8], shrub: [128,256,32,32,1.5],
  gravel: [256,288,32,32,1.4], stone: [160,256,32,32,1.7], post: [160,224,32,32,1.3],
  crate: [0,224,32,32,1.3], barrel: [32,224,32,32,1.3], logs: [192,224,32,32,2],
  well: [0,256,64,64,3], sack: [64,224,32,32,1.15], fence: [0,192,64,32,3.8],
};

function Detail({ art }: { art: string }) {
  switch (art) {
    case "cistern": return <g stroke="#595445" strokeWidth="3">
      <ellipse cy="-9" rx="31" ry="14" fill="#746f62"/>
      <ellipse cy="-15" rx="31" ry="14" fill="#bfb6a0"/>
      <ellipse cy="-14" rx="23" ry="9" fill="#322f2d"/>
      <path d="M-30-14h8M22-14h8M0-28v5M0-6v12M-20-8l-4 3v7M20-8l4 3v7" fill="none"/>
    </g>;
    case "cloth": return <path d="M-6-11L5-13 3-6 6-4 0-1 -3-4 -5-2Z" fill="#e8be89" stroke="#813e35" strokeWidth="2" />;
    case "track": return <path d="M-9-7l5-4 3 4-5 4zM0-2l4-3 3 4-4 3z" fill="#775637" />;
    case "snare": return <path d="M-12 0v-16l16 2v4a6 5 0 1 0 .1 0" fill="none" stroke="#684029" strokeWidth="2" />;
    default: return <FieldDetail art={art} />;
  }
}

type Prop = AreaLayout["props"][number];
function Sprite({ item: { art, x, y, size = 1 }, id }: { item: Prop; id: string }) {
  const tree = art === "tree" || art === "yew";
  const [href,w,h] = images[art] ?? [];
  const [sx,sy,sw,sh,width] = cells[art] ?? [];
  const variant = Math.abs(Math.floor(x * 5 + y * 13)) % 3;
  return <g transform={`translate(${x} ${y}) scale(${size})`} data-map-art={art}>
    {art === "orchard" ? <svg x="-1.75" y="-4" width="3.5" height="4" viewBox="0 0 82 96" overflow="hidden">
      <image href={orchard} width="96" height="96" className="pixel-art"/>
      <path fill="#bc4930" stroke="#803723" d="M21 32h5v5h-5zM49 22h5v5h-5zM39 53h5v5h-5zM62 44h5v5h-5z"/>
    </svg> : tree ? <use href={"#" + id + variant} width="3.3" height="5.5" x="-1.65" y="-5.25" /> :
      href ? <>
        <ellipse rx={w * (art === "tower" ? .31 : .42)} ry={w * .06} fill="#302016" opacity=".34" />
        <image href={href} width={w} height={h} x={-w/2} y={-h} preserveAspectRatio="xMidYMax meet" className="pixel-art" />
      </> : width ? <svg x={-width/2} y={-width * sh/sw + .12} width={width} height={width * sh/sw}
        viewBox={[sx,sy,sw,sh].join(" ")} overflow="hidden">
        <image href={village} width="288" height="384" className="pixel-art" />
      </svg> : <g transform="scale(.05)"><Detail art={art} /></g>}
  </g>;
}

// Scatter within authored groves, keeping roads and landmarks clear. Never
// sample the simulation RNG or move a trunk on a rerender.
function grove([cx,cy,rx,ry,count]: number[]): Prop[] {
  return Array.from({ length: count }, (_,i) => {
    const angle = 2.39996*i + cx, radius = Math.sqrt((i + .5)/count);
    return { art: "tree", x: cx + rx*radius*Math.cos(angle), y: cy + ry*radius*Math.sin(angle), size: .83 + (i*7%11)*.044 };
  });
}

// Vite emits separate image files. Only the current region's SVG loads its URL.
const terrain = import.meta.glob<string>("../art/terrain/*.webp", {
  eager: true, query: "?url", import: "default",
});

// Known shortcuts leave scuffs through the grass. Their absence must also be
// visible on the first visit, so keep them off the permanent terrain.
function Trail({ d, when }: AreaLayout["trails"][number]) {
  return <g data-map-trail={when} fill="none" strokeLinecap="round">
    <path d={d} stroke="#7c502b" strokeWidth=".55" strokeDasharray=".4 .52 .14 .7 .67 .49" opacity=".48" />
    <path d={d} stroke="#e4b567" strokeWidth=".34" strokeDasharray=".31 .56 .04 .92 .42 .72" opacity=".57" />
    <path d={d} stroke="#f5d587" strokeWidth=".13" strokeDasharray=".19 .89 .11 .67 .17 .34" transform="translate(.12 -.16)" />
    <path d={d} stroke="#553523" strokeWidth=".14" strokeDasharray=".18 .17 .11 .69 .1 .57" transform="translate(-.08 .11)" opacity=".75" />
  </g>;
}

export const Landscape = memo(function Landscape({layout,conditions}: {layout: AreaLayout; conditions: string}) {
  const id = useId();
  const seen = new Set(conditions.split(" "));
  const visible = ({ when }: {when?: string}) => !when || seen.has(when);
  const items = [...layout.trees.flatMap(grove), ...layout.props.filter(prop => !prop.painted && visible(prop))].sort((a,b) => a.y-b.y);
  const terrainHref = terrain["../art/terrain/" + layout.terrain];
  const forestCartGone = layout.terrain === "forest_path.webp" && !seen.has("cart");
  return <>
    <defs>{[0,1,2].map(i => <symbol key={i} id={id+i} viewBox={`${i*96} 0 96 160`}>
      <image href={forest} width="288" height="160" className="pixel-art" />
    </symbol>)}</defs>
    <image href={terrainHref} width="36" height="24"
      className="pixel-art" data-map-layer="ground" data-terrain={layout.terrain} />
    {forestCartGone && <g data-map-overlay="cleared-cart-bank">
      {/* Cover the initial cart painting with a nearby patch of the same bank,
          not a duplicate prop. The transported or absent cart leaves bare ground. */}
      <defs><clipPath id={id + "cleared-cart"}><path d="M5.4 15.45 L7.2 15.3 8.6 15.86 9.7 16.6 9.68 17.62 8.58 18.1 6.74 18.02 5.48 17.47Z" /></clipPath></defs>
      <g clipPath={`url(#${id}cleared-cart)`}>
        <image href={terrainHref} width="36" height="24" x="-6.9" y="-.64" className="pixel-art" />
      </g>
    </g>}
    {layout.terrain === "wizard_tower_outer.webp" && !seen.has("poi_tower_dry_cistern") &&
      <g transform={`scale(${36 / 1536})`}><CisternCover href={terrainHref} /></g>}

    <g data-map-layer="paths">{layout.trails.filter(visible).map(trail => <Trail key={trail.when} {...trail} />)}</g>
    <g data-map-layer="landmarks">{items.map((item,i) => <Sprite key={i} item={item} id={id} />)}</g>
  </>;
});

// The same carved-stone patch conceals the uncharted cistern in both maps.
export function CisternCover({ href }: { href: string }) {
  const clip = useId();
  return <g data-map-overlay="cistern-stone-cover">
    <defs><clipPath id={clip}>
      <path d="M1245 432 1251 413 1267 402 1293 398 1318 399 1336 405 1352 413 1356 426 1342 438 1318 446 1294 448 1265 441Z" />
    </clipPath></defs>
    <g clipPath={`url(#${clip})`}>
      <image href={href} width="1536" height="1024" x="155" y="20" className="pixel-art" />
    </g>
  </g>;
}
