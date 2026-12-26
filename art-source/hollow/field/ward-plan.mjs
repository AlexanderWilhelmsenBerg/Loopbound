// Placement plan in field pixels, north up. Items are registered at their heels.
// Leave the survey path intact even where the painter widens it into a plaza.
import {buildings} from "./joinery.mjs";
import {terraces} from "./terraces.mjs";

const {abs,sin,cos,round,floor,min,max,hypot,atan2,PI}=Math;
export const plots=[
  // x, y, columns, rows, back fence, front fence. Every ear has an earth margin.
  [412,785,3,3,true,true], [862,781,4,3,true,true],
  [1031,559,5,1,false,false], [1063,1185,5,1,true,true],
  [654,1188,3,1,true,true], [1126,1418,3,2,true,true]
];
const seats=[
  [1469,1889,"bell garden"],[2136,2095,"inn garden"],[617,3172,"landing"],
  [1945,889,"apple court"],[1302,743,"field overlook"]
];

// The conservative envelope includes the hand rests and the slight yaw of a seat.
// A blocked road should fail the offline bake even if a pathfinder can detour.
export function checkPlacement(area,stage){
  for(const [kind,x,y,length] of stage){
    // Reserve a 32 px centre approach at each front sill. Add half the
    // prop width, including side rails, instead of testing a single dot.
    const halfWidth=kind==="rail"?length*.5:kind.startsWith("booth-")?45:
      ({"lantern-post":10,sign:10,"shipping-crate":20,"oak-barrel":20,
        "wooden-bench":37,wheat:35,bollard:9})[kind];
    if(halfWidth!==undefined){
      for(const [house,a,b] of buildings){
        if(abs(x-a)<16+halfWidth&&y>=b-10&&y<b+60)
          throw Error(kind+" in the approach to "+house+" at "+[a,b]);
      }
    }
    if(kind==="wooden-bench"){
      for(const [width,...points] of area.roads){
        for(let i=0;i<points.length-2;i+=2){
          const [u,v,a,b]=points.slice(i,i+4);
          const length=hypot(a-u,b-v);
          for(let step=0;step<=length+1;step+=1){
            const t=length?min(1,step/length):0;
            const distance=hypot(max(0,abs(u+(a-u)*t-x)-37),max(0,abs(v+(b-v)*t-y+5)-15));
            if(distance<width*.66+10)throw Error("Seat in road at "+[x,y]);
          }
        }
      }
    }
    if(kind==="wheat"){
      for(const [model,u,v,span] of stage){
        if(model!=="rail"||abs(u-x)>span/2+42)continue;
        if(abs(v-y)<54)throw Error("Wheat too close to rail at "+[x,y]);
      }
    }
    if(kind==="wooden-bench"||kind==="wheat"||kind==="rail"||kind.startsWith("booth-")){
      const reach=halfWidth;
      for(const [,,mid,top,bottom,width] of terraces)
        if(abs(mid-x)<width+reach&&y>top-12&&y<bottom+12)throw Error(kind+" at stair "+[mid,top]);
    }
  }
}

export function dressWards(ctx){
  const {W,stage,journal,mark,pixels,mask,region,noise,light,mix,hex,rgb,rock,stone,
    summer,trunk,shade,oval,dot,fence,tree,scrub,prop,box,lantern}=ctx;
  const red=hex("c83c30"),honey=hex("ffc65a"),petal=hex("fff1b6");
  // Little stone aprons connect the door or bench to its approach.
  function paving(x,y,w,h,rim=false){
    region(x,y,w,h,(a,b,n,dx,dy)=>{
      const r=hypot(dx/w,dy/h);
      if(r>1)return;
      const t=atan2(dy/h,dx/w), course=floor(r*h/9);
      const edge=rim&&r>.86;
      const v=edge?5:3;
      const seam=edge?abs(sin(18*t))<.08:(b%9===0||(a+floor(b/9)*9)%19===0);
      let col=stone[seam?1:v];
      if(edge&&r>.956)col=rock[1];
      if(!edge&&r>.82&&rim)col=rock[1];
      pixels[n]=mix(pixels[n],light(col,1+.11*noise(a,b,3)+.07*sin(course*6+t)),rim?.96:.77);
      mask[n]=rgb(mask[n]&255,0,0);
    });
  }
  function bloom(x,y,w){
    for(let i=0;i<w;i++){
      const a=x+round((i-w/2)*2.2),b=y+round(5*sin(i*13+x));
      if(!ctx.dryVerge(a,b,10,8))continue;
      oval(a,b,5,3,summer[2]);oval(a,b-3,4,2,summer[i%2?5:4]);
      if(i%2){
        oval(a,b-6,3,2,i%3?red:petal);
        dot(a-1,b-7,petal);dot(a,b-6,honey);
      }
    }
  }
  for(const [x,y,cols,rows,back,front] of plots){
    const w=cols*28+18,h=rows*21+14;
    region(x+w-18,y+h-14,w,h,(a,b,n,dx,dy)=>{
      if((abs(dx)/w)**8+(abs(dy)/h)**8>1.03)return;
      const till=sin(a*.47)+noise(a,b,3)*1.2;
      const border=abs(dx)>w-15||abs(dy)>h-14;
      const tone=border?mix(pixels[n],hex("a57645"),.61+noise(a,b,6)*.25):journal?honey:hex("ae652e");
      pixels[n]=light(tone,.93+till*.09+noise(a,b,12)*.12);
      mask[n]=rgb(border?mask[n]&255:0,0,0);
    });
    const left=x-12,right=x+cols*56+12;
    if(back)fence(left,right,y-51);
    if(front)fence(left,right,y+rows*42+43);
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      stage.push(["wheat",x+28+i*56,y+21+j*42]);
    }
    bloom(left+14,y+rows*42+16,16);
    bloom(right-12,y-22,11);
  }

  // The court stair frames the bell. Colour and detail stay on its shoulders.
  for(const [x,px,py,lamp] of [[1065,1065,1985,1070],[1255,1279,1988,1264]]){
    prop("stone-planter",px,py,1.26);
    stage.push(["pennon",x,2037]);
    mark(x,2037,6,5);
    lantern(lamp,2061);
  }
  paving(1160,1975,63,27,true);
  // The well is an island with an uninterrupted cart lane to its north.
  paving(1215,2292,66,42,true);
  for(const [x,y] of [[1172,2309],[1251,2314]])bloom(x,y,13);
  for(const [x,y,colour] of [[1026,2161,0],[1267,2162,1],[1367,2160,2],
      [1030,2317,2],[1255,2460,0],[1450,2297,1]]){
    paving(x,y,49,22);
    if(journal)prop(colour===1?"second-stall":"market-stall",x,y,.95);
    else stage.push(["booth-"+colour,x,y]);
    mark(x,y-9,41,16);
  }

  // Garden gates face the residential loop. Plant in offset rows, leaving
  // the side of the bed and the front of every house available on foot.
  function garden(x,y,rows){
    const w=60,h=rows*9+8;
    ctx.baked.push(["garden",x,y+h,w,h*2]);
    region(x,y,w,h,(a,b,n,dx,dy)=>{
      const rim=abs(dx)>w-5||abs(dy)>h-4;
      pixels[n]=light(rim?trunk[4]:trunk[2],1+.21*noise(a,b,4)+.1*sin(b*.35));
      mask[n]=rgb(0,0,0);
    });
    for(let i=0;i<rows;i++)for(let j=0;j<6;j++){
      const a=x-47+j*19+round(noise(x+j,y+i,1)*3),b=y-(rows-1)*9+i*18+round(2*sin(a));
      oval(a,b+2,9,5,shade);
      for(let leaf=0;leaf<7;leaf++){
        const u=a+round(sin(leaf*2+a)*6),v=b+round(cos(leaf*2+a)*4);
        oval(u,v-2,4,3,summer[2+(leaf%3)]);oval(u-1,v-4,3,1,summer[4+leaf%3]);
      }
      oval(a,b-4,4,4,i%2?red:summer[6]);oval(a-1,b-6,2,2,i%2?honey:summer[8]);
    }
    fence(x-w-8,x+w+8,y-h-9);
  }
  garden(2240,516,3);garden(2167,851,3);
  garden(2452,2646,2);garden(1363,207,3);
  for(const [x,y] of [[2115,399],[2205,677],[2414,926],[1804,1205],[2975,983],[1128,434]]){
    paving(x,y,41,19);
    bloom(x-59,y,14);bloom(x+56,y-5,12);
  }
  // A shaded green in the housing loop and a sunny recess off the bell lane.
  for(const [x,y] of seats){
    if(x!==617){
      paving(x,y+9,63,32,true);
      scrub(x-48,y-10,35);scrub(x+47,y-8,39);
      bloom(x-51,y+8,12);bloom(x+52,y+11,11);
    }
    prop("wooden-bench",x,y,1.55,0);
    mark(x,y-5,35,11);
  }
  for(const [x,y,k] of [[1866,877,3],[2027,879,6],[1232,737,1],[1555,1909,5]]){
    tree(x,y,k,null,.75);
    bloom(x-21,y+7,18);
  }
  // Drying and mending happen beside the houses. A stone drain and crossing
  // boards run along the lower lane, away from the clothesline supports.
  for(let x=2413;x<2850;x++){
    const y=2422+round(8*sin(x*.026));
    for(let j=-5;j<=5;j++){
      const board=abs(x-2598)<25||abs(x-2754)<25||abs(x-2481)<25;
      const c=board?trunk[x%11===0?1:x%11===1?5:3]:abs(j)>3?rock[x%16?3:1]:j===-3?shade:hex("375458");
      dot(x,y+j,c);
    }
  }
  for(const [x,y] of [[2445,2519],[2526,2428],[2339,681],[2146,466]])box(x,y,"oak-barrel");
  fence(579,655,3140);
  // Coil rope on the landward edge, never in the line from stairs to skiff.
  for(const [x,y] of [[491,3265],[533,3268],[634,3242]]){
    oval(x,y,15,8,trunk[1]);
    for(let i=0;i<325;i++){
      const t=i*.08,r=14-i/28;
      const a=x+round(r*cos(t)),b=y+round(r*sin(t)*.55);
      dot(a,b-1,trunk[4]);dot(a,b-2,i%8<3?trunk[3]:stone[5]);
    }
  }
}
