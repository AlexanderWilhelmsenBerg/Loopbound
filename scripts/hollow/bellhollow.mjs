// Compile heel clearance, the elevation field and downhill flux at 4 units per texel.
// The historic district brush remains available for its legacy art audit.
import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import {PNG} from "pngjs";

const root=new URL("../../games/hollow/field/",import.meta.url);
const json=name=>JSON.parse(readFileSync(new URL(name+".json",root)));
const ward=json("residents/wards"), {houses}=json("residents/roofs"), day=json("residents/day");
const plate=readFileSync(new URL("places/bellhollow.png",root));
assert(plate.equals(readFileSync(new URL("../../art-source/hollow/settlements/Bellhollow.png",import.meta.url))),"Village master mismatch");
const art=PNG.sync.read(plate);
assert(art.width===1536&&art.height===1024);
const width=2400,height=1620,unit=6.25/4;
const image=()=>new PNG({width,height});
const feet=image(),rise=image(),flow=image();
const {min,max,round,floor,abs,hypot}=Math;
const clamp=v=>min(1,max(0,v));
function paint(file,png){
  const dst=new URL(file+".png",root);
  if(process.argv.includes("--check")){
    const current=PNG.sync.read(readFileSync(dst));
    assert(current.width===width && current.height===height && current.data.equals(png.data),"Regenerate "+file);
  }else writeFileSync(dst,PNG.sync.write(png,{colorType:2}));
}
const cell=([x,y])=>4*(floor(x*unit)+width*floor(y*unit+10));
function stroke(x,y,u,v,r){
  const a=u-x,b=v-y;
  for(let j=floor((min(y,v)-r)*unit+10);j<=(max(y,v)+r)*unit+10;j++){
    for(let i=floor((min(x,u)-r)*unit);i<=(max(x,u)+r)*unit;i++){
      const X=(i+.5)/unit-x,Y=(j-9.5)/unit-y;
      const t=clamp((X*a+Y*b)/(a*a+b*b||1));
      if(hypot(X-t*a,Y-t*b)<r)feet.data[4*(j*width+i)]=255;
    }
  }
}
for(const [radius,...line] of ward.roads){
  assert(radius>0 && line.length>=4 && line.length%2===0);
  for(let i=0;i+3<line.length;i+=2)stroke(...line.slice(i,i+4),radius);
}
// The rough stone centres of the three yards are open. Reserve the fountain,
// market tree, stalls and buildings. Short entries lead to the gate triggers.
for(const yard of [[1160,614,1250,614,25],[1159,670,1189,676,19],
    [78,488,47,487,6],[1470,389,1528,389,6],[1216,968,1216,1013,8]])stroke(...yard);
for(let j=0;j<height;j++){
  const y=(j-9.5)/unit;
  for(let i=0;i<width;i++){
    const x=(i+.5)/unit,k=4*(j*width+i);
    const grade=clamp((840-y)/675),north=clamp((650-x)/550)*clamp((495-y)/260);
    const elevation=round(4+164*grade+39*north);
    const brook=x>151&&x<398&&y<914;
    const east=x>1465&&y<835;
    const channel=brook||east||y>835 && !(x>625&&x<949&&y<868);
    const pixel=4*(floor(y)*art.width+floor(x));
    const r=art.data[pixel],g=art.data[pixel+1],b=art.data[pixel+2];
    const wet=channel && b>max(28,1.14*r)&&g>1.12*r&&g>.78*b&&b>.84*g &&
      !(x>1455&&abs(y-389)<11) && !(x>278&&x<397&&y>306&&y<430);
    if(wet){
      const mill=brook && (x<340||y<185);
      const rapid=mill&&(abs(y-207)<18||abs(y-421)<19||abs(y-904)<25);
      const dx=mill?(.33*Math.cos((y-38)/55)):east?-.1:.92;
      const dy=mill?.95:east?-.88:-.09;
      flow.data[k]=round(127.5*(1+dx));
      flow.data[k+1]=round(127.5*(1+dy));
      flow.data[k+2]=rapid?240:mill?98:68;
      feet.data[k+1]=255;
      feet.data[k]=0;
    }
    if(hypot(x-1203,y-554)<39||hypot(x-1306,y-571)<20)feet.data[k]=0;
    rise.data[k]=rise.data[k+1]=rise.data[k+2]=elevation;
    rise.data[k+3]=feet.data[k+3]=flow.data[k+3]=255;
  }
}
// Front walls block movement even if a broad stroke passes under their eaves.
for(const [id,l,t,r,b,e] of houses){
  if(["gate_north","gate_south"].includes(id))continue;
  const inset=min(10,(r-l)*.21);
  for(let j=round(e*unit)+10;j<(b-(id==="bell"?20:3))*unit+10;j++){
    for(let i=round((l+inset)*unit);i<(r-inset)*unit;i++)feet.data[4*(j*width+i)]=0;
  }
}
const town=json("areas").village_bellhollow;
for(const id of [...Object.keys(town.sites),...Object.keys(town.workers),"toren"]){
  assert(id in ward.sites || id in ward.work,"Unplaced "+id);
}
for(const place of ["work","home","market","inn"]){
  assert.deepEqual(Object.keys(ward[place]).sort(),Object.keys(day).sort());
}
for(const stops of [ward.home,ward.work,ward.market,ward.inn,ward.sites,ward.landings,{spawn:ward.spawn}]){
  for(const [id,p] of Object.entries(stops)){
    const k=cell(p);
    assert(feet.data[k]&&!feet.data[k+1],"Unsafe stop "+id+" at "+p);
  }
}
paint("places/bellhollow-walk",feet);
paint("places/bellhollow-rise",rise);
paint("water/bell-flow",flow);
console.log("Bellhollow",houses.length,"facades,",ward.roads.length,"lanes,",Object.keys(day).length,"routines");
