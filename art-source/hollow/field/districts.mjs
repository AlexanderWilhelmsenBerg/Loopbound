// Bake at native field resolution. All source art comes from Loopbound.
// A placement has one heel anchor shared by its pixels, shadow and footprint.
import {readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {buildings, flues, source, foundation, buildVillage, settle} from "./joinery.mjs";
import {dressWards, checkPlacement} from "./ward-plan.mjs";
import {hillside} from "./hillside.mjs";
import {courtRoads, dressCourt} from "./bell-court.mjs";
import {highCountry,relief} from "./terraces.mjs";
import {cutout, placements, exportScenery} from "./scenery.mjs";
const dir=process.argv[2];
const audit=process.argv.includes("--audit");
// Reconstruct the ground contacts of props flattened into the painted layer.
// Keep this inventory in the build directory, outside the game export.
const contacts={};
const areas=JSON.parse(readFileSync(new URL("../../../games/hollow/field/areas.json",import.meta.url)));
const pieces={};
for (const [key,[w,h]] of Object.entries(JSON.parse(readFileSync(join(dir,"sizes.json"))))){
  const bytes=readFileSync(join(dir,key+".asset"));
  pieces[key]={w,h,pixels:new Uint32Array(bytes.buffer,bytes.byteOffset,w*h)};
}
pieces["wooden-bench"]=settle();
buildVillage(dir,pieces);
const {min,max,abs,sin,cos,floor,round,ceil,hypot,sqrt}=Math;
const clamp=t=>max(0,min(1,t));
const rgb=(r,g,b)=>(0xff000000|min(255,max(0,r))|min(255,max(0,g))<<8|min(255,max(0,b))<<16)>>>0;
const light=(c,k)=>rgb((c&255)*k,(c>>8&255)*k,(c>>16&255)*k);
const mix=(a,b,t)=>rgb((a&255)*(1-t)+(b&255)*t,(a>>8&255)*(1-t)+(b>>8&255)*t,(a>>16&255)*(1-t)+(b>>16&255)*t);
const hex=s=>rgb(parseInt(s.slice(0,2),16),parseInt(s.slice(2,4),16),parseInt(s.slice(4),16));
const palette=s=>s.split(" ").map(hex);
const shade=hex("15192f"), cream=hex("ffdf89");
const soil=palette("754630 a8633b c67a44 d58849 df9852 e6a059 efb366 f5c577 fdd38a");
const rock=palette("313646 495057 635f5d 81766b a3997c d8c496 e8d5a6");
const stone=palette("484252 73605c 9b8166 b49470 d0ad82 e2c591 f5dcab");
const water=palette("113747 144a52 1b6065 227378 38898a 55a493 85c7a0 a7dec0");
const gold=palette("342237 643038 993627 c74922 df6724 f2932b fcb836 ffe172");
const scarlet=palette("301935 562135 842434 b63829 cc4a27 ed6729 f58a31 ffc042");
const fruit=palette("401b24 9f2526 e63723 ff6631 ffe28b");
const trunk=palette("25192b 4f2630 703626 8c4930 bf6836 dc9145 f4b65f");
const autumn=palette("132d32 1f4338 3a5930 557127 778832 929737 a8aa40 b9bc4e cdc85a");
const summer=palette("102c35 16453d 266048 387945 589341 73a537 98bf46 bbd14c d8d859");
const fern=palette("133f39 286244 497d39 629d3b 9abb38 e0d753");
const meadow=palette("112f38 15463c 245c40 3c7543 568440 799840 95ae45 bdc34c d9cd52");
const colors=palette("f3eeb2 f9cb48 f19a35 fff9d6 e8a3bf b7a4ff ef6035");
function bake(key,area,journal=false){
  const [W,H]=area.size;
  const orchard=key==="orchard_row", town=key==="village_bellhollow", camp=key==="bandit_camp";
  const stage=journal?[]:placements(key);
  const baked=journal?[]:(contacts[key]=[]);
  let seed=orchard?113:town?739:883;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const int=(a,b)=>floor(rand()*(b-a+1))+a;
  const pick=a=>a[int(0,a.length-1)];
  const noiseData=Float32Array.from({length:256*256},()=>rand()*2-1);
  function noise(x,y,s){
    x/=s;y/=s;
    const a=floor(x),b=floor(y),u=x-a,v=y-b;
    const p=(b&255)*256,q=((b+1)&255)*256,l=a&255,r=(a+1)&255;
    return (noiseData[p+l]*(1-u)+noiseData[p+r]*u)*(1-v)+(noiseData[q+l]*(1-u)+noiseData[q+r]*u)*v;
  }
  const pixels=new Uint32Array(W*H),mask=new Uint32Array(W*H);
  const road=new Float32Array(W*H).fill(-500),verge=new Float32Array(W*H).fill(-500);
  const open=new Float32Array(W*H).fill(-500);
  const queue=[];
  function region(x,y,a,b,f){
    const x1=min(W,ceil(x+a)+1),y1=min(H,ceil(y+b)+1);
    for(let j=max(0,floor(y-b));j<y1;j++) for(let i=max(0,floor(x-a));i<x1;i++)f(i,j,j*W+i,i-x,j-y);
  }
  function dot(x,y,col){if(x>=0&&x<W&&y>=0&&y<H)pixels[y*W+x]=col;}
  function oval(x,y,w,h,c){
    x=round(x);y=round(y);
    for(let j=-h;j<=h;j++){
      const a=round(w*sqrt(1-(j/(h||1))**2));
      for(let i=-a;i<=a;i++)dot(x+i,y+j,c);
    }
  }
  function mark(x,y,width,height,walk=0){
    region(x,y,width,height,(u,v,n)=>{mask[n]=mask[n]&0xffffff00|walk;});
  }
  function path(points){
    const r=points[0];
    for(let i=1;i<points.length-2;i+=2){
      const x=points[i],y=points[i+1],dx=points[i+2]-x,dy=points[i+3]-y,len=dx*dx+dy*dy;
      region(x+dx*.5,y+dy*.5,abs(dx)*.5+r+154,abs(dy)*.5+r+154,(u,v,n)=>{
        const t=clamp(((u-x)*dx+(v-y)*dy)/len),d=hypot(u-x-dx*t,v-y-dy*t);
        road[n]=max(road[n],r*.66-d);
        verge[n]=max(verge[n],r+14-d);
        open[n]=max(open[n],r+69-d);
      });
    }
  }
  function clearing(x,y,a,b,lawn=0){
    region(x,y,a+158,b+158,(u,v,n,dx,dy)=>{
      const d=(1-hypot(dx/a,dy/b))*min(a,b);
      open[n]=max(open[n],d+38); verge[n]=max(verge[n],d-9);
      if(!lawn) road[n]=max(road[n],d-46);
    });
  }
  const court=town?courtRoads(area.roads):null;
  // Paint the ford bed before the stones. Adjusting a step on those stones
  // must not change the seeded scatter on either bank.
  const bed=area.ford_bed;
  const crossings=bed && area.roads.filter(line=>
    [0,1,2,-2,-1].every(i=>line.at(i)===bed.at(i)));
  if(bed && crossings.length!==1)throw Error("Ford bed must match one crossing in width and endpoints");
  for(const line of area.roads){
    if(line===crossings?.[0]){path(bed);continue;}
    // Leave the original road bed under the later masonry. The scatter
    // generator samples this layer before the paved approaches go down.
    if(line===court?.cart)continue;
    path(line===court?.west?line.slice(0,9).concat(line.slice(-2)):line);
  }
  if(orchard){
    clearing(804,1405,618,353,1);clearing(506,859,153,131,1);
    clearing(3108,457,282,163,1);clearing(2000,1097,125,100,1);
  }else if(town){
    clearing(1210,2159,1015,641,1);clearing(1140,2254,327,229);
    clearing(1276,1687,260,111);clearing(1785,2335,208,134);
    clearing(563,2100,195,147,1);
    clearing(1990,1684,409,177,1);clearing(2540,1872,332,223,1);
    clearing(2585,2382,469,477,1);clearing(1298,3130,1120,435,1);
    clearing(637,3148,319,252,1);clearing(1780,2996,230,96);
    clearing(824,2834,206,109,1);clearing(1934,2734,165,156,1);
    clearing(898,844,655,693,1);clearing(750,518,498,324,1);
    clearing(1113,366,319,265,1);clearing(1251,1024,362,374,1);
    clearing(1870,1161,244,206,1);clearing(2280,750,297,257,1);
    clearing(2174,424,283,146,1);clearing(2980,1024,175,198,1);
    clearing(624,2952,234,203,1);
    clearing(2039,543,235,196,1);clearing(1993,854,225,145,1);
    clearing(1435,1873,171,111,1);clearing(1308,1410,153,93,1);
    clearing(1177,1957,148,93);clearing(1320,760,158,142,1);
  }else{
    // Keep the inner lanes traversable up to the palisade. Leave the
    // surrounding woodland dense, including the stepped corners.
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const n=y*W+x;
      const dx=min(x-(y<386?474:y>1255?488:289),(y<379?1972:y>1281?1994:2126)-x);
      const dy=min(y-(x<1214?176:196),(x<1190?1436:1486)-y);
      const gap=min(dx,dy);
      open[n]=max(open[n],gap+59);
      if(gap>=0)verge[n]=max(verge[n],gap+1);
    }
    clearing(1183,842,360,217);clearing(1624,425,286,194);
    clearing(417,905,143,126);clearing(960,629,165,110);
    for(const [x,y] of [[679,507],[866,1311],[1650,1158],[1906,782],[812,297],[548,834]]) clearing(x,y,175,117,1);
  }
  // The ford narrows at the stones. The millstream crosses only the west lane.
  function river(y){
    if(orchard)return 2178+96*sin((y-1000)*.005)+53*sin((y-1000)*.011)+19*sin((y-1000)*.019);
    if(town)return 324+23*sin((y-2219)*.008)+14*sin((y-1344)*.018)-144*clamp((1550-y)/510);
    return 1750+sin(y*.012)*72+(y-1490)*.26;
  }
  function channel(y){return orchard?93+sin(y*.022)*8:town?47+6*sin((y-1344)*.017)+125*clamp((y-2804)/210):70;}
  // Preserve the natural shore even after the crossing and quays are laid.
  const bankEdge=new Uint8Array(W*H);
  const grass=town?summer:camp?meadow:autumn;
  for(let y=0;y<H;y++){
    const ry=river(y),rw=channel(y);
    for(let x=0;x<W;x++){
      const n=y*W+x, broad=noise(x,y,121), grain=noise(x,y,4),tuft=noise(x,y*1.37,19);
      const r=road[n]+broad*7+grain*3+tuft*7;
      const edge=open[n]+tuft*14+grain*7;
      const scatter=noise(x,y,38);
      const tone=.54+broad*.13+grain*.09+tuft*.155+scatter*.12+rand()*.082;
      let color=grass[floor(clamp(tone)*8)];
      let walk=verge[n]>0, ground=0,green=143;
      if(r>-7){
        const t=.52+.09*grain+.06*broad+.04*tuft+.10*scatter+.10*rand();
        const dirt=soil[floor(clamp(t)*8)];
        color=mix(color,dirt,clamp((r+7)*.108));green=0;
        if(town && r>2 && y>1510 && y<2884+tuft*18 && (x<2320 || y<2254)){
          const row=floor(y/10),u=(x+(row%2)*10)%20,v=y%10;
          const p=noise(x-u,y-v,3);
          const l=clamp(.33+.29*p+.11*grain+(u>1&&v>1?.19:0)+(v==2?.13:0));
          color=mix(color,stone[round(l*6)],clamp(.3+.2*scatter+.38*(r/24)));
          // Stray moss in shaded mortar, warm worn corners on the cart track.
          if(u<2 || v<2){
            const moss=clamp(.44-r*.016+tuft*.32+scatter*.42+noise(x,y,4)*.38);
            color=mix(color,summer[3],moss*.92);
          }else if(v===2||u===2)color=light(color,1.09);
        }
      }
      if(edge<10)color=mix(shade,color,.16+.84*clamp((edge+116)/126));
      color=light(color,.91+.09*scatter+.09*broad+.055*rand());
      const bank=abs(x-ry)-rw+tuft*7+grain*2;
      if(bank<14 && (!camp || y>1490))bankEdge[n]=1;
      if(bank<30 && (!camp || y>1490)){
        if(bank<0){
          const ripples=noise(x,y*5,24);
          const depth=clamp(.16+.39*clamp((bank+60)/60)+.12*tuft+.16*ripples+.08*grain);
          color=water[floor(depth*7)];
          if(bank>-3 || (ripples>.64 && grain>.2))color=mix(color,hex("c7e8bd"),.45);
          ground=255;walk=false;green=0;
        }else if(bank<14){
          color=rock[round(5*clamp(.4+tuft*.26+grain*.16))];walk=false;green=0;
        }else color=mix(color,grass[3],(30-bank)/25);
      }
      pixels[n]=color;mask[n]=rgb(walk?255:0,ground,green);
    }
  }
  // Pixel clusters, ruts, seed heads and light on the rims of stones.
  function pebble(x,y,w,h,ramp=rock){
    const tone=int(1,3);
    oval(x+1,y+1,w,h,light(ramp[tone],.61));oval(x,y,w,h,ramp[tone]);
    oval(x-1,y-1,max(1,w-1),max(1,h-1),ramp[tone+1]);
    oval(x-w*.29,y-h*.61,max(1,round(w*.52)),max(0,round(h*.19)),ramp[tone+2]);
  }
  for(let i=0;i<W*H/36;i++){
    const x=int(3,W-5),y=int(9,H-4),n=y*W+x;
    if((mask[n]>>8&255)===255 || open[n]<-125)continue;
    if(road[n]>0){
      if(rand()<.3)oval(x,y,int(1,4),0,light(pixels[n],rand()<.45?.79:1.21));
      if(rand()<.009)pebble(x,y,int(2,4),1,stone);
      continue;
    }
    const z=int(1,4),s=int(2,5);
    for(let k=-1;k<=1;k++){
      const len=int(2,s+1);
      if(road[n]>-5 || bankEdge[n])continue;
      for(let j=0;j<len;j++)dot(x+round(k*(j*.48+1)),y-j,grass[z+(j==len-1?2:0)]);
    }
    if(rand()<(town?.032:.057) && road[n]<-12){
      const flower=pick(colors);
      for(let j=0;j<int(2,6);j++){
        const a=x+int(-14,14),b=y+int(-6,6);
        if(!dryVerge(a,b,4,4))continue;
        oval(a,b,2,1,grass[2]);oval(a,b-2,2,1,flower);oval(a,b-2,1,2,flower);dot(a,b-2,hex("ef9630"));
      }
    }
  }
  function crossing(){
    if(orchard){
      // Include the river banks in the boot mask. The stones deliberately
      // overlap at their rims so a short diagonal step still lands on rock.
      const flat=(x,y,w,h,k)=>{
        // Sheared slate plates, dark wet sides, chips and a pale spray line.
        for(let row=4;row>=0;row--){
          region(x,y+row,w+5,h+4,(a,b,n,dx,dy)=>{
            const edge=1-(abs((dx+dy*.24)/w)**2.6+abs(dy/h)**2.1)+noise(a,b-row,6)*.19;
            if(edge<0)return;
            const tint=.81+noise(a,b-row,5)*.07+noise(a,b-row,11)*.13-dy*.011;
            pixels[n]=row>0?rock[row==4?0:1]:edge<.15?rock[dy<0?5:2]:light(rock[k],tint);
            mask[n]=rgb(255,0,0);
          });
        }
      };
      for(let i=0;i<9;i++){
        const x=2073+i*28,y=round(1028-i*9.4);
        for(const sign of [-1,1]){
          const u=x+round(sin(i*4.2)*8),v=y+sign*(26+round(cos(i)*4));
          flat(u,v,9+i%5,6+i%3,3+i%2);
          oval(u+4,v+11,5,0,water[6]);
        }
        flat(x,y+round(sin(i*2.3)*3),18+i%4,13+i%5,i%3==1?5:4);
      }
    }else if(town){
      for(let x=234;x<412;x+=11){
        const t=int(2,4);
        region(x,2228,5,48,(a,b,n,dx,dy)=>{
          pixels[n]=abs(dy)>45?trunk[1]:dx===-5?trunk[1]:dx===-4?trunk[5]:light(trunk[t],.88+rand()*.18);
          mask[n]=rgb(abs(dy)<39?255:0,0,0);
        });
      }
      for(const y of [2183,2271])fence(224,418,y,42);
    }
  }
  function fence(x1,x2,y,step=54){
    if(!journal)stage.push(["rail",(x1+x2)/2,y,x2-x1,step]);
    if(journal)for(let x=x1;x<x2;x++){
      for(const offset of [10,24])for(let j=0;j<6;j++){
        dot(x,y-offset+j,trunk[j==0?5:j==5?1:3]);
      }
      if((x-x1)%step<8)for(let j=0;j<35;j++)dot(x,y-j,trunk[j>31?5:2+(x-x1)%step%3]);
    }
    mark((x1+x2)/2,y-2,(x2-x1)/2+5,6);
  }
  for(let y=10;y<H;y+=int(4,12)){
    if(camp && y<1495)continue;
    const ry=river(y),rw=channel(y);
    for(const sign of [-1,1]){
      const x=round(ry+sign*(rw+int(-2,15)));
      pebble(x,y,int(4,13),int(3,7));
    }
  }
  crossing();
  // Objects are ordered by the boot line. G stores height to the front
  // of the object (1..177); 255 is reserved for moving water. B marks leaves.
  function prop(id,x,y,size=1,foot=.78,depth=.26,tone=null,mirror=false,order=y){
    const source=pieces[id];if(!source)throw Error(id);
    const w=round(source.w*size),h=round(source.h*size);
    const tree=id.startsWith("crown"),leafy=tree||id==="tree-bright-oak";
    const pivot=tree?round(h*.865):h;
    const left=round(x-w*.5),top=y-pivot;
    if(foot>0)mark(x,y-h*depth*.43,w*foot*.5+7,h*depth*.5+5);
    const timber=id.startsWith("palisade-");
    const model=["wooden-bench","lantern-post","oak-barrel","shipping-crate"].includes(id);
    if(model&&!journal){
      stage.push([id,x,y,w,h]);
      if(id==="wooden-bench")mark(x,y-5,34,10);
      return;
    }
    if(!journal&&(leafy||timber)){
      const tint=[null,conifer,gold,scarlet,seasoned,soot].indexOf(tone);
      const card=cutout(id+"."+tint,source.w,source.h,(ix,iy)=>{
        if(id==="tree-bright-oak" && ix>83)return 0;
        const c=source.pixels[iy*source.w+ix],r=c&255,g=c>>8&255,b=c>>16&255;
        if((c>>>24)<126)return 0;
        if(leafy&&tone&&g>r*1.02&&g>b*.89)return tone[min(7,floor((g*.71+r*.29)/29))];
        return timber&&tone?tone(c):c;
      });
      stage.push([card,x,y,w,h,pivot,mirror]);
      // Keep the random stream aligned with the journal painting.
      if(id==="tree-bright-oak"&&orchard)queue.push([order,()=>{for(let i=0;i<36;i++)rand();}]);
      return;
    }
    baked.push([id,x,y,w*foot*.5,h*depth]);
    queue.push([order,()=>{
      if(foot>0||leafy){
        const a=max(10,w*(leafy?.37:foot*.59)),b=max(5,h*depth*.41);
        const offset=leafy?0:round(h*.058);
        region(x-4,y-offset,a,b,(u,v,n,dx,dy)=>{
          const d=dx*dx/a/a+dy*dy/b/b;
          if(d<1)pixels[n]=mix(pixels[n],shade,.1+.4*(1-d));
        });
        // Cast the roof and eaves down the lane. Omit the shadow baked
        // into the canopy cels and keep the penumbra off open water.
        if(!leafy && w>50){
          region(x-w*.06,y-offset+4,w*.65,h*.23,(u,v,n)=>{
            const rise=(v-y+offset)*3.4;
            const sx=floor((u-left+rise*.47)*source.w/w),sy=floor((pivot-rise-1)*source.h/h);
            if(sy>=0&&sy<source.h&&sx>=0&&sx<source.w&&(source.pixels[sy*source.w+sx]>>>24)>125)
              pixels[n]=mix(pixels[n],shade,.23);
          });
        }
      }
      for(let j=max(0,-top);j<min(h,H-top);j++)for(let i=max(0,-left);i<min(w,W-left);i++){
        const ix=floor((mirror?w-i-1:i)*source.w/w);
        if(id==="tree-bright-oak" && ix>83)continue;
        const c=source.pixels[floor(j*source.h/h)*source.w+ix];
        const a=c>>>24;
        if(a<16)continue;
        let color=c;
        if(tone){
          const r=c&255,g=c>>8&255,b=c>>16&255;
          if(leafy && g>r*1.02 && g>b*.89){
            color=tone[min(7,floor((g*.71+r*.29)/29))];
          }else if(!leafy)color=tone(c);
        }
        const n=(j+top)*W+i+left;
        pixels[n]=a===255?color:mix(pixels[n],color,a/255);
        if(a>144)mask[n]=rgb(mask[n]&255,min(177,max(1,pivot-j)),leafy&&j<pivot*.84?232:0);
      }
      if(id==="tree-bright-oak" && orchard){
        for(let i=0;i<18;i++){
          const a=int(-round(.30*w),round(.30*w)),b=int(-round(.2*h),round(.24*h));
          if(abs(a)+abs(b)>.41*w)continue;
          const u=x+a,v=top+round(h*.39)+b;
          oval(u,v,4,4,fruit[0]);oval(u,v-1,3,3,fruit[1]);oval(u-1,v-2,2,2,fruit[2]);
          dot(u-1,v-3,fruit[4]);dot(u,v-5,trunk[0]);oval(u+2,v-6,2,1,fern[5]);
        }
      }
    }]);
  }
  // Dense distant forest and small, broken groups along the near verge.
  let seasoned,soot;
  const conifer=palette("101d31 122c37 16433e 235e48 338053 56a150 92be49 c8d051");
  for(let y=6;y<H+170;y+=46){
    for(let x=-50;x<W+80;x+=int(57,97)){
      let u=x+int(-23,23),v=y+int(-21,21);
      const n=max(0,min(H-1,v))*W+max(0,min(W-1,u));
      const d=open[n];
      if(d>6 || (d>-41 && rand()<.57))continue;
      if((!camp||v>1480)&&abs(u-river(v))<channel(v)+34)continue;
      const autumnTree=orchard?rand()<.71:rand()<(town?.27:.39);
      const tone=autumnTree?(rand()<.6?gold:scarlet):rand()<.6?conifer:null;
      const size=(d<-55?int(91,134):int(70,98))*.01;
      prop("crown"+int(0,8),u,v,size,.16,.06,tone,rand()<.5);
    }
  }
  // Groundcover at the edge of the woods. Cut sprays from the same source
  // crowns so the hedgerows and the canopy share a pixel scale.
  // Include the whole projected clump, wind allowance, and a margin
  // on the shore. Centre-only tests let a hedge straddle a winding bank.
  const margins=[];
  function dryVerge(x,y,w,h){
    const left=floor(x-w/2)-3,right=ceil(x+w/2)+3,top=y-h-3;
    if(top<0 || left<0 || right>=W || y+4>=H)return false;
    for(let b=top;b<=y+4;b++) for(let n=b*W+left;n<=b*W+right;n++){
      if(bankEdge[n] || road[n]>-3)return false;
    }
    return true;
  }
  function scrub(x,y,w,autumnBush=false,scattered=false){
    const id="crown"+int(0,8);
    const src=pieces[id];
    const tone=autumnBush?gold:fern;
    if(!dryVerge(x,y,w,ceil(w*.5)))return;
    if(scattered){
      // Retain groups but leave breathing room between their centres.
      if(margins.some(([a,b,d])=>abs(a-x)<(w+d)*.27 && abs(b-y)<(w+d)*.14))return;
      margins.push([x,y,w]);
    }
    if(!journal){
      const card=cutout("hedge-"+id+(autumnBush?"-gold":""),80,40,(i,j)=>{
        const dx=i-40,dy=j-39;
        if((dx/80)**2*3.9+(dy/80+.19)**2*12>1+sin(i*.89)*.12)return 0;
        const c=src.pixels[(84+dy)*224+112+dx];
        if((c>>>24)<125)return 0;
        return light(tone[round(clamp((c>>8&255)/232-dy/80*.24)*(tone.length-1))],.78-dy/80*.58);
      });
      stage.push([card,x,y,w,round(w*.5),round(w*.5),false]);
      return;
    }
    queue.push([y,()=>{
      for(let j=-round(.48*w);j<=0;j++){
        for(let i=-floor(w*.5);i<floor(w*.5);i++){
          if(x+i<0||x+i>=W||y+j<0||y+j>=H)continue;
          const t=i/w,s=(j+w*.19)/w;
          if(t*t*3.9+s*s*12>1+sin(i*.89)*.12)continue;
          const c=src.pixels[(84+j)*224+112+i];
          if((c>>>24)<125)continue;
          const n=(y+j)*W+x+i;
          const value=clamp((c>>8&255)/232-j/w*.24);
          pixels[n]=light(tone[round(value*(tone.length-1))],.78-j/w*.58);
          mask[n]=rgb(mask[n]&255,1-j,199);
        }
      }
    }]);
  }
  for(let i=0;i<W*H/1330;i++){
    const x=int(40,W-41),y=int(35,H-1),n=y*W+x;
    if(verge[n]>-19 || open[n]<-95 || (mask[n]>>8&255)===255)continue;
    if(rand()<.12){
      const size=int(43,81)*.01;
      const rubble=pieces["stone-rubble-cone"];
      if(dryVerge(x,y,ceil(rubble.w*size),ceil(rubble.h*size)))
        prop("stone-rubble-cone",x,y,size,.5,.16);
    }else scrub(x,y,int(37,90),rand()<.21,true);
  }
  function house(name,x,y,z=2){prop("new-"+name,x,y,z,.88,.42);}
  function lantern(x,y){prop("lantern-post",x,y,1.7,.32,.11);}
  function box(x,y,type="shipping-crate"){prop(type,x,y,1.65,.82,.5);}
  function pile(x,y){
    box(x-22,y,"oak-barrel");box(x+13,y+4);box(x-4,y+18,"grain-sack");
  }
  function tree(x,y,n,tone=null,s=1){prop("crown"+n,x,y,s,.16,.07,tone);}
  function sign(x,y){
    if(!journal){stage.push(["sign",x,y]);mark(x,y,9,7);return;}
    for(let a=-4;a<=4;a++)for(let b=0;b<54;b++)dot(x+a,y-b,trunk[a==-3?5:a>0?2:3]);
    for(let a=-29;a<=29;a++)for(let b=-8;b<=8;b++){
      if(a+abs(b)>29||a<-29)continue;
      dot(x+a,y-40+b,trunk[abs(b)==8||a==-29?0:b==-7?5:b>0?2:3]);
    }
    for(let a=-10;a<9;a++)for(let b=-1;b<=1;b++)dot(x+a,y-40+b,cream);
    for(let a=0;a<6;a++)for(let b=0;b<=1;b++){
      dot(x+5+a,y-45+a+b,cream);dot(x+5+a,y-35-a-b,cream);
    }
    mark(x,y,8,7);
  }
  if(orchard){
    // The fruit rows and the working side of the orchard.
    for(const y of [1193,1423,1668]){
      for(let x=585;x<=1275;x+=122){
        if((y===1423 && x>695)||road[y*W+x]>-56||hypot(x-711,y-1495)<124||hypot(x-1140,y-1390)<89)continue;
        prop("tree-bright-oak",x,y,1.14,.2,.11);
      }
    }
    for(const [x,y] of [[530,1470],[849,1395],[942,1379],[673,1636],[1190,1330]])prop("tree-bright-oak",x,y,1.14,.22,.13);
    house("south-workshop",1070,1217,1.62);
    prop("market-handcart",1107,1354,1.83);box(1206,1387,"produce-crate");box(1199,1361,"produce-crate");
    prop("loose-hay-pile",917,1193,1.4);
    prop("wooden-bench",770,1421,1.55);
    prop("produce-crate",821,1436,1.06);
    prop("field-scarecrow",1308,1514,1.8);
    fence(320,561,1547);fence(837,1057,1513);
    for(let x=382;x<469;x+=27)scrub(x,1332,68);
    for(let x=468;x<682;x+=22)scrub(x,1246,61);
    for(let x=131;x<289;x+=24)scrub(x,1032,63,true);
    fence(120,298,1031);fence(406,691,1031);
    fence(238,435,879);fence(562,840,879);
    prop("stump-wood",452,889,.93);prop("stump-wood",558,884,.96);
    tree(651,895,5,gold);tree(376,839,2,scarlet);tree(223,1244,4,gold);
    tree(924,907,2,gold);tree(1044,610,0);tree(1285,809,5,scarlet);
    for(let x=1217;x<1684;x+=32){
      const y=round(712+(x-1217)*.52+48*sin(x*.012));
      if(verge[y*W+x]<-15)scrub(x,y,72,true);
    }
    sign(1481,448);prop("cart-empty",1560,455,1.02);
    sign(1921,1027);
    tree(1913,1178,4,scarlet);tree(2400,844,0,gold,1.15);
    for(let i=0;i<90;i++){
      const y=int(880,992),x=round(river(y)+channel(y)+int(22,44));
      if(road[y*W+x]>-20)continue;
      const clear=dryVerge(x,y,8,28);
      for(let j=0;j<int(15,29);j++)if(clear)dot(x+round(sin(j*.1)*4),y-j,fern[2+(i%4)]);
    }
    prop("wall-ruin-moss-left",2558,462,1.36);
    prop("stone-rubble-cone",2477,490,.8);
    tree(2744,827,6,scarlet);tree(2980,705,5,gold);
    prop("fallen-oak",3190,385,1.52,.84,.24);
    prop("stump-wood",3026,419,1.4);
    tree(3421,529,4);tree(3317,314,2,gold);
    sign(3583,274);
  }
  function bunting(x,y,end,drop){
    queue.push([y+75,()=>{
      const line=(u)=>y+round(drop*sin(Math.PI*(u-x)/(end-x)));
      for(let u=x;u<=end;u++){
        dot(u,line(u),trunk[1]);
        dot(u,line(u)+1,trunk[4]);
      }
      const dyes=[hex("ba3731"),hex("e88029"),hex("eec34d"),hex("258381")];
      for(let i=x+17;i<end-9;i+=24){
        const c=dyes[floor((i-x)/24)%4];
        for(let j=0;j<19;j++)for(let a=-8+floor(j*.45);a<=8-floor(j*.45);a++){
          const v=line(i+a)+j+1,n=v*W+i+a;
          pixels[n]=light(c,j<2?1.39:a<0?.84:1.1);
          mask[n]=rgb(mask[n]&255,80-j,0);
        }
      }
    }]);
  }
  if(town){
    // A river hamlet grows eastwards from the mill and the old bell.
    for(const [name,x,y,z] of buildings){
      const id=source(name);
      if(journal){
        prop(id,x,y,z,.88,.42);
        continue;
      }
      const [left,right,depth]=foundation(name);
      const mid=x+((left+right)-pieces[id].w)*z*.5;
      const half=(right-left)*z*.5, back=depth*z*.32;
      baked.push(["building-"+name,mid,y,half,back*2]);
      mark(mid,y-back,half+8,back+7);
      if(name==="west-watermill")mark(x-58*z,y-10*z,21*z,13*z);
      // Contact darkening at the stone sill. Godot projects the longer
      // changing shadow independently of this patch of worn ground.
      region(mid,y-back,half+18,back+17,(u,v,n,dx,dy)=>{
        const k=hypot(max(0,abs(dx)-half),max(0,abs(dy)-back));
        pixels[n]=mix(pixels[n],shade,.53*clamp(1-k/17)**2);
      });
    }
    prop("smith-anvil",1883,2338,1.65);
    prop("herb-drying-rack",696,2023,1.5);prop("herb-stall",427,2040,1.51);
    prop("market-windlass",1215,2297,1.62,.67,.29);
    // The market bays flank the well and the stair approach.
    prop("produce-cart",873,2156,1.62);
    prop("tavern-table",2010,1994,1.68);
    prop("market-handcart",755,2609,1.69);
    prop("mill-cart-mended",450,2466,1.72);
    // Keep the empty cart beside the shed, clear of the new path.
    prop("cart-empty",974,2808,.91);pile(1084,2802);
    pile(727,2411);pile(1885,2498);box(1436,2166,"produce-crate");
    box(1187,2460,"produce-crate");
    for(const [x,y] of [[1052,2652],[1306,2659],[1277,1944],[1899,2293],[1613,1961],[729,1993],[629,2310],[1948,1976]])lantern(x,y);
    for(const [x,y] of [[758,1649],[870,1743],[1418,2427],[1894,2150],[1718,1979],[1899,1983],[660,2319],[795,2007]])prop("stone-planter",x,y,1.41);
    for(const [x,y] of [[173,2172],[446,2592],[1199,2338],[2218,2109],[2252,2525],[875,1723]])sign(x,y);
    for(const [x,y] of [[795,2113],[521,1732],[1404,1771],[1542,1957],[936,2038],[787,2499],[1410,2515],[2101,2368],[1924,2386],[2087,2724],[1338,2830],[795,2776],[657,2273],[944,2351],[1539,2302]]) {
      if(verge[y*W+x]<40)tree(x,y,int(0,8),rand()<.5?gold:null,.83);
    }
    for(const x of [1136,1315,1516]){
      prop("stump-wood",x,1613,1.21);
      queue.push([1613,()=>{
        for(let i=17;i>=0;i-=4)oval(x,1566,i,round(i*.95),[shade,cream,scarlet[4],cream,scarlet[4]][(17-i)/4]);
        dot(x,1566,shade);
      }]);
    }
    bunting(1693,1875,2087,35);
    for(const [x,y,n] of [[767,1941,5],[1459,1957,8],[1891,1744,5],[689,2289,2],[1513,2453,5],[933,1904,2],[1891,2666,5],[1024,2651,8]]){
      tree(x,y,n,n===5?gold:null,.73);
    }
    // Paired mortised oak posts and a sloping shingle cap over the arch.
    for(const x of [1080,1296])mark(x,2886,22,20);
    if(!journal)stage.push(["gate",1188,2886]);
    if(journal)queue.push([2886,()=>{
      function timber(x,y,w,h,vertical=false){
        region(x,y,w,h,(a,b,n,dx,dy)=>{
          const i=vertical?dx:dy;
          const j=vertical?dy:dx;
          const seam=(i+40)%9;
          const edge=abs(dx)===w||abs(dy)===h;
          const c=edge?0:seam===0?1:seam===1?5:round(3+noise(i*6,j,14)+noise(i,j,4)*.55);
          pixels[n]=trunk[c];
          mask[n]=rgb(mask[n]&255,clamp((2886-b)/177)*177,0);
        });
      }
      for(const x of [1080,1296]){
        timber(x,2815,14,72,true);
        for(const y of [2776,2844,2877]){
          timber(x,y,17,5);
          for(const a of [x-11,x+11]){oval(a,y,2,2,shade);dot(a-1,y-1,cream);}
        }
        const side=x<1188?1:-1;
        for(let y=0;y<42;y++)timber(x+side*y,2805-y,5,4);
        for(let y=0;y<5;y++)timber(x,2753+y*3,27-y*2,2);
      }
      timber(1188,2758,133,10);
      for(let y=0;y<21;y++){
        const half=126+round(y*.86);
        for(let x=1188-half;x<1189+half;x++){
          const n=(2729+y)*W+x;
          const seam=(x+floor(y/7)*5)%11;
          pixels[n]=rock[y%7===6||seam===0?0:y%7===0?4:seam<3?3:2];
          mask[n]=rgb(mask[n]&255,157-y,0);
        }
      }
      for(let y=0;y<39;y++){
        const half=y<24?15:39-y;
        for(let x=-half;x<=half;x++){
          const tip=abs(x)===half||y===0;
          dot(1188+x,2749+y,tip?cream:scarlet[3+(x>0?1:0)]);
        }
      }
      oval(1188,2764,7,8,cream);oval(1188,2770,10,1,cream);oval(1188,2773,2,2,cream);
    }]);
    // Pier tops and the shoe mask share their exact bounds. Keep the river
    // flowing below the 3D decks. Only the journal needs flat timber ink.
    const north=[241,316,389,451], south=[319,385,451];
    for(const [x1,x2,y1,y2,bents] of [[445,660,3036,3302,[]],[234,444,3064,3146,north],[312,444,3206,3263,south]]){
      if(!journal)stage.push(["pier",(x1+x2+1)/2,(y1+y2+1)/2,x2-x1+1,y2-y1+1,bents]);
      for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
        const wide=x2-x1>y2-y1,u=wide?x:y,v=wide?y:x,n=y*W+x;
        mask[n]=rgb(255,(mask[n]>>8)&255,0);
        if(!journal)continue;
        const board=(u+3)%13;
        const edge=y===y2||x===x1;
        const grain=noise(u*1.8,v*.17,3)+noise(u*4,v*.31,6)*.34;
        const stud=(board===3||board===10)&&(v===(wide?y1:x1)+6||v===(wide?y2:x2)-6);
        const seam=(v+floor(u/13)*91)%153;
        pixels[n]=edge||!board||stud||!seam?trunk[0]:board==1?trunk[5]:
          light(stone[3],.75+.19*noise(floor(u/13),v*.12,2)+.10*noise(x,y,4)+.1*grain+(seam===1?.22:0));
      }
    }
    // Bents flank both jetties. Keep the open side at the foot of the stairs.
    for(const [xs,ys] of [
      [north,[3069,3141]],[south,[3211,3258]],
      [[451],[3041]],[[451,654],[3297]]
    ])for(const x of xs)for(const y of ys){
      stage.push(["bollard",x,y,x<445?36:10]);
      mark(x,y,7,5);
      if(journal){oval(x,y,7,5,trunk[1]);oval(x,y-4,6,4,trunk[4]);}
    }
    stage.push(["mooring",346,3069,north],["skiff",253,3210,.79,-.16],["skiff",348,3323,1,.06]);
    pile(564,3229);pile(626,3150);lantern(541,3141);lantern(516,3316);
    stage.push(["bay",1675,3035],["grey",1869,3029],["hitch",1904,3063]);
    mark(1675,3027,38,15);mark(1869,3021,38,15);mark(1904,3059,80,6);
    fence(1566,1710,3059);
    pile(1568,2953);pile(2017,3217);pile(853,2927);sign(1148,3057);
    stage.push(["inn",2194,1987],["shield",1830,1641],["shield",2086,1641]);
    for(const x of [1830,2086,2194])mark(x,x===2194?1987:1641,9,7);
    for(const [x,y] of [[1810,1724],[2085,1747]])prop("rack-spears",x,y,1.25);
    stage.push(["gate",2894,2244]);
    for(const x of [2786,3002])mark(x,2244,22,20);
    for(const [x,y] of [[2424,2282],[2582,2514],[2398,2093],[2677,1923],[2598,2763]])pile(x,y);
    for(const [x,y] of [[2454,2336],[2656,2330],[2499,2495],[2133,1653],[2763,2242],[1144,2922],[1586,3074],[829,3269],[2030,3282]])lantern(x,y);
    // Rag Row was built on poorly drained ground. The low strip through the
    // back of the houses is patched with old floorboards and broken slate.
    region(2620,2404,332,242,(x,y,n,dx,dy)=>{
      const wet=clamp(1.3-hypot(dx/318,dy/225)+noise(x,y,52)*.27);
      const gravel=noise(x*1.2,y*2,4);
      pixels[n]=mix(pixels[n],light(stone[2],.63+gravel*.20+noise(x,y,17)*.18),wet*.86);
      if(gravel>.84) pixels[n]=mix(pixels[n],rock[4],wet*.7);
    });
    for(const [x,y] of [[2418,2395],[2559,2387],[2661,2412],[2788,2390]]){
      for(let j=0;j<4;j++){
        const u=x+8*j;
        const half=13+round(6*sin(u));
        region(u,y,3,half,(a,b,n,dx,dy)=>{
          pixels[n]=abs(dx)==3||abs(dy)==half?trunk[1]:light(stone[2],.8+.28*noise(a*3,b*.25,3));
          if(dx===0&&abs(dy)===half-2)pixels[n]=rock[0];
        });
      }
    }
    // Repair boards sit against walls. Keep both laundry poles off the thresholds.
    for(const [x,y] of [[2512,2355],[2784,2358]]){
      stage.push(["wash",x,y]);
      for(const side of [-68,68])mark(x+side,y,4,4);
    }
    stage.push(["patch",2543,2337],["patch",2655,2517],["patch",2771,2333],["patch",2481,2529],
      ["watch",1887,1622],["watch",2017,1622]);
    for(const [x,y] of [[2334,2282],[2638,2066],[2288,2778],[2218,2972],[827,2954],[714,3169],[1962,3081],[2120,3404],[827,3439],[2836,2699],[2832,1944],[1513,2940],[1130,3308]])
      tree(x,y,int(0,8),rand()<.4?gold:null,.74);
    sign(2324,2143);sign(718,3026);
    const ward={W,H,pieces,stage,journal,mark,pixels,mask,noise,region,light,mix,hex,rgb,
      rock,stone,summer,trunk,shade,dot,oval,river,channel,dryVerge,baked,fence,tree,scrub,prop,pile,box,lantern,sign};
    dressCourt(ward,court);
    highCountry(ward);
    dressWards(ward);
    const heights=relief(W,H,river,channel);
    hillside(ward,heights);
    // Reserve the trestles after grading. Stools are walk-up positions
    // just like the ends of the surrounding benches.
    for(const [x,y,seats] of area.supper_tables){
      mark(x,y,30,12);
      if(!journal)stage.push(["supper",x,y,seats]);
    }
    if(!journal)checkPlacement(area,stage);
    if(!journal)writeFileSync(join(dir,key+".height"),heights);
  }
  if(camp){
    // The stockade follows two stepped shoulders where the forest closes
    // on the old cart road. Side walls use a pair of stakes in perspective.
    seasoned=c=>mix(light(c,.94),hex("501f21"),.17);
    soot=c=>mix(light(c,.82),hex("1c1931"),.27);
    const crimson=c=>{
      const r=c&255,g=c>>8&255,b=c>>16&255;
      // Preserve the embroidery and dark doorway against the scarlet canvas.
      if(r>165 && g>r*.67 && b<g*.88)return rgb(r*1.16,g*1.06,b*.77);
      return rgb(r*1.14,g*.49,b*.70);
    };
    const cloth=c=>mix(c,hex("5c322a"),.13);
    function palisade(x1,x2,y,iron=false){
      const count=ceil((x2-x1)/91),span=(x2-x1)/count;
      for(let i=0;i<count;i++){
        const id=iron?"palisade-ironband-"+["a","c","b"][i%3]:"palisade-spiked-a";
        prop(id,round(x1+(i+.5)*span),y,(ceil(span)+3)/96,0,0,seasoned,i%2===0);
      }
      mark((x1+x2)/2,y-3,(x2-x1)/2+3,13);
    }
    function flank(x,y1,y2,iron=false){
      const id=iron?"palisade-ironband-a":"palisade-spiked-a";
      const src=pieces[id];
      const post=id+"-end";
      if(!pieces[post]){
        const pixels=new Uint32Array(24*src.h);
        for(let i=0;i<src.h;i++)pixels.set(src.pixels.subarray(i*src.w+12,i*src.w+36),24*i);
        pieces[post]={w:24,h:src.h,pixels};
      }
      for(let y=y1;y<=y2;y+=12){
        prop(post,x,y,int(93,102)*.01,0,0,soot);
        if((y-y1)%96===0)prop(post,x+7,y,1.07,0,0,seasoned);
      }
      mark(x,(y1+y2)/2,19,(y2-y1)/2+6);
    }
    function tower(x,y,type="braced-a"){
      prop("watchtower-"+type,x,y,1.07,.64,.21,seasoned);
    }
    function standard(x,y,wine=false){
      prop(wine?"banner-wine-eagle":"banner-black-eagle",x,y,1.07,.21,.10);
    }
    palisade(474,1214,176);flank(474,176,386);palisade(289,474,386);
    flank(289,386,938);flank(289,1117,1255);palisade(289,488,1255);
    flank(488,1255,1436);palisade(488,1190,1436);flank(1190,1436,1486);
    palisade(1190,1994,1486);flank(1994,1281,1486);palisade(1994,2126,1281);
    flank(2126,771,1281);flank(2126,379,592);palisade(1972,2126,379);
    flank(1972,196,379);palisade(1214,1972,196);flank(1214,176,196);
    for(const [x,y] of [[474,218],[487,1460],[1995,1498],[2126,1300],[1972,220]])tower(x,y);
    // Clear gates between the lookouts. Shields hang from the parapets.
    for(const [x,y,style] of [[289,939,"boarded-a"],[289,1154,"raised-ladder-a"],[2126,598,"braced-a"],[2126,812,"boarded-a"]]){
      tower(x,y,style);
      prop("shield-dark-eagle",x,y-115,.68,0,0,null,false,y+1);
    }
    for(const [x,y] of [[342,938],[334,1121],[2074,603],[2067,769],[561,312],[1910,1356]])standard(x,y);
    prop("barricade-cross-light",196,937,1);
    prop("barricade-cross-light",2188,784,.98);
    // The captain's court is entered from the south, between the pennants.
    flank(1326,196,611,true);flank(1916,196,611,true);
    palisade(1326,1546,611,true);palisade(1670,1916,611,true);
    for(const x of [1326,1916])tower(x,625,"boarded-a");
    for(const x of [1546,1670]){
      prop("pennant-maroon-long",x,614,1.32,.16,.12);
      prop("shield-dark-eagle",x-9,588,.65,0);
    }
    // Frayed gold-edged runner over the packed earth. Keep the weaving at
    // the native field pitch so that the reader can pick out the gate.
    region(1618,493,75,132,(x,y,n)=>{
      const u=x-round(1629-(y-382)*.085),a=abs(u);
      if(a>53 || y<382 || y>614+floor(noise(x,y,2)*4))return;
      const edge=a>=47||a==41;
      const diamond=abs((y-395)%56-28)+abs(u);
      let color=edge || (diamond>=25 && diamond<28 && y>=395) || (diamond<7 && y>=395)?hex("ffc065"):hex("9f2637");
      if(a>51||a==46||a==43)color=hex("502339");
      pixels[n]=mix(pixels[n],light(color,.78+.13*noise(x,y,4)+(y%3===0?.11:0)),.84);
    });
    prop("pavilion-gold-on-rust",1632,383,2.24,.80,.35,crimson);
    for(const x of [1497,1767])standard(x,376,true);
    prop("rack-swords-and-shield",1416,338,1.18);
    prop("camp-supply-stack",1833,331,1.04);
    prop("armor-stand-plate",1435,443,.92);
    prop("armor-stand-mail",1847,437,.90);
    prop("weapon-rack-long",1433,508,.92);
    prop("carters-ledger",1628,399,.92,.82,.38);
    prop("chest-gilt",1810,366,1.18);
    prop("chest-iron-large",1858,366,1.01);
    for(const x of [1531,1712])prop("brazier-lit",x,440,.69,.53,.3);
    prop("shield-round-reinforced",1468,495,.73,0);
    prop("axe-double",1843,492,.91,0);
    // Mess, training yard and sleeping lines. Canvas clusters leave a
    // boot-width verge on each side of the main paths.
    function fly(type,x,y,scale,mirror=false){
      prop("tent-"+type,x,y,scale,.80,.32,cloth,mirror);
    }
    fly("patched",690,464,1.9);
    fly("open-tan",848,1269,1.99);
    fly("large-russet",1660,1111,1.11);
    fly("ivory",1087,392,1.72,true);
    fly("roped",436,543,1.41);
    fly("leaning",619,746,1.34);
    fly("round-patched",892,437,1.83);
    fly("leather-square",1193,494,1.5);
    fly("storm",494,1097,1.66,true);
    fly("slit",720,1115,1.47);
    fly("round-green",591,1205,1.85);
    fly("angled-cream",898,1054,1.69,true);
    fly("sloped-rust",1099,1141,1.47);
    fly("patch-russet",1390,1176,1.48,true);
    fly("open-canvas",1862,1021,1.98);
    fly("vaulted",2002,925,1.48,true);
    fly("open",1153,1394,1.42);
    prop("carters-ledger",678,475,.72);
    prop("carters-ledger",1680,1134,.63);
    prop("campfire-cooking",1200,898,1.46,.84,.43);
    for(const [x,y] of [[1073,825],[1296,872],[1176,770],[1326,1029]])prop("wooden-bench",x,y,1.8);
    prop("cart-empty",715,1278,1.34);prop("cart-empty",1882,749,1.44);
    prop("mill-cart-broken",509,698,1.69);
    for(const [x,y] of [[782,247],[918,266],[473,459],[1752,1112],[1825,1121],[1978,682],[1877,1099],[958,1353],[533,771],[1408,1375]])pile(x,y);
    for(const [x,y] of [[351,1186],[600,881],[1020,792],[1336,841],[1844,703],[1585,1132],[967,438]])lantern(x,y);
    for(const [x,y] of [[574,981],[795,617],[1464,703],[1982,543],[1483,1363],[1037,1395],[355,1203],[1404,1032],[1965,1096]]){
      tree(x,y,int(0,8),pick([scarlet,null,gold,conifer]),.94);
    }
    for(const [x,y] of [[986,1049],[779,375],[705,1152],[1058,1327],[1931,1066],[1751,1282],[1034,334]]){
      prop(pick(["bedroll-green","bedroll-cream","bedroll-russet"]),x,y,1.18,.8,.55);
    }
    // Practice targets shield the cook from the firing line. Loose arms
    // lie flat. Upright racks, dummies and bundles have solid bases.
    for(const [id,x,y] of [["rack-polearms-and-shields",370,806],["sword-rack-basic",368,898],
      ["rack-spears",790,733],["rack-shields",1121,453],["spear-rack",1375,848],
      ["ranged-rack-shield",930,628],["bow-rack-low",824,763],["rack-swords-and-shield",1499,1120],
      ["weapon-rack-long",2024,996],["camp-supply-stack",1024,1174],["rack-shields",628,1367]]){
      prop(id,x,y,1.08,.80,.22);
    }
    for(const [x,y] of [[907,485],[944,488],[981,500]])prop("target-red-a",x,y,1.18);
    for(const [x,y] of [[351,681],[392,661]])prop("dummy-straw-a",x,y,1.34);
    for(const [id,x,y] of [["sword-steel-a",444,1009],["shield-round-wood",419,1008],["axe-double",502,800],
      ["spear-long-a",626,765],["arrows-quiver-tan",801,755],["bow-long",860,764],
      ["shield-round-reinforced",1007,1201],["sword-steel-a",969,1333],["crossbow-dark",952,640],
      ["shield-round-wood",1403,857],["axe-double",1067,864],["spear-long-a",1430,839],
      ["shield-round-wood",1274,1013],["sword-steel-a",1343,999],["bow-long",1874,1048],
      ["rope-coiled-wood",1949,712],["crossbow-dark",1813,1054],["log-pile",1144,887],
      ["wood-chopped",1120,899],["axe-double",1464,1139],["shield-dark-eagle",1734,1136]]){
      prop(id,x,y,id.startsWith("shield")?.68:.92,0);
    }
    // Quartermaster's benches and a second roll of canvas at the south wall.
    prop("table-wide",1745,1342,1.22,.8,.38);
    prop("crossbow-dark",1744,1301,.86,0,0,null,false,1343);
    prop("tent-round-green",1896,1339,1.98,.8,.30);
    prop("tent-leaning",916,1406,1.10,.81,.31);
    prop("chest-iron-large",1778,1360,1.19);
    prop("chest-iron-large",707,383,1.02);
    prop("rack-spears",1948,1133,1.04);
    prop("bedroll-russet",1030,1389,1.12,.8,.48);
    prop("bedroll-cream",1927,1370,1.10,.8,.48);
    sign(2182,588);
    for(const [x,y] of [[1305,870],[1144,981],[1003,934],[1290,929]])prop("stump-wood",x,y,.73);
    for(let i=0;i<10;i++){
      const a=i*2.4;
      const x=round(1200+cos(a)*(105+12*i)),y=round(870+sin(a)*(53+8*i));
      if(i%3===0)continue;
      oval(x,y,4,1,light(soil[2],.76));
    }
  }
  queue.sort((a,b)=>a[0]-b[0]);
  for(const [,draw] of queue)draw();
  const write=(suffix,array)=>writeFileSync(join(dir,key+suffix),Buffer.from(array.buffer));
  if(journal)write(".journal",pixels);
  else {write(".rgba",pixels);write(".mask",mask);}
  console.log(key,W,H,queue.length,"pieces");
}
for(const [key,area] of Object.entries(areas))if(area.size)bake(key,area);
if(audit)writeFileSync(join(dir,"contacts.json"),JSON.stringify(contacts));
for(const [key,area] of Object.entries(areas))if(area.size)bake(key,area,true);
exportScenery(dir,flues);
