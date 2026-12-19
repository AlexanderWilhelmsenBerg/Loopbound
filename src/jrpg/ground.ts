import type { Point, Zone } from "./content";

type Outline = [number, number][];
// World coordinates at foot level. Both the artist and navigation use these
// boundaries. Interior rings cut out the footprints of solid props.
// prettier-ignore
export const outlines: Record<Zone, Outline[]> = {
 hollow: [
  [
   [10,486],[72,490],[156,520],[208,526],[272,524],[306,510],[325,490],
   [317,453],[329,427],[384,397],[400,379],[391,359],[334,310],[306,276],
   [322,236],[405,234],[381,287],[456,343],[470,378],[447,408],[380,449],
   [375,476],[388,505],[359,542],[408,570],[434,605],[483,609],[549,582],
   [578,550],[633,536],[656,504],[719,481],[728,432],[791,432],[781,471],
   [810,504],[846,539],[907,555],[963,575],[1006,608],[1040,651],[1057,688],
   [1096,696],[1136,679],[1235,659],[1286,628],[1318,564],[1314,530],
   [1289,503],[1267,477],[1206,442],[1183,408],[1109,382],[1090,342],
   [1103,317],[1149,304],[1139,350],[1161,372],[1211,383],[1227,418],
   [1275,439],[1294,421],[1344,431],[1395,433],[1451,415],[1434,445],
   [1380,457],[1344,468],[1378,535],[1370,581],[1332,644],[1304,672],
   [1233,693],[1176,718],[1084,744],[1053,763],[1023,809],[969,824],
   [896,833],[848,846],[802,878],[768,873],[805,851],[856,831],[914,811],
   [1009,773],[1022,750],[1000,717],[966,710],[944,742],[914,740],
   [889,754],[863,781],[783,802],[731,801],[701,781],[643,778],[580,781],
   [538,772],[525,746],[500,736],[488,679],[466,650],[409,641],[346,582],
   [310,562],[240,561],[160,574],[102,549],[60,528],[10,523]
  ],
  [[750,661],[766,649],[789,648],[807,662],[803,676],[774,682],[752,674]],
  [[842,656],[856,645],[895,657],[904,646],[939,644],[946,673],[899,682],[878,681],[843,666]]
 ],
 watch: [
  [
   [105,223],[144,211],[180,206],[287,206],[339,226],[378,251],[357,270],
   [278,288],[296,331],[258,358],[231,401],[210,429],[236,462],[283,485],
   [331,545],[380,567],[470,549],[497,550],[505,545],[1016,545],[1037,552],
   [1076,546],[1145,566],[1193,546],[1228,461],[1314,413],[1360,391],
   [1464,385],[1525,390],[1525,430],[1421,431],[1373,439],[1303,493],
   [1268,554],[1240,589],[1182,615],[1073,617],[1039,607],[1031,589],
   [1011,587],[1005,566],[980,566],[972,595],[557,595],[545,567],[517,566],
   [507,589],[484,592],[478,609],[433,618],[307,618],[266,595],[244,559],
   [202,501],[160,463],[133,420],[153,371],[173,348],[215,325],[209,288],[135,265]
  ],
  [[217,220],[247,220],[248,239],[217,239]]
 ],
 ruins: [
  [
   [706,1014],[725,960],[663,896],[653,856],[678,819],[768,780],[762,750],
   [706,704],[600,683],[544,638],[539,564],[506,557],[485,600],[445,594],
   [454,551],[532,502],[610,465],[657,461],[696,292],[652,260],[651,239],
   [729,228],[814,228],[903,241],[897,260],[853,289],[885,460],[959,473],
   [1007,513],[996,555],[1024,580],[1123,587],[1166,596],[1204,589],
   [1230,533],[1270,519],[1338,496],[1332,473],[1354,479],[1389,482],
   [1410,460],[1426,476],[1388,498],[1341,520],[1273,547],[1252,601],
   [1213,624],[1161,633],[1054,620],[1020,597],[982,622],[901,671],
   [818,692],[850,742],[855,776],[827,812],[755,840],[737,863],[760,898],
   [804,940],[805,995],[796,1014]
  ]
 ]
};

// Rasterize once into horizontal spans. Even/odd pairs also handle holes and
// multiple trail branches on the same row without a full-size collision bitmap.
function trace(rings: Outline[]) {
  const rows = Array.from({ length: 1024 }, (): number[] => []);
  for (const ring of rings) {
    let [x, y] = ring[ring.length - 1];
    for (const [u, v] of ring) {
      for (let j = Math.min(y, v); j < Math.max(y, v); j++)
        rows[j].push(x + ((j + 0.5 - y) * (u - x)) / (v - y));
      x = u;
      y = v;
    }
  }
  for (const row of rows) row.sort((a, b) => a - b);
  return rows;
}
const ground = { hollow: trace(outlines.hollow), watch: trace(outlines.watch), ruins: trace(outlines.ruins) };
// Give the boots a footprint. The head can overlap scenery above the path.
function fits(zone: Zone, row: number, left: number, right: number) {
  for (const offset of [-3, 0, 3]) {
    const edges = ground[zone][row + offset];
    if (!edges) return false;
    let ok = false;
    for (let i = 0; i < edges.length; i += 2) {
      if (left - 7 >= edges[i] && right + 7 <= edges[i + 1]) {
        ok = true;
        break;
      }
    }
    if (!ok) return false;
  }
  return true;
}
export function walkable(zone: Zone, { x, y }: Point) {
  return fits(zone, Math.floor(y), x, x);
}
// Check the entire segment within each crossed row so that breaking a tap
// route into variable-length display frames cannot cut or snag a corner.
export function canCross(zone: Zone, a: Point, b: Point) {
  const [top, bottom] = a.y <= b.y ? [a, b] : [b, a];
  const dx = (bottom.x - top.x) / (bottom.y - top.y || 1);
  let x = top.x;
  for (let y = Math.floor(top.y); y <= bottom.y; y++) {
    const next = y + 1 >= bottom.y ? bottom.x : top.x + (y + 1 - top.y) * dx;
    if (!fits(zone, y, Math.min(x, next), Math.max(x, next))) return false;
    x = next;
  }
  return true;
}
