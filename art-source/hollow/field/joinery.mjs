// The originals are elevations, measured in source pixels. Split the joinery
// at the eaves and reuse the doors, windows and original gable paintings.
// x grows east, y grows up, z grows toward the street. Each origin is the
// centre of the front sill. The same sill positions drive the footing brush.
import {readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";

export const {buildings,palisade} = JSON.parse(readFileSync(new URL("bellhollow.json",import.meta.url)));
export const flues={};
export const source = name => ["poll-smithy","harvest-barn"].includes(name) ? name : "new-"+name;

// Wall extents, eaves row, sill row, depth, ridge height above eaves, tiles,
// fireplace position, then projecting front bays [left, ridge, right, peak row].
const houses = {
  "west-watermill": [39,152,48,84,56,30,"slate",137, [69,92,118,25]],
  "maren-cottage": [7,146,55,100,65,32,"heather",27],
  "moss-cottage": [5,84,54,94,57,35,"clay",72, [4,45,84,3]],
  "west-cottage": [6,99,52,91,58,30,"blue",25, [46,73,104,4]],
  "south-cottage": [6,67,51,126,69,38,"slate",12, [11,37,62,25]],
  "bell-loft": [9,40,28,120,50,29,"blue",0],
  "laneway-cottage": [6,52,51,106,62,34,"heather",8, [3,30,55,3]],
  "north-cottage": [8,101,60,106,62,31,"slate",74, [8,43,71,14]],
  "study-hall": [7,145,48,87,58,32,"blue",23],
  "tavern": [8,152,58,100,63,32,"slate",20, [6,35,63,18]],
  "lane-townhouse": [5,50,37,93,56,26,"blue",9],
  "east-cottage": [6,96,51,100,59,33,"heather",19, [4,30,53,11]],
  "cooperage": [5,88,37,71,48,24,"heather",0, [24,47,68,6]],
  "south-workshop": [8,97,47,90,58,32,"moss",0, [4,42,73,3]],
  "poll-smithy": [6,141,49,94,57,29,"heather",111],
  "harvest-barn": [4,163,53,90,43,26,"blue",0, [116,140,164,34]],
};
export function foundation(name) {
  const [left,right,,,depth] = houses[name];
  return [left,right,depth];
}

const rgba = hex => (0xff000000 | parseInt(hex.slice(0,2),16) |
    parseInt(hex.slice(2,4),16)<<8 | parseInt(hex.slice(4),16)<<16)>>>0;
const ramp = colors => colors.split(" ").map(rgba);
const oak = ramp("251b26 402331 613125 864325 ad632e d38a46 f8be69");
const slate = ramp("211c2b 352637 483942 604b4f 765e57 936e5a b8906d");
const clay = ramp("321c2a 582332 80322b a14226 ca5626 e67c35 ffaf53");
const stone = ramp("312633 453640 5e5052 79615b 97796a b7997c d9bc92");
const hash = (x,y) => ((Math.imul(x+211,1640531513)^Math.imul(y+91,1597334677))>>>16)%37;

// Two chamfered feet, stretcher, curved cheek boards and a seat with visible
// depth. Hand-place highlights so the slats stay separate at field scale.
export function settle(){
  const w=40,h=24,pixels=new Uint32Array(w*h);
  function timber(x,y,a,b,mid){
    for(let j=0;j<b;j++)for(let i=0;i<a;i++){
      const edge=i===0||i===a-1||j===0||j===b-1;
      pixels[x+i+(y+j)*w]=oak[edge?0:j===1?mid+2:i===1?mid+1:j===b-2?mid-1:mid+(hash(i,y+j)<7?1:0)];
    }
  }
  timber(6,16,28,5,2);
  for(const x of [3,32]){
    timber(x,1,5,22,3);timber(x-1,0,7,4,4);
    timber(x-1,18,6,6,3);
  }
  timber(5,3,30,6,3);
  timber(5,9,30,4,3);
  for(const x of [7,32])pixels[5*w+x]=rgba("f9ce7c");
  for(let i=0;i<3;i++)timber(4-i,12+i*2,32+2*i,5,i===2?3:4);
  for(let y=12;y<18;y++)for(let x=6;x<34;x++)pixels[w*y+x]=oak[y%2===0?5:3+(hash(x,y)%2)];
  for(const x of [3,32]){
    timber(x,13,5,10,3);timber(x-1,11,7,5,4);
    pixels[17*w+x+2]=rgba("e8ac5a");
  }
  return {w,h,pixels};
}

const SIZE=1024;
export function buildVillage(dir,pieces){
  const atlas=new Uint32Array(SIZE*SIZE),swatches={};
  let x0=1,y0=1,nextY=0;
  function patch(key,w,h,paint){
    if(x0+w+1>=SIZE){ x0=1; y0=nextY; }
    if(y0+h+1>=SIZE)throw Error("Atlas overflow");
    swatches[key]=[x0,y0,w,h];
    for(let j=-1;j<=h;j++)for(let i=-1;i<=w;i++){
      atlas[x0+i+(y0+j)*SIZE]=paint(Math.max(0,Math.min(i,w-1)),Math.max(0,Math.min(j,h-1)));
    }
    nextY=Math.max(nextY,y0+h+3);x0+=w+3;
  }
  for(const id of Object.keys(houses)){
    const art=pieces[source(id)];
    patch(id,art.w,art.h,(x,y)=>art.pixels[y*art.w+x]);
  }
  const roofs={
    slate,clay,
    blue:ramp("201e2e 29283b 35374a 454959 53606a 72818b 9fa49a"),
    moss:ramp("292431 393037 514a3e 6b6743 827c4a a49156 c8ab6b"),
    heather:ramp("2a202a 3b2f3c 594550 735855 8b695a ae8668 d5a478")
  };
  for(const [key,colors] of Object.entries(roofs)){
    patch(key,180,80,(x,y)=>{
      const row=Math.floor(y/6),u=x+(row%2)*5+hash(row,63)%3,slab=Math.floor(u/10);
      const seed=hash(slab,row),tile=3+seed%2,j=y%6,i=u%10;
      const edge=5-(seed%6===1||i===0||i===9?1:0);
      if(j>=edge)return colors[1];
      if(i===0||j===0)return colors[2];
      if(seed<4&&j<=2&&i<6)return roofs.moss[3+((i+j)%2)];
      return colors[j===edge-1?tile+1:i===1&&j>1?tile+1:hash(x,y)<4?tile-1:tile];
    });
  }
  for(const [key,colors] of [["oak",oak],["ash",stone],["edge",slate]]){
    patch(key,90,9,(x,y)=>colors[y===0||y===8?0:y<2?5:y>6?2:hash(Math.floor(x/7),y)<8?4:3]);
  }
  patch("masonry",168,140,(x,y)=>{
    const row=Math.floor(y/7),u=x+(row%2)*8,block=Math.floor(u/15);
    const j=y%7,i=u%15,t=3+hash(block,row)%3;
    return stone[j===6||i===0?1:j===0||i===1?t+1:hash(x,y)<3?t-1:t];
  });
  patch("lime",168,128,(x,y)=>{
    return rampLime[hash(Math.floor(x/3),Math.floor(y/3))<6?1:hash(x,y)<3?3:2];
  });
  patch("pane",20,25,(x,y)=>{
    const glass=glazing,edge=Math.min(x,19-x,y,24-y);
    return glass[edge===0?0:edge===1?2:edge===2?4:x===9||x===10||y===9?1:
      (x+y)%7===0||(x-y)%7===0?3:y<10?2:y<16?5:6];
  });
  patch("boards",40,54,(x,y)=>oak[x%6===0?1:x%6===1?5:2+hash(Math.floor(x/6),Math.floor(y/10))%3]);
  patch("flue",16,16,(x,y)=>stone[x<3||x>=13||y<3||y>=13?6:0]);
  // Silhouettes stay on the same pixel grid as the timber elevations.
  // Paint each hanging stem from its dark underside towards the sun.
  const leaf=ramp("17292e 1a4037 2e6032 508532 82ac39 b8d646 e4eb75");
  const rose=ramp("b32d43 fd6653 ffd57c fff8d2");
  for(let k=0;k<3;k++){
    const w=24,t=36,ink=new Uint32Array(w*t);
    function dab(x,y,r,c){
      for(let b=y-r;b<=y+r;b++)for(let a=x-r;a<=x+r;a++)
        if(a>=0&&a<w&&b>=0&&b<t&&Math.abs(a-x)+Math.abs(b-y)<=r+1)ink[a+b*w]=c;
    }
    const box=k===2;
    for(let x=2;x<w-1;x+=3){
      const height=box?6+hash(x,4)%7:Math.floor(3+25*(k?x/w:1-x/w)+hash(k,x)%8);
      for(let y=height;y>0;y-=3){
        const a=x+hash(x,y)%5-2,j=hash(y,x+k);
        dab(a,y+2,2,leaf[0]);dab(a,y+1,2,leaf[1+j%2]);dab(a,y,2,leaf[2+j%3]);
        dab(a-1,y-1,1,leaf[4+j%3]);
        if(j<(box?15:5)){
          const tone=box||k===0?0:2;
          dab(a,y,1,rose[tone]);dab(a-1,y-1,0,rose[tone+1]);
        }
      }
    }
    patch("vine"+k,w,t,(x,y)=>ink[x+y*w]);
  }
  const meshes={};
  for(const [id,spec] of Object.entries(houses))meshes[id]=frame(id,spec,swatches);
  writeFileSync(join(dir,"timber.rgba"),Buffer.from(atlas.buffer));
  writeFileSync(join(dir,"timber.json"),JSON.stringify({meshes,buildings}));
}
const rampLime=ramp("a97858 dca872 edc68a f7db9c");
const glazing=ramp("211927 49242b 5b433f 966343 d89441 f3a348 ffd775");

// A face is a strip or a triangle in model space with pixel-space UVs.
// Bake each type once. Placements share the imported mesh and atlas.
function frame(id,[l,r,eave,sill,d,rise,tile,stack,bay],atlas) {
  const vertices=[],uv=[],value=[],indices=[];
  const center=atlas[id][2]/2, h=sill-eave, ridge=h+rise;
  const tower=id==="bell-loft",barn=id==="harvest-barn";
  const wall=tower?"masonry":"lime";
  const hip=["study-hall","maren-cottage","poll-smithy"].includes(id);
  const annex=({"maren-cottage":118,"study-hall":107,"tavern":126})[id]||r;
  function face(tex,pts,level=1,cut=null){
    const [x,y,w,t]=atlas[tex];
    const [u,v,a,b]=cut||[0,0,w,t];
    const coords=[[u,v],[a,v],[a,b],[u,b]];
    if(pts.length===3)coords.splice(0,4,[(u+a)/2,v],[a,b],[u,b]);
    const start=vertices.length/3;
    for(let i=0;i<pts.length;i++){
      const [px,py,pz]=pts[i];
      vertices.push(px-center,py,pz);
      uv.push((x+coords[i][0])/SIZE,(y+coords[i][1])/SIZE);
      value.push(level);
    }
    indices.push(start,start+1,start+2);
    if(pts.length===4)indices.push(start,start+2,start+3);
  }
  function front(tex,x,y,z,w,t,light=1,cut=null){
    face(tex,[[x,y+t,z],[x+w,y+t,z],[x+w,y,z],[x,y,z]],light,cut);
  }
  function end(tex,x,y,z,w,t,light,cut=null){
    face(tex,[[x,y+t,z-w],[x,y+t,z],[x,y,z],[x,y,z-w]],light,cut);
  }
  function top(tex,x,y,z,w,t,light=1,cut=null){
    face(tex,[[x,y,z-t],[x+w,y,z-t],[x+w,y,z],[x,y,z]],light,cut);
  }
  function block(tex,x,y,z,w,t,len,tone=1){
    front(tex,x,y,z,w,t,tone);
    front(tex,x,y,z-len,w,t,.82*tone);
    end(tex,x,y,z,len,t,.72*tone);
    end(tex,x+w,y,z,len,t,.59*tone);
    top(tex,x,y+t,z,w,len,tone);
    top(tex,x,y,z,w,len,.52*tone);
  }
  function elevation(x,right,low,high,z){
    front(id,x,low,z,right-x,high-low,1,[x,sill-high,right,sill-low]);
  }
  function rake(x1,y1,x2,y2,z,tex="oak"){
    face(tex,[[x1,y1+2,z],[x2,y2+2,z],[x2,y2-2,z],[x1,y1-2,z]]);
  }
  // Rear wall and two ends. Close studding above a rubble plinth,
  // tile-hung upper floors, leaded lights and a lean-to over the back door.
  const span=r-l;
  // Opaque backing closes the tiny gaps around the painted cutout edges.
  front("masonry",l,0,-.25,span,h,.82,[0,0,span,h]);
  front(wall,l,0,-d,span,h,.93,[0,0,span,h]);
  front("masonry",l,0,-d-.25,span,10,.90,[0,0,span,10]);
  const postCount=Math.max(2,Math.round(span/24));
  if(!tower){
    for(let i=0;i<=postCount;i++){
      const u=l+i*(span-3)/postCount;
      block("oak",u,0,-d+1,3,h,3);
      if(i===postCount||i===0)continue;
      const mid=u+span/postCount*.5;
      if(h>33)front("pane",mid-6,13,-d-1,12,16,.93);
      if(h>60)front("pane",mid-6,h-24,-d-1,12,16);
    }
    block("oak",l,9,-d+1,span,3,3);
    if(h>55)block("oak",l,34,-d+1,span,4,5);
    const door=l+4;
    block("oak",door-1,0,-d+1,17,30,4);
    front("boards",door,1,-d-3.2,15,27);
    for(const y of [6,23])front("edge",door+1,y,-d-3.5,11,2);
    if(h>40){
      // Pegged braces over the service entrance.
      for(const sign of [-1,1]){
        const x=sign<0?l+2:r-2;
        rake(x,h-17,x+sign*-14,h-3,-d-2.5);
      }
      if(span>65){
        block("oak",r-23,5,-d-3,19,3,5);
        for(let i=0;i<3;i++)block("boards",r-22+i*6,8,-d-3,5,4+i%2,5);
      }
    }
    face(tile,[[door-4,36,-d],[door+20,36,-d],[door+20,29,-d-10],[door-4,29,-d-10]],.94,[0,0,24,12]);
    block("oak",door-4,27,-d-8,24,3,2);
  }
  for(const side of [-1,1]){
    const x=side<0?l:r, t=side<0?.82:.68;
    end(wall,x,0,0,d,h,t,[0,0,d,h]);
    end("masonry",x+side*.2,0,0,d,11,t,[0,0,d,11]);
    const sx=x+(side<0?-1.8:-1.2);
    for(const z of [0,-d*.50,-d+3])block("oak",sx,0,z,3,h,3,t);
    for(const y of [10,h-4])block("oak",sx,y,0,3,4,d,t);
    if(h>53&&!tower){
      end("clay",x+side*1.1,34,0,d,h-34,t,[0,0,d,h-34]);
      block("oak",sx-.4,32,0,4,4,d,t);
    }
    for(const z of [-d*.14,-d*.65]){
      if(h>=33){
        const y=tower?23:14;
        end("pane",x+side*1.5,y,z,13,15,t);
        block("oak",x-2,y-2,z+1,4,2,15,t);
      }
    }
    if(tower){
      end(id,x+side*2,h-31,0,d,31,t,[3,28,46,59]);
    }else if(!hip||(side>0&&annex<r)){
      const pitch=side>0&&annex<r?18:rise;
      face("lime",[[x,h+pitch,-d/2],[x,h,0],[x,h,-d]],t,[0,0,d,rise]);
      block("oak",sx,h,-d/2+1.5,3,pitch,3,t);
      for(const dir of [-1,1]){
        const z=-d/2+dir*d*.5;
        face("oak",[[x+side*2,h+3,z],[x+side*2,h+pitch*.56,-d/2],[x+side*2,h+pitch*.56-4,-d/2],[x+side*2,h-1,z]],t);
      }
      end("boards",x+side*2.1,h+2,-d/2+5,10,11,t);
    }
  }
  // Street wall. The shop and tavern have a lower side range.

  const jetty=h>53&&!tower;
  if(barn){
    front(id,l,0,0,112,h,1,[4,42,116,62]);
    for(const x of [l,l+31,l+61,l+101])block("oak",x,0,1,3,h,4);
    block("boards",116,0,6,47,h,d+6);
  }else{
    elevation(l,r,0,jetty?35:h,0);
  }
  if(jetty){
    block("oak",l-1,33,4,span+2,4,5);
    elevation(l,r,36,h,4);
    for(const x of [l,r])end("oak",x,36,4,4,h-36,.82);
    for(const x of [l+2,r-5])block("oak",x,29,3,3,5,3);
  }
  if(annex<r){
    // The service wing has two pitches of its own. Run them underneath
    // the taller roof and close both ends, including the valley.
    const start=annex-16,peak=h+18;
    for(const z of [5,-d-5]){
      face(tile,[[start,peak,-d*.5],[r+4,peak,-d*.5],[r+4,h,z],[start,h,z]],z<0?.8:.95,[0,0,r-start+4,38]);
      block("oak",annex-3,h-3,z>0?5:-d-2,r-annex+7,4,3);
    }
    block("edge",start,peak-1,-d/2+2,r-start+5,3,4);
    if(!hip)face("lime",[[annex,ridge,-d/2],[annex,h,0],[annex,h,-d]],.67,[0,0,d,rise]);
  }
  if(tower){
    // The belfry projects on four sides and carries a pyramidal roof.
    const mid=(l+r)/2;
    for(const y of [54,88])block("oak",l-6,y,4,span+12,4,d+8);
    for(const z of [-d-2,3])elevation(3,46,58,94,z);
    for(const x of [l-5,r+5])end(id,x,58,4,d+8,36,.83,[3,26,46,62]);
    const apex=[mid,h+rise,-d/2];
    for(const z of [-d-6,6])face("blue",[apex,[r+9,h,z],[l-9,h,z]],z<0?.72:1,[0,0,51,40]);
    for(const x of [l-9,r+9])face("blue",[apex,[x,h,6],[x,h,-d-6]],.83,[0,0,55,40]);
    block("oak",mid-1,h+rise-2,-d/2+1,2,9,2);
    block("ash",mid-2,h+rise+4,-d/2+2,4,4,4);
  }else{
    const left=l-5,right=annex+5, inset=hip?19:0,frontZ=jetty?9:5;
    for(const z of [frontZ,-d-5]){
      const spanY=d/2+5;
      face(tile,[[left+inset,ridge,-d/2],[right-inset,ridge,-d/2],[right,h,z],[left,h,z]],z>0?1:.83,[0,0,right-left,Math.round((spanY+rise)*.78)]);
      block("oak",left,h-3,z>0?frontZ:-d-2,right-left,4,3);
    }
    for(const [a,sign] of [[left,1],[right,-1]]){
      const peak=[a+sign*inset,ridge,-d/2];
      if(inset)face(tile,[peak,[a,h,frontZ],[a,h,-d-5]],sign>0?.85:.68,[0,0,d+10,rise]);
      for(const z of [frontZ,-d-5]){
        face("oak",[peak,[a,h+1,z],[a,h-3,z],[peak[0],ridge-4,peak[2]]],.88);
      }
    }
    block(tile==="clay"?"oak":"edge",left+inset-1,ridge-1,-d/2+2,right-left-inset*2+2,3.5,4);
    if(stack){
      for(const sx of id==="study-hall"?[stack,92]:[stack]){
        const z=-d*.54;
        for(const p of [z,z-11])front("masonry",sx-5,h-3,p,10,rise+19,.95,[0,0,16,rise+19]);
        for(const x of [sx-5,sx+5])end("masonry",x,h-3,z,11,rise+19,.74,[2,0,18,rise+19]);
        block("ash",sx-6,ridge+12,z+1,12,4,13);
        block("oak",sx-4,ridge+16,z-1,8,4,9);
        top("flue",sx-4,ridge+20.15,z-1,8,9);
        (flues[id]??=[]).push([sx-center,ridge+20.15,z-5.5]);
      }
    }
  }
  function gable(a,mid,b,peak,base,z,back){
    // Forward cross gable with separate pitched returns. Registration of
    // the cut leaves the individual painted arch, fanlight or shutters.
    const cut=[a,sill-peak,b,barn?64:sill-base];
    face(id,[[mid,peak,z],[b,base,z],[a,base,z]],1,cut);
    face("lime",[[mid,peak,back],[b,base,back],[a,base,back]],.77,[0,0,b-a,peak-base]);
    for(const [x,dir] of [[a,-1],[b,1]]){
      const edge=x+dir*2;
      face(tile,[[mid,peak+1,back],[mid,peak+1,z+3],[edge,base,z+3],[edge,base,back]],dir<0?1.13:.82,[0,0,Math.abs(z+3-back),Math.ceil(peak-base+6)]);
      rake(mid,peak,edge,base,z+3.3);
    }
    block("oak",mid-1,peak,z+4,2.5,2,z+4-back);
    block("oak",mid-1,base,back+.1,2,peak-base,1);
  }
  if(bay){
    const [a,mid,b,row]=bay;
    const z=jetty?7:5,base=h;
    if(!barn){
      const bottom=jetty?36:0;
      elevation(a,b,bottom,base,z);
      for(const x of [a,b])end("oak",x,bottom,z,z,base-bottom,.73);
    }else{
      front(id,a,0,z+2,b-a,base,1,[a,64,b,90]);
    }
    gable(a,mid,b,sill-row,base,z,-d*.46);
  }
  if(id==="tavern"||id==="lane-townhouse"||id==="east-cottage"){
    for(const cx of id==="tavern"?[76,106]:[id==="lane-townhouse"?39:75]){
      const base=h+4, z=-6;
      block("oak",cx-7,base,z,14,12,16);
      front("pane",cx-5,base+1,z+.3,10,11);
      gable(cx-9,cx,cx+9,base+23,base+12,z,-d*.45);
    }
  }
  if(!barn && !tower && id!=="poll-smithy" && id!=="lane-townhouse"){
    const left=stack>center||id==="tavern"||id==="laneway-cottage";
    const side=left?l-3:r-21;
    const fall=18+(l+sill)%15;
    // Grow from one eave. The tendril wraps onto the return wall, so
    // even the end houses in a row have detail as the camera pans.
    front(left?"vine0":"vine1",side,h+1-fall,jetty?10:7,24,fall);
    end("vine1",left?l-3:r+3,h+2-fall,1,21,fall,.85);
    if(id.includes("cottage")||id==="tavern"||id==="study-hall"){
      for(const sign of [-1,1]){
        const x=sign<0?l-4:r+4;
        block("oak",x-3,9,-d*.14+3,6,5,19);
        end("vine0",x+sign*3.3,1,-d*.14+4,21,18);
      }
    }
  }
  // Street-facing flower boxes belong to the model, including its
  // projecting bay and windows. Keep the centre passage unobstructed.
  const boxes={"maren-cottage":[29,78],"west-cottage":[24],"east-cottage":[76],
    "north-cottage":[79],"west-watermill":[58,133],"tavern":[85,106],
    "study-hall":[33,110],"south-cottage":[37],"laneway-cottage":[29]};
  for(const mid of boxes[id]||[]){
    const upper=jetty?39:10,lip=jetty?13:7;
    block("oak",mid-10,upper-4,lip,20,5,7);
    front("vine2",mid-12,upper-17,lip+.3,24,23);
  }
  // Mill Brook attaches the rotating wheel to the west wall at runtime.
  return {vertices,uv,value,indices};
}
