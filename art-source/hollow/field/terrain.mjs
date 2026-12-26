// Offline terrain brush. Coordinates are projected boot positions in field pixels.
// The deck above the eastern bank is a separate walkable surface in Godot.
import {readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";

const path = name => join(process.argv[2],name);
const [wood,west,court] = ["hollow","watch","ruins"].map(name => {
  const b=readFileSync(path(name));
  return new Uint32Array(b.buffer,b.byteOffset,b.byteLength/4);
});
const W=3840, H=2304;
const terrain=new Uint32Array(W*H), material=new Uint32Array(W*H);
const radius=new Float32Array(W*H).fill(-200);
const road=new Float32Array(W*H).fill(-200);
let seed=19509;
const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
const int=(a,b)=>Math.floor(a+(1+b-a)*rand());
const {round,floor,sin,cos,sqrt,hypot,min,max,abs}=Math;
const clamp=t=>min(1,max(0,t));
const ease=t=>t*t*(3-2*t);
const rgb=(r,g,b)=>0xff000000|min(255,max(0,r))|min(255,max(0,g))<<8|min(255,max(0,b))<<16;
const hex=s=>rgb(parseInt(s.slice(0,2),16),parseInt(s.slice(2,4),16),parseInt(s.slice(4),16));
const blend=(a,b,t)=>rgb((a&255)*(1-t)+(b&255)*t,(a>>8&255)*(1-t)+(b>>8&255)*t,(a>>16&255)*(1-t)+(b>>16&255)*t);
const light=(a,t)=>rgb((a&255)*t,(a>>8&255)*t,(a>>16&255)*t);
const sample=(tex,x,y)=>tex[max(0,min(1023,floor(y)))*1536+max(0,min(1535,floor(x)))];
const values=Float32Array.from({length:256*256},()=>rand()*2-1);
function noise(x,y,s){
  x/=s; y/=s;
  const a=floor(x),b=floor(y),u=ease(x-a),v=ease(y-b);
  const p=(b&255)*256,q=((b+1)&255)*256,l=a&255,r=(a+1)&255;
  return (values[p+l]*(1-u)+values[p+r]*u)*(1-v)+(values[q+l]*(1-u)+values[q+r]*u)*v;
}
function region(x,y,w,h,paint){
  const right=min(W,Math.ceil(x+w)),bottom=min(H,Math.ceil(y+h));
  for(let j=max(0,floor(y-h));j<bottom;j++)
    for(let i=max(0,floor(x-w));i<right;i++) paint(i,j,j*W+i,i-x,j-y);
}
// Each stroke opens a grassy verge and a narrower earth track. The same
// distances set the outer boot boundary. Elliptic clearings widen the forks.
function trail(points,grass=107,dirt=34){
  for(let k=1;k<points.length;k++){
    const [x,y]=points[k-1],[u,v]=points[k],dx=u-x,dy=v-y,len=dx*dx+dy*dy;
    region((x+u)/2,(y+v)/2,abs(dx)/2+grass+30,abs(dy)/2+grass+30,(i,j,n)=>{
      const f=clamp(((i-x)*dx+(j-y)*dy)/len),d=hypot(i-x-dx*f,j-y-dy*f);
      radius[n]=max(radius[n],grass-d);
      road[n]=max(road[n],dirt-d);
    });
  }
}
function clearing(x,y,a,b){
  region(x,y,a+35,b+35,(i,j,n,dx,dy)=>{
    radius[n]=max(radius[n],(1-hypot(dx/a,dy/b))*min(a,b));
  });
}
// Camp, west switchback, Hollow Oak, thorns and the hidden court.
trail([[1728,2094],[1756,1964],[1878,1855],[1904,1744],[1862,1606],[1880,1518],
       [1706,1440],[1548,1334],[1394,1302],[1280,1160],[1140,1140]]);
trail([[656,1140],[554,1112],[450,980]],91);
trail([[1880,1518],[1910,1366],[1930,1264]],120,42);
trail([[1548,1334],[1577,1130],[1680,1034],[1672,960],[1568,857],[1568,770]],85,32);
trail([[1568,770],[1542,659],[1472,575],[1324,566],[1152,519],[1144,346]],69,28);
// Eastern high road, riverbank footpath and southern return to camp.
trail([[1880,1518],[2025,1497],[2164,1360],[2250,1360]],104,36);
trail([[2730,1360],[2840,1330],[2940,1185],[3104,1120]],100,35);
trail([[1904,1744],[2060,1816],[2182,1910],[2330,1920],[2560,1822],
       [2670,1694],[2885,1626],[3045,1466],[3110,1274],[3104,1120]],100,32);
trail([[2670,1694],[2525,1606],[2500,1486],[2500,1192],[2618,1054],
       [2814,990],[2930,1048],[3104,1120]],82,28);
trail([[1904,1744],[1702,1728],[1500,1648],[1420,1550],[1394,1302]],78,24);
for(const args of [[1904,1744,278,163],[1880,1484,182,106],[1548,1334,198,141],
  [1930,1264,168,114],[1152,466,247,168],[474,993,170,97],[2250,1906,202,117],
  [3104,1118,210,105],[2670,1694,186,111],[2780,1332,132,110],[1728,2054,137,72]])
  clearing(...args);

function oval(x,y,w,h,color,opacity=1){
  for(let j=-h;j<=h;j++){
    const r=round(w*sqrt(1-j*j/(h*h||1)));
    for(let i=-r;i<=r;i++){
      const n=(y+j)*W+x+i;
      if(x+i>=0&&x+i<W&&y+j>=0&&y+j<H)terrain[n]=opacity==1?color:blend(terrain[n],color,opacity);
    }
  }
}
const soil="bd7c50 c48b55 d49659 dda762 e8b66b f3c877 fbd884".split(" ").map(hex);
const grass="183b3c 255140 306043 467e42 61923d 80a53b a1be46 bdd158".split(" ").map(hex);
const moss=hex("758449"),shade=hex("10203b");
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const n=y*W+x;
  const broad=noise(x,y,93), grain=noise(x,y,5),tufts=noise(x*0.77,y,17);
  const edge=radius[n]+broad*23+tufts*8+grain*4;
  const dirt=road[n]+broad*11+tufts*5+grain*2;
  const sun=noise(x+90,y,128)+noise(x,y,37)*.34;
  let col;
  if(edge<-16){
    col=blend(hex("0b2635"),hex("174443"),clamp(.5+tufts*.3+grain*.2));
  }else{
    const wet=clamp((edge+25)/97);
    const v=clamp(.36+sun*.14+grain*.13+tufts*.18+wet*.34+rand()*.085);
    col=grass[floor(v*7)];
    if(dirt>-10){
      const t=clamp(.49+tufts*.08+grain*.13+rand()*.09+sun*.09);
      col=blend(dirt<0?blend(col,moss,.42):col,soil[floor(t*6)],clamp((dirt+6)*.14));
    }
    col=light(col,(.79+wet*.2+sun*.11+rand()*.05));
  }
  terrain[n]=col;
  material[n]=rgb(edge>13||dirt>-4?255:0,0,dirt<-7?120:0);
}

// Composite foliage brushes built from Loopbound's own painted field plates.
// Edges key off the local value so leaves break the contour of each crown.
const crowns=[
  [wood,94,71,80,59],[wood,1177,518,94,67],[wood,192,657,104,83],
  [wood,585,952,93,63],[wood,1400,910,113,76],[wood,955,893,100,72],
  [wood,271,68,106,61],[west,1164,189,90,74],[court,1320,837,129,92]
];
function stamp(source,px,py,sx,sy,w,h,scale,mirror=1,shade=1,fade=.25,mode=0){
  region(px,py,w*scale,h*scale,(x,y,n,dx,dy)=>{
    const tx=dx/scale,ty=dy/scale;
    const d=(tx/w)**2+(ty/h)**2;
    if(d>1)return;
    const a=sample(source,sx+mirror*tx,sy+ty);
    const v=(a>>8&255)/255;
    const jag=(noise(x,y,6)*.1+v*.34-.17)*min(1,d*2);
    const f=clamp((1-d+jag)/fade);
    if(f<=0)return;
    const tint=shade*(mode===1?.76+.28*clamp(.5-ty/h):1);
    terrain[n]=blend(terrain[n],light(a,tint),f);
    if(f>.54 && mode===1)material[n]=rgb(0,0,240);
  });
}
function canopy(x,y,r,id,tint){
  const [img,u,v,w,h]=crowns[id];
  oval(x+6,y+round(r*.53),r,round(r*.46),shade,.55);
  stamp(img,x,y,u,v,w,h,r/w,rand()<.5?-1:1,tint,.21,1);
}
for(let y=-35;y<H+90;y+=38){
  for(let x=-25;x<W+74;x+=58){
    const i=x+int(-24,24),j=y+int(-17,17);
    const edge=radius[max(0,min(H-1,j))*W+max(0,min(W-1,i))];
    const r=int(51,94);
    if(edge>-r*.55) continue;
    const kind=i<770&&rand()<.55?7:(i<1570&&j<695&&rand()<.45?8:int(0,6));
    canopy(i,j,r,kind,.82+.17*noise(i,j,160)+rand()*.1);
  }
}
for(let j=0;j<13000;j++){
  const x=int(0,W-1),y=int(0,H-1),n=y*W+x;
  if(radius[n]<-38||radius[n]>6||road[n]>-45)continue;
  const brown=x<890&&rand()<.42;
  canopy(x,y,int(22,43),brown?7:int(0,6),.87+rand()*.21);
}
// Texture detail has a finer rhythm on the walking surface than in the trees.
const petal=["ffdd66","f9f5c2","efa4c8","ff8650","bda1ff"].map(hex);
function tuft(x,y,k){
  const n=y*W+x;
  for(let i=0;i<k;i++){
    const off=int(-6,6),h=int(3,8);
    for(let j=0;j<h;j++)terrain[n+off+round(j*off*.12)-W*j]=grass[min(7,2+floor(j/h*5)+int(0,1))];
  }
}
for(let i=0;i<120000;i++){
  const x=int(16,W-16),y=int(16,H-16),n=y*W+x;
  if(radius[n]<-12)continue;
  if(road[n]+noise(x,y,93)*11>-3){
    const r=int(1,4);
    oval(x,y,r,1,soil[int(0,2)],.52);
    oval(x+1,y-1,r-1,1,soil[int(3,6)],.48);
  }else {
    const r=int(1,5);
    oval(x,y,r,int(1,2),grass[int(2,5)],.6);
    oval(x-1,y-1,r-1,1,grass[int(5,7)],.72);
    if(rand()<.37)tuft(x,y,6);
    if(rand()<.095){
      const f=petal[int(0,4)];
      for(let k=0;k<int(2,8);k++){
        const u=x+int(-12,12),v=y+int(-7,7);
        oval(u,v+2,3,2,shade,.39);
        oval(u,v,2,1,f,.9);oval(u+1,v-1,1,1,f,.75);oval(u,v,1,0,soil[3]);
      }
    }
  }
}
// The two channels read as deep water, rocky banks and a broken foam line.
const deep=hex("06324a"),shoal=hex("1aa998"),foam=hex("a5efcf");
for(const [cx,r] of [[908,122],[2361,53]]){
  for(let y=0;y<H;y++){
    const middle=cx+noise(cx,y,137)*(cx<1000?44:19);
    const width=r+noise(cx+240,y,95)*14;
    for(let x=cx-r-80;x<cx+r+80;x++){
      const i=y*W+x;
      const a=width-abs(x-middle)+noise(x,y,13)*7+noise(x,y,4)*2;
      if(a<0)continue;
      const b=clamp(1-a/32),spark=noise(x*.22,y,3);
      const bottom=blend(deep,shoal,clamp(b*.67+.15+noise(x,y,57)*.12+spark*.07));
      terrain[i]=a<2?foam:light(bottom,spark>.69?1.36:1);
      material[i]=rgb(0,255,0);
    }
    if(y%13===0)for(const side of [-1,1]){
      const x=round(middle+side*(width+12)),s=int(20,40);
      if(y>1260&&y<1455&&cx>2200) continue;
      stamp(west,x,y,459,733,62,94,s/61,side,.87+rand()*.14,.36);
      if(y%39===0)stamp(wood,x,y,1283,171,48,53,s/48,-side,.96,.34);
    }
  }
}
// Low bank framed by rock buttresses. A freestanding trestle spans this path.
for(const [x,y,w,h] of [[2238,1444,70,89],[2748,1444,75,89],[1321,1462,72,85]]){
  for(let i=-w;i<=w;i+=44){
    const u=x+i;
    stamp(west,u,y+18+int(-6,7),460,736,55,95,(h+int(-7,15))/93,i%3?1:-1,.92,.3);
    stamp(wood,u,y-18,1280,167,43,48,.99,1,.94,.39);
    solid(u,y,38,69);
  }
}
// Low ground cover only. Foreground trees are placed individually in Aseprite.
for(let i=0;i<1800;i++){
  const x=int(270,3470),y=int(197,2160),n=y*W+x;
  if(radius[n]<-55||radius[n]>4||road[n]>-52)continue;
  if(x>2240&&x<2475||x>710&&x<1090)continue;
  if(x>2130&&x<2810&&abs(y-1360)<96)continue;
  if(rand()<.31){
    stamp(wood,x,y,1280,170,48,54,rand()*.45+.52,1,.89+rand()*.2,.36);
    solid(x,y,31,24);
  }else{
    const s=rand()*.21+.3;
    const side=rand()>.5?-1:1;
    const [tex,cx,cy,rx,ry]=crowns[(x+y)%6];
    oval(x,y,round(96*s),round(35*s),shade,.32);
    stamp(tex,x,y-14,cx,cy,rx,ry,s,side,.87,.21);
    solid(x,y-10,31,21);
  }
}
// The footpath ends at a lookout above a plunge pool.
stamp(west,1728,2252,756,861,322,138,.92,1,.85,.32);
for(let x=1512;x<1980;x+=57){
  stamp(wood,x,2165+int(-8,8),1280,175,59,58,.82,1,.91,.4);
}
close(1728,2221,260,105);
// Anchor painted landmarks at their actual foot positions, then draw the
// contours of the walkable approach independently of the foliage above it.
function plate(tex,tx,ty,x,y,s,a,b,w,h){
  stamp(tex,round(x+(a-tx)*s),round(y+(b-ty)*s),a,b,w,h,s,1,.95,.26);
}
plate(west,768,580,908,1140,.81,765,535,536,480);
plate(west,226,226,450,960,.82,264,197,262,196);
plate(wood,758,427,1930,1264,.82,765,291,398,287);
plate(court,774,247,1144,325,.64,772,488,730,483);
plate(wood,354,235,1568,793,.86,343,199,256,191);
plate(wood,1355,448,3104,1120,.85,1306,280,229,270);
plate(wood,779,660,1850,1710,.87,756,666,357,199);

// Single-purpose cutouts are anchored once. A walkable approach runs to the
// face of each prop. The nominal terrain gradient never opens its back.
function solid(x,y,rx,ry){
  region(x,y,rx+1,ry+1,(i,j,n,dx,dy)=>{if((dx/rx)**2+(dy/ry)**2<=1)material[n]&=0xffffff00});
}
function floorLine(points,r){
  for(let k=1;k<points.length;k++){
    let [x,y]=points[k-1], [u,v]=points[k],dx=u-x,dy=v-y;
    region((x+u)/2,(y+v)/2,abs(dx)/2+r,abs(dy)/2+r,(i,j,n)=>{
      const f=clamp(((i-x)*dx+(j-y)*dy)/(dx*dx+dy*dy));
      if(hypot(i-x-dx*f,j-y-dy*f)<r)material[n]=rgb(255,0,0);
    });
  }
}
function close(x,y,w,h){
  region(x,y,w,h,(i,j,n)=>{material[n]&=0xffffff00});
}
// Landmark illustrations include roads that bend away from the rough terrain
// strokes. Reopen their measured center lines only after placing the artwork.
close(908,1140,300,244);
close(447,963,167,166);
floorLine([[384,984],[521,984]],32);
close(1930,1236,238,147);
close(1144,403,440,249);
region(1144,514,204,85,(x,y,i,dx,dy)=>{
  if((dx/204)**2+(dy/85)**2<1)material[i]=rgb(255,0,0);
});
close(1568,772,185,129);
close(1510,695,245,52);
close(3102,1067,210,128);
floorLine([[3096,1129],[3168,1123]],20);
floorLine([[2905,1208],[2949,1153],[2989,1131]],26);
floorLine([[1860,1353],[1925,1318],[1980,1353]],21);
floorLine([[1105,1129],[1178,1146],[1230,1135]],24);

// The high bridge enters from its ends, independently of the trail below.
close(2462,1378,228,109);
floorLine([[2500,1192],[2500,1486]],51);
close(2361,1890,93,83);
solid(1308,1460,86,98);
solid(1988,1572,56,36);
solid(1770,1570,49,25);
solid(1951,1604,44,27);
solid(3166,1186,44,36);
solid(3044,1210,32,18);

const roads=JSON.parse(readFileSync(new URL("../../../games/hollow/field/roads.json",import.meta.url),"utf8"));
for(const [width,...points] of Object.values(roads))floorLine(points,width);

// Bridges, stair landings and bends at the edge of a painted plate can
// leave a strip of grass or bare cliff between two pieces of the same road.
// Feather dirt into these short spans, without redrawing the stone stairs.
function joinRoad(points,width){
  const coverage=new Map();
  for(let k=1;k<points.length;k++){
    const [x,y]=points[k-1],[u,v]=points[k],dx=u-x,dy=v-y;
    region((x+u)/2,(y+v)/2,abs(dx)/2+width+8,abs(dy)/2+width+8,(i,j,n)=>{
      const t=clamp(((i-x)*dx+(j-y)*dy)/(dx*dx+dy*dy));
      const edge=width-hypot(i-x-dx*t,j-y-dy*t)+noise(i,j,9)*3+noise(i,j,3)*1.8;
      const fade=ease(clamp((edge+4)/11));
      if(fade>0)coverage.set(n,max(fade,coverage.get(n)||0));
    });
  }
  for(const [n,a] of coverage){
    const i=n%W,j=floor(n/W);
    const stone=noise(i*.7,j,4)*.083+noise(i,j,17)*.063+noise(i,j,1)*.03;
    const chip=noise(i*.6,j,2);
    const color=light(hex("e4ad70"),1+stone+(chip>.67?.09:chip<-.63?-.12:0));
    terrain[n]=blend(terrain[n],color,a);
  }
}
joinRoad([[1225,1135],[1268,1127],[1294,1154],[1318,1198]],29);
joinRoad([[1901,1425],[1909,1381],[1925,1338]],28);
joinRoad([[1571,1667],[1612,1681],[1653,1651]],20);
joinRoad([[1617,1754],[1654,1797],[1703,1802],[1784,1781]],14);
joinRoad([[1837,1527],[1813,1563],[1767,1589]],21);
joinRoad([[1859,1584],[1926,1615],[2015,1651]],19);
joinRoad([[1816,1920],[1860,1889],[1924,1880],[1996,1846]],24);
joinRoad([[2197,1902],[2250,1896]],26);
joinRoad([[2471,1896],[2518,1866],[2554,1825]],27);
joinRoad([[2197,1360],[2250,1360]],27);
joinRoad([[2710,1360],[2764,1350]],27);

// Protect the physical footprints even where a trail grazes a prop.
solid(450,951,17,9);
solid(975,526,18,18);
solid(1321,494,20,15);
solid(1519,465,19,9);
solid(1144,313,48,15);
solid(720,1156,11,8);
solid(1098,1156,11,8);
solid(3078,1093,76,17);
solid(1849,1714,27,14);
solid(1950,1716,49,16);
solid(2003,1767,37,24);
solid(1987,1774,45,17);
solid(1947,1805,72,17);
solid(1896,1827,47,16);

for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=y*W+x,a=terrain[i],red=a&255,g=a>>8&255,b=a>>16&255;
  const inWatch=x>785&&x<1068&&y>802&&y<1430;
  if(y>2163&&x>1600&&x<1850&&b>red*1.3&&g>red*1.3)material[i]|=255<<8;
  const inSpring=x>2940&&x<3260&&y>854&&y<1120;
  const inCourt=x>704&&x<1584&&y>201&&y<685;
  if(inWatch||inSpring||inCourt) {
    material[i]&=0xffff00ff;
    if((inWatch && (y<1090||y>1190) || inSpring || (inCourt && x>1410)) &&
       b>red*1.25 && g>red*1.35 && g>69)material[i]|=255<<8;
  }
  if(g>red*1.08&&g>b*1.08&&g>62)material[i]|=128<<16;
  else material[i]&=0xff00ffff;
  // Quantised, cooler shadows and warm sun. Keep the lightest ramp for the hero.
  const sun=(.92+.065*noise(x+y*.42,y*.65,127)+.05*noise(x,y,52));
  const v=clamp((g-55)/135);
  terrain[i]=rgb((red*sun*.96+6*(1-v))&248,(g*sun*.96+3)&248,(b*sun*.92+14*(1-v))&248);
}
writeFileSync(path("ground"),terrain);
writeFileSync(path("surfaces"),material);
