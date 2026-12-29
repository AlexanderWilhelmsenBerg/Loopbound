// Upright art uses a single cutout atlas. Store each seasonal tint just once.
// Every placement is [model, heel x, heel y, width, height, pivot, flip].
import {writeFileSync} from "node:fs";
import {join} from "node:path";

const width=2048, pixels=new Uint32Array(width*2048);
const atlas={}, fields={};
let x=1,y=1,row=0;

export function cutout(name,w,h,paint){
  if(!atlas[name]){
    if(x+w+1>width){x=1;y+=row+2;row=0;}
    if(y+h+1>2048)throw Error("Cutout atlas is full");
    atlas[name]=[x,y,w,h];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)pixels[(y+j)*width+x+i]=paint(i,j);
    row=Math.max(row,h);
    x+=w+2;
  }
  return name;
}
export function placements(map){return fields[map]=[];}
export function exportScenery(dir,flues){
  writeFileSync(join(dir,"uprights.rgba"),Buffer.from(pixels.buffer));
  writeFileSync(join(dir,"scenery.json"),JSON.stringify({atlas,fields,flues}));
}
