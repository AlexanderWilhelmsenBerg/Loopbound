import type { Zone, Point } from "./content";

type Screen = Point & { width: number; height: number };
type Spot = [x: number, y: number];
type Growth = "grass" | "fern" | "forest" | "sun" | "autumn";
const colors = {
  grass: ["#426421", "#8da727", "#cee444", "#fff17c"],
  fern: ["#235327", "#61902f", "#a3cb34", "#e1ed61"],
  forest: ["#083933", "#105047", "#22735a", "#509758"],
  sun: ["#305220", "#809535", "#bdcf45", "#f5ed74"],
  autumn: ["#652325", "#b3391b", "#e95b1c", "#ffad29"],
};
// Mark the roots of the animated foreground plants. They're part of the
// illustration, anchored in world coordinates even as the camera scrolls.
// prettier-ignore
const growth:Record<Zone,Partial<Record<Growth,Spot[]>>>={
 hollow:{
  grass:[[536,638],[548,682],[558,726],[596,666],[607,609],[650,698],[635,748],[678,632],[696,569],[701,718],[720,755],[746,601],[785,550],[811,608],[827,709],[789,762],[859,630],[882,747],[959,678],[982,647],[1125,703],[1245,674],[1224,436],[1397,465],[298,530],[362,549],[468,647],[415,554],[664,537],[284,411],[934,599],[547,619],[361,280]],
  fern:[[202,476],[301,340],[402,519],[450,539],[462,270],[582,301],[655,456],[852,495],[932,484],[1007,555],[970,738],[681,825],[573,777],[455,758],[1094,782],[1214,626],[1263,554],[1404,508],[1465,419],[1169,359],[1307,97],[101,420],[259,308],[93,620]],
  forest:[[41,558],[220,608],[319,605],[371,688],[191,214],[445,159],[517,208],[938,278],[1067,425],[1186,459],[1231,501],[1100,510],[1281,749],[1162,811],[1048,893],[920,886],[799,889],[593,886],[523,839],[360,845],[336,957],[1380,924],[1427,692],[1488,481],[1202,153],[493,114],[134,137]],
  sun:[[164,223],[239,317],[613,174],[797,82],[953,115],[1053,204],[1142,477],[842,401],[617,336],[1225,264],[567,465],[453,790],[549,871],[717,970],[968,896],[1418,649],[134,614],[261,839]]
 },
 watch:{
  grass:[[184,287],[269,294],[152,402],[301,496],[407,565],[361,637],[1155,565],[1245,612],[1430,440],[1351,402]],
  fern:[[72,214],[351,221],[502,298],[196,362],[235,426],[405,651],[1070,537],[1209,438],[1412,331],[1263,668],[1038,704]],
  autumn:[[48,281],[63,435],[121,505],[108,782],[503,66],[571,199],[511,230],[561,389],[1184,325],[1245,217],[1407,531],[1330,627],[1455,600],[1283,816],[1141,886]],
  forest:[[332,38],[61,616],[236,684],[348,828],[1095,89],[1345,140],[1492,230],[1472,765],[1290,970],[991,862]]
 },
 ruins:{
  grass:[[617,700],[733,770],[852,746],[679,864],[824,946],[937,671],[1147,653],[1240,533],[1134,493],[444,541],[595,457],[819,289]],
  fern:[[409,707],[625,825],[747,789],[903,763],[1052,698],[1128,525],[1438,431],[975,913],[414,468],[519,298],[927,272],[622,279],[300,392],[1252,282]],
  forest:[[506,898],[354,768],[628,963],[929,998],[1174,899],[1290,782],[1456,668],[1520,478],[986,114],[509,106],[164,157],[104,431],[333,254]],
  sun:[[261,58],[372,233],[641,75],[883,49],[1018,77],[1307,147],[1188,714],[899,886],[556,879],[479,261]]
 }
};

// The same few wind poses recur as a gust passes. Cache each small transparent
// sprite once so a scrolling Android frame draws one image per plant.
const plants = new Map<string, HTMLCanvasElement>();
function plant(c: CanvasRenderingContext2D, kind: Growth, x: number, y: number, t: number) {
  const phase = t * 2.4 - x * 0.016 + y * 0.007;
  const breeze = Math.sin(phase) + 0.44 * Math.sin(phase * 1.7 + 0.01 * y);
  const sway = Math.round(breeze * (kind === "grass" ? 4 : 7)) * 0.5;
  const variant = x % 5;
  const key = kind + "-" + variant + "-" + sway;
  let patch = plants.get(key);
  if (!patch) {
    patch = document.createElement("canvas");
    patch.width = 72;
    patch.height = 72;
    const brush = patch.getContext("2d")!;
    brush.translate(36, 36);
    frond(brush, kind, 0, 0, variant, sway);
    if (kind !== "grass" && kind !== "fern") {
      frond(brush, kind, -13, 7, variant + 1, sway * 0.8);
      frond(brush, kind, 12, 4, variant + 2, sway * 1.12);
    }
    plants.set(key, patch);
  }
  c.drawImage(patch, x - 36, y - 36);
}
function frond(
  c: CanvasRenderingContext2D,
  kind: Growth,
  x: number,
  y: number,
  variant: number,
  sway: number,
) {
  const ink = colors[kind];
  function pixel(u: number, v: number, w: number, h: number, k: number) {
    c.fillStyle = ink[k];
    c.fillRect(Math.round(u), Math.round(v), w, h);
  }
  if (kind === "grass") {
    for (let i = -5; i <= 5; i++) {
      const root = x + i * 2.5;
      const h = 5 + 4 * Math.sin(i * 5 + variant);
      const bend = i * 0.7 + sway * h * 0.15;
      const base = y + ((i * i) % 7);
      pixel(root, base - 3, 2, 4, 0);
      pixel(root + bend * 0.38, base - h * 0.65, 2, Math.ceil(h * 0.58), 1);
      pixel(root + bend * 0.74, base - h, 2, Math.ceil(h * 0.46), 2);
      pixel(root + bend, base - h - 1, 1, 2, 3);
    }
    return;
  }
  const fern = kind === "fern";
  for (let i = -3; i <= 3; i++) {
    const length = fern ? 9 : 6 + ((variant + i + 3) % 3);
    const angle = i * 0.45 + (fern ? 0 : variant * 1.8);
    const dx = Math.sin(angle),
      dy = -Math.cos(angle);
    for (let j = 1; j <= length; j++) {
      const f = j / length;
      const u = x + dx * j * 2.7 + sway * f * f;
      const v = y + dy * j * 2.8 + f * f * (fern ? 11 : 3) + sway * f * dx * 0.4;
      const k = j >= length - 1 ? 3 : j > length * 0.35 ? 2 : 1;
      const size = fern ? 2 : 4;
      pixel(u - size / 2, v + 1, size, size - 1, 0);
      pixel(u - size / 2, v - 1, size, size - 1, k);
      pixel(u + (j % 2 ? 1 : -1) * dy * 3 - 1, v + (j % 2 ? -1 : 1) * dx * 3 - 1, size - 1, 2, k);
    }
  }
}

function fire(c: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const pulse = Math.sin(t * 9 + x) + 0.7 * Math.sin(t * 15);
  const glow = c.createRadialGradient(x, y - 10, 2, x, y - 8, 52 + pulse * 4);
  glow.addColorStop(0, "#ffdd5277");
  glow.addColorStop(1, "#ff912200");
  c.fillStyle = glow;
  c.fillRect(x - 64, y - 72, 128, 128);
  const palette = ["#ed5520", "#ff9220", "#ffd630", "#fffba1"];
  // Paint the outside of all tongues first, then one continuous hot core.
  for (let k = 0; k < 4; k++)
    for (let i = -1; i <= 1; i++) {
      const h = 31 - 11 * Math.abs(i) + 4 * Math.sin(t * 8 + i * 2.8) + pulse * 2;
      for (let j = 0; j < h; j += 2) {
        const f = j / h;
        const mid =
          x + i * 5 + Math.round(3 * Math.sin(t * 7 + i + j * 0.21) * f + 4 * Math.sin(t * 3) * f * f);
        const r = Math.round((i === 0 ? 7 : 5) * (1 - f) - k * 1.25 + 0.4);
        if (r < 1) break;
        c.fillStyle = palette[k];
        c.fillRect(mid - r, y - j, r * 2, 2);
      }
    }
  for (let i = 0; i < 8; i++) {
    const f = (t * (0.55 + i * 0.04) + i * 0.38) % 1;
    c.fillStyle = f > 0.65 ? "#ff9126" : "#fff586";
    c.fillRect(
      x + Math.round(Math.sin(i * 49 + f * 4) * 9 + f * 6),
      y - 12 - Math.round(f * 35),
      f > 0.74 ? 1 : 2,
      2,
    );
  }
}

export function environment(c: CanvasRenderingContext2D, zone: Zone, screen: Screen, t: number) {
  function visible(x: number, y: number) {
    return (
      x > screen.x - 65 &&
      x < screen.x + screen.width + 65 &&
      y > screen.y - 65 &&
      y < screen.y + screen.height + 65
    );
  }
  c.save();
  c.globalAlpha = 0.68;
  for (const key of Object.keys(growth[zone]) as Growth[])
    for (const [x, y] of growth[zone][key]!) if (visible(x, y)) plant(c, key, x, y, t);
  c.restore();
  if (zone === "hollow" && visible(779, 665)) fire(c, 779, 663, t);
  if (zone === "watch") {
    if (visible(115, 167)) fire(c, 115, 167, t);
    if (visible(338, 167)) fire(c, 338, 167, t + 0.6);
  }
}
