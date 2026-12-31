// Placement plan in field pixels, north up. Items are registered at their heels.
// Leave the survey path intact even where the painter widens it into a plaza.
import {buildings,palisade,foundation} from "./joinery.mjs";
import {terraces} from "./terraces.mjs";
import {readFileSync} from "node:fs";
const street=JSON.parse(readFileSync(new URL("bellhollow-street.json",import.meta.url)));

const {abs,sin,cos,round,floor,min,max,hypot,atan2,PI}=Math;
export const plots=[
  // x, y, columns, rows, back fence, front fence. Every ear has an earth margin.
  [412,785,3,3,true,true], [862,781,4,3,true,true],
  [1031,559,5,1,false,false], [1063,1185,5,1,true,true],
  [654,1188,3,1,true,true], [1126,1418,3,2,true,false]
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
        "wooden-bench":37,supper:30,wheat:35,bollard:9})[kind];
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

// Worn stone and wheel tracks share coordinates with the live plan. These
// are ground finishes only. Keep the walk, height and foliage channels intact.
function marketRoad({region,noise,pixels,hex,mix,light,stone},plan){
  const [,cx,cy]=plan.cart;
  const ochre=hex("ca884d"), warm=hex("dcb67e"), clay=hex("80482a");
  region(cx-48,cy+12,126,59,(a,b,n,x,y)=>{
    const r=hypot(x/117,y/54)+noise(a,b,9)*.11;
    if(r>1)return;
    const col=light(ochre,.98+.13*noise(a,b,3)+.11*noise(a,b,13));
    pixels[n]=mix(pixels[n],col,min(1,(1-r)*5)*.86);
  });
  // One set enters the gate, the other describes a wide turn to the right.
  region(1188,2890,92,131,(a,b,n,x,y)=>{
    const d=abs(abs(x+sin(y*.034)*4)-16)+noise(a,b,5)*2.6;
    if(d<6)pixels[n]=mix(pixels[n],d>3?warm:clay,(1-abs(y)/131)*(.4+.19*noise(a,b,4)));
  });
  region(cx-87,cy+33,102,78,(a,b,n)=>{
    const x=a-cx,y=b-cy;
    if(x>10||x< -162||y>101)return;
    const t=max(0,-x/154);
    const d=abs(abs(y-6-82*t**3.4)/(1+t*t)-11)+noise(a,b,4)*2.4;
    if(d<6)pixels[n]=mix(pixels[n],d>3?warm:clay,min(1,(x+162)/43)*(.34+.17*noise(a,b,5)));
  });
  // Two surviving rings of old paving. Alternate glazed blue tiles and
  // sandstone wedges. Stop the court ring at the head of the stair.
  for(const [u,v,w,h] of [[1215,2292,97,61],[1160,1975,97,43]]){
    region(u,v,w+6,h+3,(a,b,n,x,y)=>{
      const r=hypot(x/w,y/h);
      if(r<.64||r>1.04)return;
      const angle=atan2(y/h,x/w)+PI;
      const q=angle*24/PI;
      const groove=q%1<.085||r<.71||r>1.01||abs(r-.91)<.018;
      const stripe=r>.91||r<.76;
      const base=groove?stone[1]:stripe?stone[4]:floor(q)%2?hex("436967"):hex("b07041");
      const fleck=noise(a,b,2);
      pixels[n]=mix(pixels[n],light(base,1+.13*fleck+.16*noise(a,b,6)),.84);
    });
  }
  // Inlaid approach at the stair, with the centre kept open for carts.
  for(const side of [-1,1]){
    region(1160+side*59,2146,35,47,(a,b,n,x,y)=>{
      const d=abs(x-side*(y+43)*.29);
      if(d>8)return;
      const edge=d>6||b%11===0;
      pixels[n]=mix(pixels[n],edge?stone[1]:d<3?hex("77503c"):stone[5],min(.65,(47-y)*.024));
    });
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

  // Run the wall along the brow above the houses. The farm terraces,
  // drovers' green and quay are served by openings between the runs.
  const boards=ctx.pieces["palisade-spiked-a"];
  const panel="palisade-town";
  const pickets=new Uint32Array(24*boards.h);
  for(let i=0;i<boards.h;i++)
    pickets.set(boards.pixels.subarray(i*boards.w+12,i*boards.w+36),24*i);
  ctx.pieces[panel]={w:24,h:boards.h,pixels:pickets};
  for(const run of palisade){
    for(let i=1;i<run.length;i++){
      const [x,y]=run[i-1], dx=run[i][0]-x, dy=run[i][1]-y;
      const bays=Math.ceil(max(abs(dx)/17,abs(dy)/10));
      for(let j=0;j<bays;j++){
        const u=round(x+dx*j/bays), v=round(y+dy*j/bays);
        const scale=.82+.045*sin(u+v);
        prop(panel,u,v,scale,0,0,null,j%2===1);
        // Give each bay its far footing, including the short turns into the gates.
        if(!journal)stage.at(-1).push(round(x+dx*(j+1)/bays),round(y+dy*(j+1)/bays));
        mark(u,v-3,11,9);
      }
    }
    for(const [x,y] of [run[0],run.at(-1)]){
      prop(panel,x,y,1.01,0,0);
      mark(x,y-3,13,10);
    }
  }
  // The court stair frames the bell. Colour and detail stay on its shoulders.
  for(const [x,px,py] of [[1065,1065,1985],[1255,1309,2014]]){
    prop("stone-planter",px,py,1.26);
    stage.push(["pennon",x,2037]);
    mark(x,2037,6,5);
  }
  marketRoad(ctx,street);
  paving(1160,1975,63,27,true);
  // The well is an island with an uninterrupted cart lane to its north.
  paving(1215,2292,66,42,true);
  for(const [x,y] of [[1172,2309],[1251,2314]])bloom(x,y,13);
  for(const [id,[kind,x,y,owner]] of Object.entries(street)){
    if(kind.startsWith("booth-")){
      paving(x,y,49,22);
      if(journal)prop(kind==="booth-1"?"second-stall":"market-stall",x,y,.95);
      mark(x,y-9,41,16);
    }else if(kind==="road-cart"){
      mark(x,y,41,15);
      if(journal)prop("market-handcart",x,y,1.5);
    }else if(kind==="rope-frame"){
      mark(x,y,23,10);
      if(journal)prop("stump-wood",x,y,.94);
    }else throw Error("Unknown street fixture "+id);
    if(!journal)stage.push([kind,x,y,owner,id]);
  }

  // Garden gates face the residential loop. Plant in offset rows, leaving
  // the side of the bed and the front of every house available on foot.
  function garden(x,y,rows,cols=6){
    const w=cols*10,h=rows*9+8;
    ctx.baked.push(["garden",x,y+h,w,h*2]);
    region(x,y,w,h,(a,b,n,dx,dy)=>{
      const rim=abs(dx)>w-5||abs(dy)>h-4;
      pixels[n]=light(rim?trunk[4]:trunk[2],1+.21*noise(a,b,4)+.1*sin(b*.35));
      mask[n]=rgb(0,0,0);
    });
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const a=x-floor((cols-1)*9.5)+j*19+round(noise(x+j,y+i,1)*3),b=y-(rows-1)*9+i*18+round(2*sin(a));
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
  // Kitchen plots on the sunny side of the court. Keep the little
  // front yards unfenced on the street side, like the plots on High Lane.
  for(const [x,y] of [[1060,1721],[1317,1723],[2288,2367],
      [2225,945],[1300,3198],[1659,3184],[1841,3170],[785,352]]){
    garden(x,y,2,4);
    bloom(x-45,y+19,10);
    bloom(x+44,y+17,10);
  }
  // Stooks and last year's hay lie under the barn overhang and along
  // the headland. The carts use the central gap from the north gate.
  for(const [kind,x,y,s] of [
    ["round-hay-bale",763,416,1.5],["straw-bale",816,408,1.4],
    ["round-hay-bale",454,1178,1.44],
    ["straw-bale",505,1186,1.53],["grain-sack",581,1219,1.56],
    ["wood-chopped",1955,524,1.34],["wood-chopped",1026,3128,1.12],
    ["herb-drying-rack",2311,973,1.3],["produce-crate",1619,3242,1.32]
  ])prop(kind,x,y,s);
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
  // Frame the green pockets between doorsteps with alternating clusters
  // of ground roses and windblown foliage. The same verge test as the
  // riverbank keeps every canopy, including its movement, off the lanes.
  const petals=[petal,hex("ffa833"),hex("f77376"),hex("d699ff"),hex("f4483b")];
  function roses(x,y,n,type){
    for(let i=0;i<n;i++){
      const a=x+round((i-n*.5)*2.8),b=y+round(4*sin(i*2.3+x)+3*sin(i*.34));
      if(!ctx.dryVerge(a,b,12,15)||(mask[b*W+a]&255)===0)continue;
      oval(a,b,6,3,summer[1]);oval(a-1,b-3,5,3,summer[4]);
      oval(a+1,b-5,3,2,summer[6]);dot(a-3,b-4,summer[8]);
      if(i%3===1)continue;
      const c=petals[(type+(i%5===1?1:0))%petals.length];
      oval(a,b-7,3,2,summer[2]);oval(a,b-8,2,2,c);
      dot(a-1,b-9,petal);dot(a,b-8,honey);
    }
  }
  for(const [id,x,y,z] of buildings){
    const [l,r]=foundation(id);
    const edge=round((r-l)*z*.5);
    for(const side of [-1,1]){
      const a=x+side*(edge+13),b=y+6;
      scrub(a,b,37+(a%16));
      roses(a,b+10,13+(a%6),x%5);
      if(edge>50)roses(x+side*(edge-11),b+10,11,y%5);
    }
  }
  // Small fruit trees in twos and threes, underplanted at their roots.
  // Keep the sightlines to the bell, farm stairs and both gate arches.
  // Flowering borders sit back from the wagon bay and the bell steps.
  for(const [x,y,n] of [[1023,2935,26],[1098,2958,13],[1375,2924,24],[1410,2963,17],
      [995,2015,19],[1025,2027,17],[1297,2015,17],[1381,1999,15],[916,2234,12]]){
    scrub(x,y,52);
    roses(x,y+9,n,x%5);
  }
  const copses=[[892,2455],[1525,2104],[1460,2462],[1431,1871],[1125,1741],
    [573,1750],[1268,2681],[937,2768],[1500,2791],
    [2137,2500],[1940,2684],[1820,2842],[1062,3303],[2112,953],[3046,1125],
    [1255,452],[1453,1163],[456,2555],[837,2130],[971,552],[1545,3311]];
  for(const [x,y] of copses){
    tree(x,y,(x+y)%9,null,.56+(x%7)*.034);
    scrub(x-9,y+8,53);
    scrub(x+20,y+12,41);
    roses(x,y+19,20,y%5);
  }
  // Pockets of green outside the stalls, on the towpath and along the
  // verge behind the gardens. Vary both the silhouette and blossom colour.
  for(const [x,y,span] of [[535,1921,157],[694,2070,158],[990,1794,90],[1259,1779,114],
      [1417,2017,70],[1545,1840,91],[1416,2320,79],[722,2331,107],[973,2358,72],
      [1287,2353,70],[1136,2153,70],[1433,2492,163],[1318,2639,90],[961,2765,62],
      [1754,2710,128],[1870,2386,92],[2178,1920,57],[2407,1900,97],
      [2396,2643,117],[2042,2698,94],[2136,2848,87],[936,3168,104],[1240,3130,190],
      [565,503,145],[430,737,137],[929,746,134],[1122,1127,163],[2098,499,79],
      [2127,742,170],[1803,948,125],[2311,1040,94],[2820,1015,94]]){
    for(let i=0;i<span;i+=32){
      const u=x+i,v=y+round(8*sin(u*.052));
      scrub(u,v,43+u%27,false,true);
      roses(u,v+10,12,(x+y)%5);
    }
  }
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
