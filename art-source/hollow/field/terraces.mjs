import {courtHeight, returnWall} from "./bell-court.mjs";
// Shared profiles for the stone courses, navigable stairs and the height texture.
// x1, x2, stair centre, top, bottom, clear half-width, vertical drop.
export const terraces=[
  [384,1430,732,610,695,49,51],
  [411,1436,907,1045,1117,54,44],
  [464,751,602,2871,3036,61,79],     // Mill Quay
  [1002,1378,1160,2009,2084,72,36], // Bell Court above the market
  [2507,2702,2601,2240,2299,38,34], // Swallow Lane below East Gate
  [1924,2224,2054,540,611,43,43]    // High Lane garden walk
];
const [granary,fields,quay,court,lane,houses]=terraces;
const upland=[granary,fields];
// Broad ridges between the wall flights. An offset crest makes the lane
// wind across the roll. Attenuate at the extremities to keep the valley seams.
function knoll(x,y,cx,cy,w,h,tilt){
  const dx=(x-cx)/w,dy=(y-cy)/h+tilt*dx+.1*sin(dx*5);
  return max(0,1-dx*dx-dy*dy)**2;
}
const {sin,cos,min,max,abs,round,floor}=Math;
const clamp=v=>max(0,min(1,v));
const smooth=v=>clamp(v)**2*(3-2*clamp(v));
function profile(x,[left,right,mid,top,bottom,width]){
  const offset=abs(x-mid)-width;
  const bend=smooth(offset/100)*(12*sin(x*.024)+6*cos(x*.051));
  const face=smooth(offset/30);
  return [top+bend+face*(bottom-top)*.24,bottom+bend-face*(bottom-top)*.17];
}

export function relief(w,h,river,channel){
  const raster=new Uint8Array((w/4)*(h/4));
  let n=0;
  // Store a sample at each texel centre. Ground and feet interpolate between them.
  for(let y=2;y<h;y+=4){
    const center=river(y),radius=channel(y);
    for(let x=2;x<w;x+=4){
      const roll=6*sin(x*.009+y*.004)+5*sin(.014*y-.004*x)+3*cos(.021*x+.009*y);
      let z=52+84*smooth((3220-y)/2220)+roll;
      // The farm spine descends to a saddle at the orchard. A second,
      // shorter ridge runs behind the wharf. Leave the old square level.
      z+=23*knoll(x,y,566,447,523,304,-.25)
        +21*knoll(x,y,1160,816,485,237,.31)
        +24*knoll(x,y,722,1370,558,317,-.26)
        -16*knoll(x,y,1296,1320,356,252,.08)
        +31*knoll(x,y,2320,559,545,273,.4)
        +18*knoll(x,y,1900,1005,451,284,-.35)
        +19*knoll(x,y,863,1768,415,238,.23)
        +25*knoll(x,y,2585,2087,478,218,-.23)
        +29*knoll(x,y,720,2744,526,291,.38)
        -26*knoll(x,y,835,3110,430,339,.18);
      for(const tier of upland){
        const [t,b]=profile(x,tier);
        const reach=smooth((x-tier[0]+174)/174)*smooth((tier[1]+310-x)/310);
        z+=tier[6]*reach*(1-clamp((y-t)/(b-t)));
      }
      // Raised eastern spur and the damp trough running through Swallow Lane.
      z+=42*smooth((x-1800)/640)*smooth((1840-y)/970);
      z-=26*smooth((x-2210)/310)*smooth((2990-x)/320)*smooth(1-abs(y-2404)/260);
      // Local spurs taper back into the old lanes at each end of a retaining
      // wall. Only the two northern shelves extend all the way to the map edge.
      if(x>790&&x<1620&&y>1690&&y<2240)z=courtHeight(x,y,z,court,profile(x,court));
      for(const tier of [lane,houses]){
        const [left,right,,,,,drop]=tier;
        if(x<left-128||x>right+128||y<tier[3]-420||y>tier[4]+310)continue;
        const [a,b]=profile(x,tier);
        const across=smooth((x-left+128)/128)*smooth((right+128-x)/128);
        const descent=clamp((y-a)/(b-a));
        if(tier===lane)z-=drop*across*descent*smooth((b+310-y)/210);
        else z+=drop*across*(1-descent)*smooth((y-a+420)/310);
      }
      const [top,bottom]=profile(x,quay);
      const landing=smooth((x-345)/114)*smooth((873-x)/158)*smooth((3530-y)/206);
      // Both banks have a dry shelf above the pier. The west approach
      // would otherwise sit underwater all the way to the witch road.
      const shore=abs(x-center)-radius;
      z=shore<0?0:15+(z-15)*smooth(shore/109);
      // The footbridge deck spans both banks.
      if(x>=225&&x<=412&&y>=2181&&y<=2273)z=15;
      const pier=4+quay[6]*(1-clamp((y-top)/(bottom-top)));
      z+=(pier-z)*landing*smooth((y-2710)/132);
      if(y>=3036&&y<=3302&&x>=445&&x<=660 ||
        y>=3064&&y<=3146&&x>=234&&x<460 || y>=3206&&y<=3263&&x>=312&&x<460)z=4;
      raster[n++]=round(max(0,min(255,z)));
    }
  }
  return raster;
}

export function highCountry(ctx){
  const {W,H,stage,journal,mark,pixels,mask,noise,region,light,mix,hex,rgb,rock,stone,
    summer,trunk,shade,dot,oval,river,channel,fence,tree,scrub,prop,pile,box,lantern,sign}=ctx;
  const cap=hex("efdaac"),joint=hex("554750");
  const poppy=hex("d3352b"),flame=hex("ff8341");
  function flowers(x,y,size){
    for(let j=0;j<size;j++){
      const u=round(x+sin(x*j*11)*size*2),v=round(y+cos(y*j*39)*size*.65);
      if(terraces.some(([, ,mid,top,bottom,width])=>abs(u-mid)<width+10&&v>top-10&&v<bottom+11))continue;
      if(!ctx.dryVerge(u,v,8,6))continue;
      oval(u,v,4,2,summer[2]);oval(u-1,v-2,3,2,summer[5]);
      if(j%3===0)continue;
      oval(u,v-4,2,2,poppy);oval(u-1,v-5,1,1,flame);dot(u+1,v-4,joint);
    }
  }
  function wall(tier){
    const [left,right,mid,top,bottom,width]=tier;
    for(let x=left;x<=right;x++){
      const span=abs(x-mid);
      if(span<=width)continue;
      const [a,b]=profile(x,tier), high=round(a),low=round(b);
      const moss=round(6+noise(x,high,11)*6+noise(x,high,4)*4);
      for(let y=high-4;y<=low+9;y++){
        const n=y*W+x,k=y-high;
        if(y>low){
          pixels[n]=mix(pixels[n],shade,.68*(1-(y-low)/10));continue;
        }
        const row=floor(k/10),v=k%10,u=(x+row*13)%25;
        const grit=noise(x,y,2),face=noise(x-u,y-v,7);
        let c=rock[round(3+face)];
        if(k<0)c=rock[k===-4?5:4];
        else if(u<2||v===9||(u===24&&v===0))c=rock[0];
        else if(v<2||u===2)c=rock[4];
        else if(u===24||v===8)c=rock[1];
        if(k<moss&&noise(x,y,4)>.12*k-.69)c=summer[k<0?6:k<3?4:2];
        pixels[n]=light(c,.97+grit*.18+.08*face);
        mask[n]=rgb(0,0,0);
      }
      if(tier!==court){
        // Soil and roots over broken stone. Vary the exposed face between
        // flights while keeping its exact footprint and the walk mask.
        const exposure=smooth((span-width-5)/64)*smooth(min(x-left,right-x)/45);
        const capDepth=round(exposure*(6+8*noise(x,high,27)+5*noise(x,high,8)));
        const wet=tier===quay||tier===lane;
        const height=low-high;
        for(let k=-8;k<=height+19;k++){
          const v=high+k,n=v*W+x;
          if(((mask[n]>>8)&255)>178)continue;
          const g=noise(x,v,3),m=noise(x+55,v,8);
          if(k>height){
            const fall=clamp(1-(k-height)/(13+6*m));
            pixels[n]=light(pixels[n],1-fall*(.23+.15*exposure));
          }else if(k< -3){
            pixels[n]=light(pixels[n],1+.12*exposure*(k+8)/5);
          }else{
            const depth=clamp(k/height);
            let shade=light(pixels[n],.84+g*.13-depth*.35);
            // A few courses have slumped into a rough shale bank.
            const band=noise(x,high,53)+.28*sin(x*.056);
            if(band>.13 && exposure>.4 && k>0){
              const seam=abs(sin(k*.245+m+sin(x*.045)*.58));
              const ridge=noise(x,v*.29,6);
              let tone=seam<.22?0:seam<.36?4:ridge>.31?3:ridge<-.38?1:2;
              shade=mix(shade,light(rock[tone],.94+.12*g-.32*depth),.82);
            }
            if(k<capDepth+2)shade=summer[k< -1?6:k<1?4:k<capDepth-2?2:1];
            if(wet&&depth>.58)shade=mix(shade,hex("18354a"),.29);
            pixels[n]=mix(pixels[n],shade,.93*exposure);
          }
        }
        if(x%3===0&&exposure>.5&&noise(x,high,18)>.04){
          const fall=round((.25+.18*sin(x*.41)+.25*noise(x,high,12))*height);
          for(let k=-3;k<fall;k+=3){
            const u=x+round(sin(.37*k+x)*2);
            oval(u,high+k,3,4,summer[1]);
            oval(u-1,high+k-1,3,2,summer[k>fall*.6?3:4]);
            dot(u-1,high+k-2,summer[6]);
            if((x+k)%13===1)oval(u,high+k,2,2,flame);
          }
        }
      }
      if(x%63===0)flowers(x,high-3,8);
      if(x%83===0&&span>width+29)scrub(x,low+10,42);
    }
    // A bright worn tread, narrow lip, shaded riser and irregular stone joints.
    const count=round((bottom-top)/11);
    region(mid,(top+bottom)/2,width,(bottom-top)/2,(x,y,n,dx)=>{
      const k=(y-top)*count/(bottom-top),row=floor(k),v=k-row;
      const u=(x+row*37)%53,wear=noise(x,y,4),d=width-abs(dx);
      let color=stone[5];
      if(v>.88||u===0)color=joint;
      else if(v>.65)color=stone[2];
      else if(v>.50||u===1)color=cap;
      else if(v<.13)color=stone[3];
      if(d<9)color=d<2||d>7?rock[1]:v>.78?stone[2]:stone[4];
      pixels[n]=light(color,.95+wear*.09+noise(x-u,row,4)*.08-.25*clamp((16-d)/15));
      mask[n]=rgb(d>7?255:0,0,0);
    });
    for(const side of [-1,1]){
      const x=mid+(width-4)*side;
      mark(x,(bottom+top)/2,7,(bottom-top)/2+3);
      // A single sloping model, registered at the flight midpoint.
      stage.push(["banister",x,(top+bottom)/2,bottom-top,tier[6],side]);
      if(journal)for(let y=top;y<=bottom;y++)for(let i=-3;i<4;i++)dot(x+i,y-18,trunk[3-i%2]);
    }
  }
  for(const tier of terraces)wall(tier);
  returnWall(ctx,court,profile);

  // Basalt ledges follow the actual bank. Leave the ford, waterwheel,
  // landing, and the old road to the clearing free of outcrops.
  function rockPile(x,y,width,height){
    stage.push(["outcrop",x,y,width,height]);
    mark(x,y-5,width*.45,10);
    if(journal){
      // A small faceted ink study for the ledger. Connect the crown to
      // the heel so it reads as a ledge even when the page is reduced.
      for(let j=0;j<height*.74;j++){
        const k=j/height,dx=round(k*9),w=round(width*(.48-k*.22+noise(x,y+j,9)*.08));
        for(let i=-w;i<w;i++){
          const seam=noise(x+i,y-j,6),edge=i/w;
          let color=rock[edge<-.72?3:edge>.57?1:k<.19?1:2];
          if(abs(k-.32)<.04)color=rock[4];
          if(k>.52+seam*.1)color=seam<-.2?rock[4]:summer[k>.65?5:3];
          dot(x+i-dx,y-j+round(abs(edge)*4),light(color,1+seam*.26));
        }
      }
    }
  }
  for(let y=132;y<H-40;y+=29+round(11*sin(y))){
    if(y>2120&&y<2430 || y>2910&&y<3390)continue;
    for(const side of [-1,1]){
      if(sin(y*.024+side)<-.43)continue;
      const w=round(52+18*sin(y*.113+side));
      const x=round(river(y)+side*(channel(y)+9+sin(y)*7));
      if(y>=1870 && y<=2050)continue; // Leave the mill road clear.
      rockPile(x,y,w,round(32+19*cos(y*.078)));
    }
  }
  for(const a of [[456,2913,73,46],[511,2949,60,62],[475,2975,81,59],[505,3017,64,45],
      [447,3020,54,29],[700,2964,66,68],[704,3003,83,48],[686,3037,43,26],
      [208,3091,40,21],[401,3442,69,32]])rockPile(...a);
  for(const [x,y] of [[416,432],[640,436],[1186,423],[1697,1237],[2302,920],
      [1882,1181],[2111,1082],[2902,989]])pile(x,y);
  for(const [x,y] of [[632,455],[817,585],[807,1060],[531,2860],[682,2858],
      [1414,508],[1421,1256],[1751,1215],[2264,704],[2609,931],[3022,1014]])lantern(x,y);
  for(const [x,y] of [[702,1488],[1660,1330],[1445,533],[817,965],[2783,1064]])sign(x,y);
  for(const [x,y] of [[617,415],[1179,955],[600,1286],[2110,467],[2253,683]])box(x,y,"produce-crate");
  prop("market-handcart",482,529,1.67);prop("cart-empty",608,1327,1.53);
  prop("herb-drying-rack",1033,430,1.4);prop("market-windlass",1407,892,1.6);
  fence(427,628,543);fence(1721,1893,1098);fence(2172,2260,576);
  fence(1330,1605,3130);fence(1724,1947,3124);fence(1364,1651,3278);
  for(const [i,[x,y]] of [[437,584],[920,537],[1424,814],[405,936],[1343,929],[566,1359],
      [988,1381],[1484,1363],[1923,1150],[2309,651],[2362,1049],[1970,351],[1684,939],
      [859,3208],[1103,3136],[1456,3249],[1583,3193],[1877,3262],[1764,3230],[1381,3185],
      [2000,3292],[1537,1402]].entries()){
    tree(x,y,i%9,null,.82);
    scrub(x+33,y+9,52);flowers(x-32,y+11,14);
  }
  for(const [x,y] of [[414,717],[613,950],[878,949],[1102,942],[1060,1259],[1274,1258],
      [592,1240],[789,1290],[964,1080],[1149,593],[643,739],[679,2988],[520,3009],
      [748,1448],[1406,1325],[981,437],[874,3105],[1475,3142]])flowers(x,y,19);
}
