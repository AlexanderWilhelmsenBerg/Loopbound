import recipes from "./art/cast.json";
import manifest from "./art/player/clips.json";
import clothing from "./art/player/clothes.png";
import sleeves from "./art/player/sleeves.png";
import facesAndGear from "./art/player/cast.png";
import hands from "./art/player/hands.png";

export { recipes };
export type CastId = keyof typeof recipes;
export type CastLook = (typeof recipes)[CastId];
export function isCastId(id: string): id is CastId {
  return Object.prototype.hasOwnProperty.call(recipes, id);
}

const { columns, rows, outfits, clips, cast } = manifest;
const { parts, skinTones, complexions } = cast;
const strips = Object.entries(parts).flatMap(([slot, ids]) => ids.map(id => slot + "/" + id));
export const options = {
  head: parts.head, hat: ["", ...parts.hat], outfit: outfits, coat: ["", ...parts.coat], prop: ["", ...parts.prop],
};

// The protagonist's wardrobe uses the full motion sheet. Each extra part
// needs just one strip of the same idle keys, irrespective of who wears it.
export function castLayers({ head, hat, outfit, coat, prop }: CastLook) {
  const outfitRow = outfits.indexOf(outfit) * rows;
  const tone = skinTones.indexOf(complexions[head as keyof typeof complexions]);
  if (outfitRow < 0 || tone < 0) throw new Error("Unknown cast head or outfit: " + head + "/" + outfit);
  const idle = clips.idle.times.length;
  const garment = (slot: string, url: string) => ({ slot, url, row: outfitRow, width: columns, height: rows * outfits.length });
  function accessory(slot: string, id: string) {
    const row = strips.indexOf(slot + "/" + id);
    if (row < 0) throw new Error("Unknown cast part: " + slot + "/" + id);
    return { slot, url: facesAndGear, row, width: idle, height: strips.length };
  }
  return [
    garment("clothes", clothing),
    ...(coat ? [accessory("coat", coat)] : []),
    accessory("head", head),
    ...(hat ? [accessory("hat", hat)] : []),
    garment("sleeves", sleeves),
    { slot: "hands", url: hands, row: tone, width: idle, height: skinTones.length },
    ...(prop ? [accessory("prop", prop)] : []),
  ];
}
