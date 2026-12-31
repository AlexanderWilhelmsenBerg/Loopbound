// Run with Node 22+ from any directory. Only the horizontal surfaces are baked.
// The live scene reads the very same survey for collisions, props, actors and water.
import {readFileSync, writeFileSync} from "node:fs";
import {PNG} from "../../../scripts/hollow/node_modules/pngjs/lib/png.js";
const dir=new URL("../../../games/hollow/field/east/",import.meta.url);
const maps=JSON.parse(readFileSync(new URL("districts.json",dir)));
const W=1280,H=864, buf=Buffer.alloc(H*W*4);
function save(id){
  const target=new URL("ward"+id+".png",dir);
  if(process.argv.includes("--check")){
    const saved=PNG.sync.read(readFileSync(target));
    if(saved.width!==W||saved.height!==H||!saved.data.equals(buf))
      throw Error("District "+id+" is out of date");
  }else writeFileSync(target,PNG.sync.write({width:W,height:H,data:buf},{colorType:2}));
}
let seed;
const rnd=n=>Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*n);
const color=s=>[0,2,4].map(k=>parseInt(s.slice(k,k+2),16));
const shade=(c,v)=>c.map(x=>Math.max(0,Math.min(x+v,255)));
function box(x,y,w,h,c){
  for(let v=Math.max(y,0);v<Math.min(H,y+h);v++){
    let off=(v*W+Math.max(x,0))*4;
    for(let u=Math.max(x,0);u<Math.min(W,x+w);u++){
      buf[off++]=c[0];buf[off++]=c[1];buf[off++]=c[2]; buf[off++]=255;
    }
  }
}
function block(x,y,w,h,c) {
  box(x,y,w,h,shade(c,-56)); box(x+1,y,w-2,h-2,c);box(x+1,y,w-3,1,shade(c,33));
  box(x+1,y+1,1,h-4,shade(c,20));box(x+w-2,y+1,1,h-3,shade(c,-18));
}
function pave(x,y,w,h,c,b=14,a=7){
  for(let j=0;j<h;j+=a)
    for(let i=-(j/a%2)*(b>>1);i<w;i+=b)
      block(x+i,y+j,b,a,shade(c,rnd(22)-11));
}
function line(x,y,u,v,w,c){
  const n=Math.ceil(Math.hypot(u-x,v-y));
  for(let i=0;i<=n;i++) box(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),w,w,c);
}
function rose(x,y,r,base,accent){
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
    const d=Math.round(Math.hypot(i,j*1.72));
    if(d>r) continue;
    const angle=Math.atan2(j*1.72,i);
    const petal=Math.cos(angle*8);
    const tip=petal>0?Math.pow(petal,3):petal;
    const rays=d<r*(.31+.43*tip);
    const seam=d>r*.83&&Math.sin(angle*32)>.94;
    box(x+i,y+j,1,1,shade(d>r-3||Math.abs(d-r*.8)<3||rays||seam?accent:base,rnd(4)*4-12));
  }
}
function ground(m,id){
  seed=4207+637*id;
  const [deep,turf,pale,trim]=m.inks.map(color);
  const [x,y]=m.hall,[a,b]=m.desk;
  const ay=y+114;
  const river=t=>t<x?Math.round(m.west+(ay-m.west)*t/x):Math.round(ay+(m.east-ay)*(t-x)/(W-x));
  // Reserve the full road width, including the stone edge, and the
  // pedestrian route on the steps. Overhanging foliage can shade a path.
  for(const [type,u,v,width] of m.things){
    const radius=["oak","pine","apple"].includes(type)?17:width*.43;
    const mid=river(u),top=v>mid?width*.33:7;
    const blocked=Math.abs(v-mid)<57+top||
      (id>=3&&v<mid&&Math.abs(u-m.north)<55+radius)||
      (id<6&&v>mid&&Math.abs(u-m.south)<55+radius)||
      (Math.abs(u-x)<194+radius&&v>=y-125&&v<=y+45)||
      m.water.some(([a,b,w,h])=>u+radius>a&&u-radius<a+w&&v+3>b&&v<b+h);
    if(blocked) throw Error(m.name+" "+type+" contact at "+u+","+v+" obstructs a road, stair or bank");
  }
  const grass=[-19,-10,-6,0,8,14,19].map(n=>shade(turf,n));
  const road=[-20,-12,-7,0,6,12,15].map(n=>shade(pale,n));
  for(let j=0;j<H;j+=4)for(let i=0;i<W;i+=4){
    const v=Math.sin(i*.031+j*.014)+Math.cos(j*.048-i*.007)+Math.sin(j*.026+i*.018);
    box(i,j,4,4,grass[Math.max(0,Math.min(6,Math.floor(3+v+rnd(3)-1)))]);
  }
  for(let i=0;i<51400;i++){
    const u=rnd(W),v=rnd(H),d=rnd(8)+2;
    box(u,v,d,2,grass[rnd(7)]);
    if(i%3===0){
      box(u,v,2,4,deep);box(u+1,v-1,1,4,grass[6]);box(u+2,v+2,2,1,deep);
      if(rnd(12)===0) box(u-1,v-2,4,3,color(["f8d577","faf3c8","e98a61"][rnd(3)]));
    }
  }
  // The carriage road bends towards each principal entrance. Faces of
  // adjoining wards need not have symmetrical approaches.
  const court=id===4?275:214;
  function border(u,v){
    const ave=Math.abs(v-river(u))-49;
    const plaza=Math.hypot((u-x)*.81,(v-ay+41)*1.58)-court;
    const spurs=Math.max(Math.abs(u-a)-39,Math.abs(v-(b+river(a))/2)-Math.abs(b-river(a))/2-26);
    const north=id>2&&v<river(u)?Math.abs(u-m.north)-43:999;
    const south=id<6&&v>river(u)?Math.abs(u-m.south)-42:999;
    return Math.min(ave,plaza,spurs,north,south);
  }
  for(let v=0;v<H;v+=7) for(let u=-10;u<W;){
    const w=10+rnd(9), d=border(u+w/2,v+3);
    if(d<10+rnd(8)){
      const c=road[rnd(7)];
      if(d>0)block(u,v,w,7,shade(c,-34));
      else {
        box(u,v,w,7,shade(c,-28));box(u+1,v,w-1,6,c);box(u+1,v,w-2,1,shade(c,16));
        box(u+rnd(w),v+3,2,1,shade(c,-13));
      }
    }else if (d<35&&rnd(3)>0)block(u,v,5+rnd(5),5,road[rnd(7)]);
    u+=w;
  }
  // Each tenement opens on a paved court. Look for a gap in the
  // next row of buildings rather than running a path through a trunk.
  for(const [kind,u,v] of m.things) if(kind==="house"){
    pave(u-80,v-60,168,91,shade(pale,-31));
    const clear=q=>q>=22&&q<W-22&&Math.abs(q-x)>220&&
      m.things.every(([type,s,t,size])=>{
        const half=["pine","oak","apple"].includes(type)?17:.43*size;
        return t<=v||t>river(q)||Math.abs(q-s)>half+21;
      });
    for(let dist=0;dist<150;dist+=8){
      const q=[u-dist,u+dist].find(clear);
      if(q===undefined)continue;
      const c=shade(pale,-17);
      pave(Math.min(q,u)-14,v+10,dist+32,24,c,8,6);
      pave(q-14,v+28,32,Math.max(0,river(q)-v-60),c,8,6);
      break;
    }
  }
  // Terraces have a traversable stair at each break. Collision uses these same bounds.
  const masonry=shade(pale,-39);
  for(const side of [-1,1]){
    const start=x+(side>0?70:-194);
    pave(start,y-118,124,132,masonry);
    for(let j=0;j<5;j++) block(start,y+9+j*6,123,6,shade(masonry,14-j*8));
    for(let i=0;i<120;i+=24)block(start+i,y+7,24,8,pale);
    for(const u of [start,start+106]){
      block(u,y-14,17,48,shade(masonry,-14));block(u-2,y-17,21,10,pale);
    }
    if(id===1||id===2||id===4) {
      for(let i=0;i<5;i++)block(start+i*6,y+35,6,3,trim);
    }
  }
  for(let j=0;j<6;j++)block(x-69,y-4+j*7,138,8,shade(pale,12-j*4));
  rose(x,ay+4,id===4?114:73,shade(pale,8),trim);
  if(id===6||id===0||id===2){
    for(let j=0;j<3;j++){
      const u=id===6?78+j*89:(id===0?317+j*66:933+j*88),v=id===0?259:611;
      block(u,v,57,69,masonry);box(u+3,v+4,51,59,color("633e31"));
      for(let k=0;k<58;k++){
        const l=u+5+rnd(41),t=v+4+rnd(51);
        box(l,t,9,6,deep);box(l+1,t,6,4,color("8eba47"));box(l+2,t-2,4,3,color(["ffb357","fff2a2","d69cdb"][j]));
      }
    }
  }
  if(id===1){
    for(let j=0;j<3;j++){
      const u=382+j*77;
      block(u,600,69,98,trim);box(u+2,602,65,90,shade(pale,18));
      for(let i=0;i<266;i++)box(u+rnd(61)+3,603+rnd(83),4,2,road[rnd(7)]);
      rose(u+34,625,23,road[4],trim);
    }
  }
  for(const [u,v,w,h] of m.water){
    pave(u-10,v-12,w+20,h+20,masonry);
    box(u,v,w,h,color("194351"));
    for(let j=0;j<h;j+=3)for(let i=0;i<w;i+=6){
      const edge=Math.min(i,w-i,j,h-j);
      const c=shade(edge<9?color("246071"):color("248188"),rnd(6)*4-14);
      box(u+i,v+j,Math.min(6,w-i),Math.min(3,h-j),c);
      if(!rnd(9))box(u+i,v+j,6,1,color("73bbaf"));
    }
  }
  if(id>=5){
    for(const u of m.piers){
      const v=m.water[0][1]-26;
      for(let j=0;j<20;j++)block(u,v+7*j,72,8,shade(color("b07a48"),rnd(26)-13));
      for(let j=0;j<3;j++)for(const side of [-2,64]){
        block(u+side,v+54*j,10,18,color("593836"));block(u+side-1,v+54*j-2,12,7,color("ddaa64"));
      }
    }
  }
}
for(const [id,m] of maps.entries()){ground(m,id); save(id)}
