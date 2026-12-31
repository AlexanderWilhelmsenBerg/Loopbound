// npm ci --prefix scripts/hollow
// node art-source/hollow/field/greenroads/buildings.mjs [--check]
// Orthographic field plates. Contact is the centre of the sill at (144,224).
import {PNG} from '../../../../scripts/hollow/node_modules/pngjs/lib/png.js'
import {readFileSync,writeFileSync} from 'node:fs'

const W=288,H=240,atlas=new PNG({width:4*W,height:3*H})
const path=new URL('../../../../games/hollow/field/greenroads/buildings.png',import.meta.url)
const {round,floor,ceil,min,max,abs,cos,sin,sqrt,PI}=Math
let tile,seed,offset
function start(id){
  tile=id
  seed=47+id
  offset=(id%4*W+floor(id/4)*H*atlas.width)*4
}
function dice(n){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return floor(n*seed/4294967296)
}
const ink=0x241827,timber=0x905035,oak=0xb47140,bark=0x653839,plaster=0xe4bc80
const rust=0xa94e35,slate=0x536079,stone=0x938a84,bronze=0xd9913e,iron=0x565268
const cream=0xffe99d,leaf=0x6d9a34,pine=0x416335,blue=0x27706e,brick=0x965447
function mix(a,b,f){
  const pick=k=>round((a>>k&255)*(1-f)+(b>>k&255)*f)
  return (pick(16)<<16)|(pick(8)<<8)|pick(0)
}
function tint(c,n){return mix(c,n>0?0xffdf95:0x190f28,min(1,abs(n)/120))}
function px(x,y,c,alpha=255){
  x=round(x)
  y=round(y)
  if(x<1||x>=W-1||y<1||y>=H-1)throw Error('Tile '+tile+' outside gutter '+x+','+y)
  const p=offset+4*(atlas.width*y+x),d=atlas.data
  d[p]=c>>16
  d[p+1]=c>>8
  d[p+2]=c
  d[p+3]=alpha
}
function rect(x,y,w,h,c){
  for(let i=0;i<h;i++)for(let j=0;j<w;j++)px(x+j,y+i,c)
}
function line(x,y,u,v,c,d=1){
  const n=max(1,ceil(max(abs(u-x),abs(v-y))))
  for(let i=0;i<=n;i++)rect(x+(u-x)*i/n,y+(v-y)*i/n,d,d,c)
}
function chain(pts,c,d=1){
  for(let i=1;i<pts.length;i++)line(...pts[i-1],...pts[i],c,d)
}
function oval(x,y,a,b,c){
  for(let j=-b;j<=b;j++){
    const w=round(a*sqrt(1-j*j/(b*b)))
    rect(x-w,y+j,w*2+1,1,c)
  }
}
function poly(pts,c,edge){
  const ys=pts.map(p=>p[1])
  for(let j=min(...ys);j<=max(...ys);j++){
    let cuts=[]
    for(let i=0;i<pts.length;i++){
      const [x,y]=pts[i],[u,v]=pts[(i+1)%pts.length]
      if((y<=j&&v>j)||(v<=j&&y>j))cuts.push(round(x+(j-y)/(v-y)*(u-x)))
    }
    cuts.sort((a,b)=>a-b)
    for(let i=1;i<cuts.length;i+=2)rect(cuts[i-1],j,cuts[i]-cuts[i-1]+1,1,c)
  }
  if(edge)chain([...pts,pts[0]],edge)
}
function shade(x,y,w,h,k=55){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const p=offset+4*(atlas.width*round(y+j)+round(x+i)),d=atlas.data
    if(d[p+3])px(x+i,y+j,tint(d[p]<<16|d[p+1]<<8|d[p+2],-k*(1-j/h)),d[p+3])
  }
}
function bevel(x,y,w,h,c){
  rect(x-1,y-1,w+2,h+2,ink)
  rect(x,y,w,h,c)
  rect(x,y,w,1,tint(c,46))
  rect(x,y+1,1,h-2,tint(c,20))
  rect(x+w-1,y+1,1,h-1,tint(c,-26))
  rect(x,y+h-1,w-1,1,tint(c,-45))
}
function board(x,y,w,h,c=timber){
  bevel(x,y,w,h,c)
  for(let j=0;j<w*h/88;j++){
    const u=1+dice(w-2),v=1+dice(h-2)
    rect(x+u,y+v,w>h?min(w-u-1,2+dice(9)):1,w>h?1:min(h-v-1,2+dice(9)),tint(c,dice(24)-12))
  }
}
function brace(x,y,u,v,c=timber,n=5){
  line(x-1,y-1,u-1,v-1,ink,n+2)
  line(x,y,u,v,tint(c,-45),n)
  line(x,y,u,v,c,n-2)
  line(x,y,u,v,tint(c,38))
}
function lay(x,y,w,h,c=stone){
  for(let row=0;row<h;row+=10){
    const depth=min(h-row,10)
    for(let col=0;col<w;){
      let n=min(w-col,12+dice(13)-(col?0:dice(8)))
      if(w-col-n<6)n=w-col
      const k=tint(c,dice(25)-14-25*(row>h-17)-max(0,(col-w*.7)*.6))
      bevel(x+col,y+row,n-1,depth-1,k)
      for(let j=0;j<4;j++)rect(x+col+1+dice(n-4),y+row+1+dice(depth-3),2,1,tint(k,dice(29)-14))
      if(!dice(4))px(x+col,y+row,ink)
      col+=n
    }
  }
}
function stalk(x,y,h,c=bark){
  board(x-4,y,9,h,c)
  bevel(x-6,y,13,6,tint(c,10))
  bevel(x-6,y+h-10,13,10,tint(c,-8))
}
function flue(x,y,h){
  lay(x-11,y+2,22,h,brick)
  bevel(x-14,y+7,28,4,stone)
  bevel(x-15,y,30,6,stone)
  rect(x-10,y-1,20,3,ink)
}
function roundTop(x,y,r,h,c){
  oval(x,y+r,r,r,c)
  rect(x-r,y+r,2*r+1,h-r,c)
}
function glass(x,y,r=14,h=34,lit=true){
  const pane=lit?0xffb23a:0x449691
  roundTop(x+2,y+3,r,h,tint(bark,-46))
  roundTop(x,y,r,h,ink)
  roundTop(x,y+1,r-1,h-2,oak)
  roundTop(x,y+4,r-3,h-5,ink)
  roundTop(x,y+6,r-5,h-9,pane)
  for(let i=-r+6;i<=r-6;i++)for(let j=r;j<h-4;j++){
    let c=tint(pane,round(98*(j-r)/(h-r))-24)
    if(!((i+j)%8)||!((i-j)%8))c=tint(c,-40)
    px(x+i,y+j,c)
  }
  rect(x-1,y+4,3,h-4,ink)
  rect(x-r+3,y+r+3,2*r-5,2,ink)
  bevel(x-r-2,y+h-2,r*2+5,4,oak)
}
function entrance(x=144,base=215,c=blue){
  const y=base-66
  roundTop(x,y-4,25,70,ink)
  roundTop(x,y-3,24,69,oak)
  roundTop(x,y+3,19,63,ink)
  roundTop(x,y+6,17,60,tint(c,-35))
  for(let i=-16;i<=16;i++){
    const off=ceil(17-sqrt(17*17-i*i))
    rect(x+i,y+7+off,1,58-off,tint(c,(i+16)%6===0?-49:(i+16)%6===1?15:dice(12)-8))
  }
  for(const j of [28,56]){
    bevel(x-17,y+j,20,3,iron)
    px(x-3,y+j+1,plaster)
  }
  oval(x+10,y+42,4,4,ink)
  oval(x+10,y+41,3,3,bronze)
  px(x+9,y+39,cream)
  poly([[x,y+9],[x-7,y+18],[x,y+25],[x+7,y+18]],ink,oak)
  poly([[x,y+12],[x-4,y+18],[x,y+22],[x+4,y+18]],0xffc45f)
  for(let j=0;j<2;j++)bevel(x-25-j*5,base+j*5,50+j*10,4,stone)
}
function lantern(x,y){
  line(x,y-8,x,y,ink,2)
  bevel(x-6,y,13,16,iron)
  rect(x-4,y+3,9,11,0xff8e26)
  rect(x-2,y+4,5,9,0xffed81)
  rect(x-1,y+5,3,7,0xfffad6)
  poly([[x-8,y+2],[x,y-4],[x+8,y+2]],bronze,ink)
  bevel(x-7,y+15,15,3,timber)
}
function roof(x,y,w,h,c,inset=20){
  for(let j=0;j<h;j++){
    const edge=inset-round(j*inset/h+2*sin(j/h*PI))
    const offset=(floor(j/9)%2)*6
    for(let i=edge;i<=w-edge;i++){
      const col=(i+offset)%12
      const q=(floor((i+offset)/12)*131+floor(j/9)*63)%23-11
      const shade=[-25,3,5,4,2,0,-4,15,-35][j%9]+q-round(15*j/h)+floor(12*cos(i*PI/w))
      const v=(col===0?-22:col===1?9:0)+shade
      px(x+i,y+j,col===0&&j%9===8?ink:tint(c,v+(dice(6)-3)))
    }
  }
  for(const side of [-1,1]){
    const u=side<0?x:x+w-5
    brace(u+inset*-side,y,u,y+h,timber,5)
  }
  board(x-2,y+h-1,w+5,6,bark)
  board(x+inset-4,y-3,w-2*inset+10,5,c)
  shade(x+3,y+h+6,w-6,20,64)
}
function gable(x,y,r,h,c=plaster){
  poly([[x-r,y+h],[x,y],[x+r,y+h]],c,ink)
  for(const side of [-1,1]){
    for(let i=1;i<4;i++){
      const u=x+side*round(r*i/4)
      board(u-2,y+round(h*i/4),5,h-round(h*i/4),timber)
    }
    brace(x-4,y-5,x+r*side-4,y+h-3,timber,9)
    line(x-1,y-4,x+r*side,y+h,ink)
  }
  board(x-r-4,y+h,r*2+9,6,bark)
}
function flowers(x,y,count,c=0xd85551){
  for(let n=0;n<count;n++){
    const u=x+dice(29)-14,v=y-dice(12)
    line(u,v,u-1,y,pine)
    oval(u,v,3,2,tint(c,-42))
    rect(u-2,v-2,4,3,c)
    rect(u-1,v-2,2,2,cream)
  }
}
function clump(x,y,r,c=leaf){
  oval(x,y-2,r+1,max(2,round(r*.57)),0x273528)
  for(let k=0;k<r*4;k++){
    const u=dice(r*2)-r,v=round(sqrt(r*r-u*u)*.53)
    const j=dice(v+1)
    const colour=tint(c,dice(52)+j*3-45)
    oval(x+u,y-j-3,2,2,colour)
    rect(x+u-1,y-j-5,2,1,tint(colour,22))
  }
}
function ivy(x,y,h){
  for(let i=0;i<h;i+=2){
    const u=x+round(2.5*sin(.22*i))
    rect(u,y+i,2,2,pine)
    const d=i%4===0?1:-1
    oval(u+3*d,y+i+1,4,2,0x354029)
    oval(u+3*d,y+i-1,3,2,tint(leaf,dice(30)-26))
    px(u+4*d,y+i-2,0xacc54c)
  }
  clump(x,y+2,12)
}
function logs(x,y,n){
  for(let j=0;j<n;j++){
    for(let i=0;i<n-j;i++){
      const p=x+11*i+5*j,q=y-9*j
      board(p,q-5,13,10,timber)
      oval(p,q,6,6,ink)
      oval(p,q,5,5,tint(plaster,-dice(24)))
      oval(p,q,3,3,bark)
      oval(p,q,2,2,oak)
    }
  }
}
function straw(x,y,r){
  for(let j=-r;j<r;j++){
    const a=y-round(sqrt(r*r-j*j)*1.08)
    line(x+j,y,x+j,a,tint(0xd79832,dice(35)-17-j*.7),1)
    px(x+j,a,cream)
  }
  for(const i of [-.37,.4])rect(x+round(r*i),y-r,3,r,bark)
  rect(x-r,y,r*2,3,0x64341f)
}
function cask(x,y,r=14){
  const h=r*2+4
  for(let j=0;j<h;j++){
    const a=r-2+round(sin(PI*j/h)*3)
    for(let i=-a;i<=a;i++)px(x+i,y-h+j,abs(i)===a?ink:tint(oak,-i*2-abs(i)*2-((i+a)%5===0?34:0)))
  }
  for(const off of [6,h-7])bevel(x-r-1,y-h+off,r*2+3,4,iron)
  oval(x,y-h,r,5,ink)
  oval(x,y-h,r-1,4,oak)
  oval(x,y-h,r-3,3,bark)
  for(let i=-r+7;i<r-4;i+=5)rect(x+i,y-h-2,2,5,timber)
}

// The log hauler keeps a winter stack and antlers over the lintel.
start(0)
lay(39,185,210,30)
for(let i=0;i<8;i++){
  board(37,109+11*i,214,10,tint(oak,-dice(21)))
  for(const x of [42,246]){
    const y=114+11*i
    oval(x,y,7,6,ink)
    oval(x,y,6,5,plaster)
    oval(x,y,4,3,timber)
    oval(x,y,2,2,oak)
  }
}
flue(207,44,65)
roof(17,68,254,61,0x804231,35)
for(const x of [82,207]){
  glass(x,146,15,37)
  for(const d of [-1,1])board(x+d*21-3,151,7,30,blue)
}
for(const x of [111,177])stalk(x,130,83)
entrance(144,215,0x775336)
gable(144,68,55,65,0xb47b45)
for(const side of [-1,1]){
  const a=side*16
  brace(142,120,143+a,109,plaster,3)
  brace(143+a,109,143+a*1.2,96,plaster,3)
  brace(143+a,110,143+a*1.85,104,plaster,3)
  brace(143+a,110,143+a*.5,101,plaster,2)
}
oval(144,118,6,8,cream)
oval(144,121,3,3,oak)
shade(68,135,150,15,49)
lantern(106,147)
logs(34,214,5)
cask(211,217,13)
clump(238,214,17)
clump(72,219,11)
ivy(50,126,30)
ivy(62,127,15)
for(const x of [183,188,193]){
  line(x,142,x+2,158,0x7d9832)
  oval(x,158,2,4,0xc7432b)
  px(x,157,0xff983e)
}

// Moss cottage. A thick turf cap grows over the shingle courses.
start(1)
lay(58,111,173,100,plaster)
lay(57,195,175,20)
flue(96,38,73)
roof(37,64,212,74,pine,53)
for(const x of [62,111,177,226])stalk(x,139,64)
for(const x of [86,203]){
  glass(x,147,14,35)
  board(x-20,181,40,8,bark)
  flowers(x,180,14)
}
entrance(144,215,0x387b64)
gable(144,21,62,113,plaster)
glass(144,79,17,40)
for(const side of [-1,1]){
  for(let j=0;j<=16;j++)clump(144+side*round(j*3.9),25+7*j,7+dice(5))
  for(let j=0;j<=4;j++)clump(144+side*(63+10*j),139+dice(4),10)
  for(const j of [70,90,102])ivy(144+side*j,141,7+dice(27))
}
shade(61,148,171,18,45)
lantern(176,150)
for(const x of [59,75,96,207,228]){
  clump(x,213,14+dice(6))
  flowers(x,208,7,x===75?0xb684ce:0xff985e)
}

// Stilt house. The rails end either side of the ladder, and the drying
// line stays above the walkway.
start(2)
for(const x of [54,105,183,234])stalk(x,131,86)
brace(56,209,97,166,bark)
brace(227,209,185,166,bark)
for(let i=0;i<20;i++)board(54+9*i,110,8,70,tint(0x467878,dice(30)-15))
flue(193,62,50)
roof(31,83,227,46,0x30637a,20)
for(const x of [63,220])brace(x,126,x+2,134,bark,4)
for(const x of [79,211])glass(x,134,15,32)
for(const x of [55,111,178,234])stalk(x,130,53)
shade(55,130,176,13)
entrance(144,181,0x955630)
for(let i=0;i<4;i++)board(39-i,175+5*i,211+2*i,4,oak)
for(const x of [43,107,180,245])stalk(x,159,38)
for(const x of [44,181])board(x,159,65,4,timber)
for(let i=0;i<5;i++)board(115-2*i,192+6*i,58+4*i,5,timber)
bevel(105,221,78,3,oak)
for(const side of [-1,1])brace(141+side*28,189,141+side*41,218,oak,5)
for(let i=0;i<6;i++){
  const x=48+10*i,y=161
  line(x,y,x+8,y+21,0xdeb980)
  line(x+7,y,x,y+21,0xdeb980)
}
for(const y of [169,177])rect(46,y,62,1,0xdeb980)
for(const x of [185,202,219,236]){
  const y=170+dice(5)
  line(x,161,x,y,ink)
  oval(x,y,5,8,ink)
  oval(x,y-1,4,7,0x5a958c)
  oval(x-1,y+1,2,5,0xbfceaf)
  px(x-1,y+3,ink)
  poly([[x,y-6],[x-4,y-10],[x+4,y-10]],0xaeb7af,ink)
}
lantern(110,134)
ivy(232,125,20)
cask(72,223,11)

// Family farm. Limewash, open shutters and a basket of apples at the door.
start(3)
lay(34,188,220,30)
rect(38,85,212,109,plaster)
for(const x of [42,98,144,190,246])stalk(x,100,100)
for(const y of [140,188])board(34,y,220,7)
for(const side of [-1,1]){
  brace(141+side*57,182,141+side*98,134,timber)
  brace(141+side*100,182,141+side*60,134,timber)
}
flue(59,38,82)
roof(22,58,244,56,rust,18)
gable(144,33,54,78,plaster)
glass(144,70,13,34)
for(const x of [73,214]){
  glass(x,144,16,36)
  for(const d of [-1,1])board(x+d*23-4,149,9,29,0x46795d)
  for(let i=0;i<4;i++)for(const side of [-1,1])rect(x+side*23-2,152+i*6,4,2,pine)
  board(x-19,180,38,6,oak)
  flowers(x,177,8)
}
entrance(144,215,0x8e3929)
roof(101,118,86,21,rust,13)
for(const x of [107,181])stalk(x,145,68)
shade(103,145,83,19,56)
lantern(181,159)
cask(77,219,15)
for(let i=0;i<22;i++)oval(68+dice(20),183-dice(7),3,3,dice(3)?0xbd3032:0x8ab23d)
straw(220,213,22)
clump(240,212,16)
clump(34,216,21)
ivy(43,117,30)
ivy(244,114,46)
ivy(229,116,18)

// Settler granary. A gambrel roof, ventilated cupola and sliding doors.
start(4)
lay(33,194,222,20)
for(let j=0;j<22;j++)board(35+j*10,104,9,100,tint(0xa74032,dice(22)-15))
for(const x of [38,98,190,250])stalk(x,112,99,oak)
for(const y of [123,193])board(34,y,221,7,oak)
lay(120,37,48,40,plaster)
for(let i=0;i<4;i++)board(129,43+i*5,30,4,bark)
roof(113,22,62,15,slate,11)
roof(60,64,168,31,slate,33)
roof(21,91,246,33,slate,37)
gable(144,49,57,74,0xac5337)
for(let i=0;i<5;i++)board(127,86+i*6,34,4,oak)
for(const x of [66,222])glass(x,144,12,30)
rect(99,133,91,81,ink)
for(const x of [103,146]){
  for(let j=0;j<5;j++)board(x+8*j,137,7,73,brick)
  for(const y of [140,204])board(x-1,y,42,5,oak)
  brace(x+1,145,x+34,201,oak)
  brace(x+34,145,x+1,201,oak)
}
bevel(99,213,90,5,bark)
bevel(94,219,100,4,oak)
straw(54,210,19)
straw(84,213,15)
straw(72,196,13)
cask(236,216,16)
shade(42,132,201,18,57)
lantern(191,143)

function rubble(x,y,r){
  const a=round(.5*r)
  poly([[x-r,y-1],[x-r+a,y-a-2],[x+r-2,y-a],[x+r,y+1],[x+2,y+3]],tint(stone,-19),ink)
  line(x-r+a,y-a-1,x+r-3,y-a+1,tint(stone,42),2)
  rect(x+r-4,y-1,3,2,bark)
}
function dial(x,y,r,c=bronze){
  for(const [d,k] of [[1,ink],[.93,c],[.84,ink],[.77,pine],[.64,ink],[.5,blue]]){
    oval(x,y,round(r*d),round(r*d),k)
  }
  for(let i=0;i<8;i++){
    const a=i*PI*.25
    const p=(d,t)=>[x+round(r*(cos(a)*d+sin(a)*t)),y+round(r*(sin(a)*d-cos(a)*t))]
    poly([p(.85,0),p(.21,.16),p(.1,0),p(.21,-.16)],i%2?plaster:c,ink)
  }
  oval(x,y,4,4,ink)
  oval(x,y,2,2,cream)
}
// Avel's gate is freestanding. Its central strip remains clear below the arch.
start(5)
for(const side of [-1,1]){
  const x=144+side*65
  lay(x-18,109,36,100,0x958878)
  for(const y of [114,190,200,207])bevel(x-24,y,48,8,stone)
  bevel(x-28,215,56,8,stone)
  for(const dx of [-11,10])bevel(x+dx,125,5,59,stone)
  for(const dx of [-5,0,5])line(x+dx,132,x+dx,180,tint(stone,-40))
  lay(x-25,85,52,30,stone)
  if(side<0)lay(x-19,65,34,20,stone)
  else lay(x-8,76,26,10,stone)
}
for(let i=0;i<13;i++){
  const p=(a,r)=>[144+round(cos((a/13)*PI)*r),113-round(sin((a/13)*PI)*r)]
  const rise=79+dice(9)
  poly([p(i,46),p(i,rise),p(i+1,rise-1),p(i+1,46)],tint(stone,-dice(25)),ink)
  poly([p(i+.04,56),p(i+.04,rise-2),p(i+.96,rise-3),p(i+.96,56)],tint(stone,13-dice(20)),ink)
  line(...p(i+.1,rise-3),...p(i+.9,rise-4),plaster)
  poly([p(i+.2,58),p(i+.28,62),p(i+.5,63),p(i+.58,62),p(i+.44,58)],tint(stone,-26))
}
poly([[127,27],[161,27],[154,68],[134,68]],stone,ink)
dial(144,48,16)
for(const x of [57,211])clump(x,213,23)
for(const x of [59,188])shade(x,122,44,19,56)
for(const [x,y,h] of [[60,78,54],[77,74,11],[102,45,43],[116,39,28],[182,49,20],[221,107,66],[208,105,31]])ivy(x,y,h)
for(const x of [33,83,195,243])rubble(x,218,9+dice(5))
flowers(68,206,6)
flowers(224,216,5,0xa69adc)

// A dovecote in the broken crown, one last colour on the wall.
start(6)
lay(83,71,122,140,stone)
lay(79,58,43,20)
lay(138,46,64,30)
lay(163,26,37,20)
lay(190,18,14,10)
lay(82,43,22,20)
for(const y of [74,118,195,205,215]){
  const r=y===215?73:67
  bevel(144-r,y,r*2,8,tint(stone,-7))
  shade(85,y+9,118,9)
}
for(const x of [94,185])lay(x-8,128,18,70)
for(const x of [110,145,181]){
  roundTop(x,86,6,28,ink)
  roundTop(x,88,4,24,0x42344a)
  rect(x-2,92,5,19,ink)
}
for(let x=176;x<204;x++)shade(x,84,1,112,(x-176)*3)
roundTop(144,132,29,84,ink)
roundTop(144,134,27,80,0x655763)
roundTop(144,140,22,74,ink)
for(const x of [107,182])bevel(x,152,6,57,stone)
for(let j=0;j<6;j++)board(125+7*j,154,6,58,tint(bark,-dice(35)))
for(const y of [162,192])board(123,y,44,6,bark)
brace(127,194,159,161,oak)
chain([[168,64],[164,72],[170,80],[162,88],[166,98],[159,106],[160,115]],ink,2)
chain([[117,123],[119,134],[105,146],[110,152],[101,165],[104,179]],ink,2)
bevel(201,59,5,48,iron)
brace(203,73,242,71,bark,4)
poly([[214,77],[241,77],[241,115],[236,114],[234,121],[229,118],[221,126],[220,117],[214,126]],0x963748,ink)
line(216,80,216,117,bronze,2)
line(238,79,238,109,bronze)
dial(227,94,10)
for(const [x,y,h] of [[94,48,39],[158,46,35],[193,30,32],[88,78,96],[101,79,47],[92,123,34],[185,123,29],[193,123,69],[174,122,12]])ivy(x,y,h)
for(const x of [80,106,187,214])clump(x,213,14+dice(7))
for(const x of [59,87,175,225])rubble(x,218,14)
flowers(81,211,7,0xdd8fba)

// The wayside shrine repeats the old eight-pointed survey emblem.
start(7)
for(let k=0;k<4;k++)bevel(71+k*7,215-k*9,146-k*14,8,tint(stone,4*k))
lay(98,93,92,90,stone)
for(const x of [97,191]){
  bevel(x-9,101,18,80,stone)
  bevel(x-4,108,8,67,0x65827c)
  for(const y of [107,167,175])bevel(x-13,y,26,8,stone)
}
roof(66,76,156,27,0x47705c,37)
roof(82,53,124,22,0x395961,41)
gable(144,29,47,58,0x70827a,bark)
dial(144,67,16)
dial(144,133,36,0xdfad57)
shade(99,110,95,24)
bevel(116,166,56,15,stone)
for(const x of [128,141,150,160]){
  board(x-2,155,5,12,0xf5d477)
  oval(x,152,3,4,0xfa8821)
  rect(x,151,2,4,cream)
}
for(const side of [-1,1]){
  for(let i=0;i<5;i++)clump(144+side*(42+6*i),85+dice(10),9)
  ivy(144+side*53,92,48)
  ivy(144+side*65,97,22)
  clump(144+side*64,211,17)
  flowers(144+side*59,208,11,0xf8a4b9)
}
for(let i=0;i<7;i++)oval(117+dice(55),186+dice(23),2,2,0xffc253)

function crate(x,y,w,h){
  rect(x,y,w,h,ink)
  for(let i=0;i+5<=w;i+=6)board(x+i,y,5,h,oak)
  for(const dx of [x,x+w-5])board(dx,y,5,h,timber)
  for(const dy of [y,y+h-5])board(x,dy,w,5,timber)
  brace(x+3,y+3,x+w-7,y+h-6,plaster,4)
  for(const i of [3,w-5])for(const j of [2,h-3])px(x+i,y+j,cream)
}
function rock(x,y,r,h,c){
  const pts=[[x-r,y-8],[x-r+3,y-round(.7*h)],[x-round(.35*r),y-h],[x+round(.48*r),y-h+dice(5)],[x+r-5,y-round(.75*h)],[x+r,y-6],[x+round(.51*r),y+1],[x-round(.73*r),y]]
  poly(pts,tint(c,-5-dice(23)),ink)
  const a=[x-round(.31*r),y-round(.65*h)],b=[x+round(.52*r),y-round(.71*h)]
  poly([pts[1],pts[2],pts[3],pts[4],b,a],tint(c,15+dice(15)),ink)
  poly([pts[4],pts[5],pts[6],b],tint(c,-39),ink)
  line(...a,...b,tint(c,-51))
  line(pts[2][0],pts[2][1]+1,pts[3][0],pts[3][1]+1,tint(c,50))
  for(let i=0;i<r*.5;i++)rect(x-r+8+dice(r),y-6-dice(h*.4),2+dice(4),1,tint(c,dice(50)-39))
}
// Scree and roots soften the quarry cut. The braces give way to darkness.
start(8)
poly([[41,203],[57,115],[97,77],[181,91],[229,124],[245,201]],0x43414d,ink)
for(const [x,y,w,h] of [[137,127,56,64],[86,136,35,58],[55,167,31,50],[62,201,40,55],[212,174,38,63],[193,141,32,54],[224,204,38,55],[99,110,35,34],[166,111,41,52]])rock(x,y,w,h,0x6e7080)
for(let i=0;i<6;i++){
  const left=88+i*6,top=109+i*8,w=112-i*12
  rect(left,top,w,104-i*8,tint(0x49475b,-i*17))
}
for(let j=0;j<11;j++){
  const a=round(41*sin(j/10*PI*.5))
  const y=179+4*j
  rect(144-a,y,2*a,4,tint(0x614552,(j-9)*6))
  for(const dx of [-.65,.65])rect(144+round(a*dx),y,4,4,tint(bark,(j-9)*5))
  if(j%2===0)rect(144-a,y,2*a,2,tint(oak,(j-9)*7))
}
for(const side of [-1,1]){
  const x=144+side*52
  board(x-9,108,18,102,oak)
  for(const y of [122,185,202])bevel(x-11,y,22,8,iron)
  brace(x-4,147,x-4-27*side,113,oak,10)
  rock(144+side*96,207,32,31,stone)
  clump(144+side*88,207,19)
  rubble(144+side*80,218,12)
}
board(75,100,138,14,timber)
for(const x of [90,193])bevel(x-3,97,10,20,iron)
for(const x of [80,94,125,167,192])clump(x,91,12)
for(const x of [64,188,210])ivy(x,103,22+dice(22))
for(const x of [37,58,191,207,240])clump(x,143+dice(10),9)
for(let i=0;i<11;i++){
  const u=93+dice(106)
  clump(u,85-round(16*cos((u-145)*.028))+dice(5),7+dice(8))
}
for(let i=0;i<32;i++){
  const u=dice(2)?39+dice(34):212+dice(30)
  const y=121+dice(64)
  if(u<51&&y<140)continue
  rect(u,y,dice(6)+2,1,0x4c4453)
  rect(u,y-1,2,1,stone)
}
for(const x of [74,183])shade(x,116,26,28)
lantern(102,139)
crate(56,173,29,36)
cask(219,217,13)
for(const x of [180,184,188])line(x,103,x-3,110,cream)
rubble(99,218,9)
rubble(201,220,7)

// A cellar fitted into a ruined foundation. Twin open lids and exposed
// steps distinguish the hidden way below from an ordinary supply pile.
start(9)
lay(85,144,119,50)
lay(94,128,54,20)
lay(168,132,30,20)
ivy(107,135,25)
clump(193,137,14)
poly([[99,157],[188,157],[211,223],[76,223]],ink,ink)
for(let i=0;i<7;i++){
  const w=32+i*4,y=169+i*8
  board(144-w,y,w*2,7,tint(timber,i*11-80))
  rect(144-w+1,y+1,w*2-2,2,tint(stone,i*14-83))
}
for(const side of [-1,1]){
  const pt=(i,y)=>[144+side*i,y]
  poly([pt(44,157),pt(63,220),pt(86,182),pt(57,133)],oak,ink)
  for(let i=0;i<4;i++)brace(...pt(41+4*i,153-6*i),...pt(59+6*i,216-9*i),i%2?oak:timber,5)
  for(let i=0;i<2;i++)brace(...pt(44+13*i,167+35*i),...pt(64+14*i,141+29*i),iron,4)
  brace(...pt(40,156),...pt(62,219),bark,5)
  clump(...pt(77,210),14)
  rubble(...pt(85,216),10)
}
bevel(79,220,130,4,stone)
lantern(147,138)
for(const dx of [126,130,134])line(dx,148,dx-3,155,cream)

// Numbered cargo. Three chalk cuts are the mark at the other entrance.
start(10)
cask(96,197,17)
cask(132,189,18)
crate(157,146,48,46)
crate(109,171,43,39)
crate(127,186,44,36)
cask(88,220,15)
cask(191,221,17)
cask(111,222,12)
for(let i=0;i<3;i++){
  const x=137+10*i
  oval(x,174,4,9,ink)
  oval(x,174,3,7,0x348d84)
  rect(x-1,159,3,12,blue)
  rect(x-2,157,5,4,oak)
  px(x-2,170,cream)
}
for(const x of [139,143,147])line(x,201,x-4,210,cream)
poly([[164,142],[180,140],[190,146],[187,165],[182,164],[179,169],[171,170],[169,153]],0x813542,ink)
line(169,149,172,167,0xc95145,2)
line(180,153,179,163,0xc95145,2)
line(171,166,184,162,bronze,2)
oval(144,223,8,1,tint(stone,-65))

// A field well. The beam carries both a spindle and an iron windlass.
start(11)
for(const x of [104,184])stalk(x,113,88)
for(let row=0;row<3;row++){
  const y=211-row*11
  for(let i=0;i<6;i++){
    const h=round(3*abs(i-2.5))
    bevel(98+i*15,y-h,15,11,tint(stone,9-i*5))
  }
}
oval(143,186,48,13,ink)
oval(143,185,47,12,stone)
oval(143,185,35,8,ink)
oval(143,188,30,4,0x21535b)
rect(125,188,12,1,0x60b5ae)
for(let j=0;j<12;j++){
  const u=cos(j*PI/6),v=sin(j*PI/6)
  line(143+35*u,185+8*v,143+46*u,185+12*v,ink)
}
board(95,145,104,8,bark)
for(let i=0;i<8;i++)board(131+3*i,142,2,14,plaster)
line(147,154,147,188,plaster,2)
line(149,154,149,188,bark)
oval(199,149,7,7,ink)
oval(199,149,5,5,iron)
brace(198,148,197,167,oak,4)
bevel(194,166,12,4,iron)
roof(83,78,122,38,slate,29)
gable(144,68,32,49,plaster)
dial(144,101,9)
ivy(97,117,18)
ivy(186,118,30)
clump(103,213,14)
flowers(100,207,6)
cask(181,220,10)
bevel(118,219,49,4,stone)
shade(104,122,80,25,46)

// Keep the canopy projection off the collision footprint. An eight-pixel
// transparent skirt around the lowest contacts anchors props to any floor.
for(let id=0;id<12;id++){
  start(id)
  for(let x=1;x<W-1;x++){
    for(let y=H-2;y>=188;y--){
      if(atlas.data[offset+4*(y*atlas.width+x)+3]===255){
        for(let i=1;i<=8;i++)px(x,y+i,0x1b1228,round((9-i)*14))
        break
      }
    }
  }
  const alpha=(x,y)=>atlas.data[offset+4*(y*atlas.width+x)+3]
  const foot=id===5?79:144
  if(alpha(foot,222)!==255||alpha(foot,226)===255)throw Error('Sill moved at '+id)
  if(id===5){
    for(let y=90;y<=224;y++)for(let x=109;x<=179;x++){
      if(alpha(x,y)===255)throw Error('Blocked archway at '+x+','+y)
    }
  }
}
if(process.argv.includes('--check')){
  const old=PNG.sync.read(readFileSync(path))
  if(old.width!==atlas.width||old.height!==atlas.height||!old.data.equals(atlas.data))
    throw Error('Rebake the Greenroads building plates')
  console.log('Greenroads buildings verified: 12 plates, door sills and arch clearance')
}else writeFileSync(path,PNG.sync.write(atlas))
