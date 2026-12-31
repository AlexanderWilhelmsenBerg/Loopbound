// npm ci --prefix scripts/hollow
// node art-source/hollow/field/schools/bake.mjs [--check]
// Nine 384 x 288 orthographic front plates. Set the feet at (192, 272).
import { PNG } from '../../../../scripts/hollow/node_modules/pngjs/lib/png.js'
import { readFileSync, writeFileSync } from 'node:fs'

const W=384, H=288
let out=new PNG({width:9*W,height:H})
const {floor,round,sin,cos,PI,sqrt}=Math
let start,seed
function cell(index) { start=index*W; seed=1342+index }
function rnd(n) {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return floor(seed*n/4294967296)
}
const ink=0x251b24, wood=0x79503a, gold=0xc38a40, cream=0xd8be97, stone=0xa49385,
      blue=0x3e6273, black=0x55505b, sage=0x47725c, slate=0x454354, red=0x984c36
function val(c,v) {
  const ch=b=>Math.max(0,Math.min(255,(c>>b&255)+round(v)))
  return ch(16)*65536+ch(8)*256+ch(0)
}
function px(x,y,c) {
  x=round(x); y=round(y)
  if(x<0||x>=W||y<0||y>=H) throw Error('outside cell '+start/W+': '+x+', '+y)
  const i=(y*out.width+x+start)*4
  out.data[i]=c>>16; out.data[i+1]=c>>8; out.data[i+2]=c; out.data[i+3]=255
}
// Local occlusion from projecting rooflines, casings, stair treads and trim.
function shade(x,y,w,h,level=.25,falloff=true) {
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const k=(round(y+j)*out.width+start+round(x+i))*4
    if(!out.data[k+3]) continue
    const f=level*(falloff?1-j/h:1)
    for(let b=0;b<3;b++) out.data[k+b]+=round(((b===2?34:19)-out.data[k+b])*f)
  }
}
function rect(x,y,w,h,c) {
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) px(x+i,y+j,c)
}
function line(x,y,a,b,c,t=1) {
  const n=Math.ceil(Math.max(Math.abs(a-x),Math.abs(b-y)))||1
  for(let i=0;i<=n;i++) rect(x+i*(a-x)/n,y+i*(b-y)/n,t,t,c)
}
function box(x,y,w,h,c) {
  shade(x+2,y+h,w+1,Math.min(8,Math.ceil(h/2)+2),.35)
  shade(x+w,y+2,3,h,.2,false)
  rect(x-1,y-1,w+2,h+2,ink)
  rect(x,y,w,h,c)
  rect(x,y,w,1,val(c,43)); rect(x,y,1,h,val(c,24))
  rect(x+w-1,y,1,h,val(c,-33)); rect(x,y+h-1,w,1,val(c,-39))
}
function oval(x,y,w,h,c) {
  for(let i=-h;i<=h;i++) {
    const r=round(w*sqrt(1-(i/h)**2))
    rect(x-r,y+i,2*r+1,1,c)
  }
}
function gem(x,y,w,h,c) {
  for(let i=-h;i<=h;i++) {
    const r=round(w*(1-Math.abs(i/h)))
    rect(x-r,y+i,r+1,1,val(c,28-i*2)); rect(x+1,y+i,r,1,val(c,-26-i*2))
  }
  px(x-1,y-1,0xfff5ca)
}
function wall(x,y,w,h,c=stone) {
  shade(x+w,y+4,6,h-4,.27,false)
  shade(x+w+6,y+10,5,h-10,.13,false)
  rect(x-1,y-1,w+2,h+2,ink)
  rect(x,y,w,h,val(c,-47))
  for(let a=0;a<h;a+=8) {
    for(let b=0;b<w;) {
      const t=Math.min(14+rnd(11)-(b===0?rnd(10):0),w-b),m=Math.min(8,h-a)
      const k=val(c,rnd(19)-10-35*Math.max(0,1-a/18)-(b>w*.76?13:0)-24*(a>h-17))
      rect(x+b,y+a,t-1,m-1,k)
      rect(x+b,y+a,t-1,1,val(k,19))
      for(let i=0;i<4;i++) px(x+b+rnd(t),y+a+rnd(m),val(k,rnd(35)-21))
      b+=t
    }
  }
  shade(x+w-12,y,8,h,.11,false)
  rect(x+w-4,y,4,h,val(c,-47))
  rect(x,y,1,h,val(c,15))
}
function post(x,y,h,c=wood,w=8) {
  box(x-w/2,y,w,h,c)
  for(let i=0;i<h/4;i++) rect(x-w/2+2+rnd(w-4),y+rnd(h-6),1,3,val(c,rnd(28)-18))
  shade(x-w/2,y+6,w,12,.39)
  shade(x+round(w/6),y,round(w/3),h,.25,false)
  rect(x-w/2+2,y+5,1,h-9,val(c,32))
  box(x-w/2-2,y,w+4,5,val(c,8))
  box(x-w/2-2,y+h-8,w+4,8,val(c,-11))
}
function roof(x,y,w,h,c=slate,inset=20) {
  // Short overlapping tile courses across the front of a hipped roof.
  for(let i=0;i<h;i+=7) {
    const thick=Math.min(7,h-i)
    for(let k=-((i/7)%2)*6;k<w;k+=12) {
      const shade=rnd(21)-11-i/h*19-(k>w*.78?9:0)
      for(let j=0;j<thick;j++) {
        const edge=round(inset*(1-(i+j)/h)),a=Math.max(edge,k),b=Math.min(w-edge,k+12)
        if(b<=a) continue
        const tint=val(c,shade+[-27,-9,1,4,7,14,-22][j])
        rect(x+a,y+i+j,b-a,1,tint)
        if(j<6) {
          px(x+a,y+i+j,val(tint,-16))
          if(b-a>4&&rnd(2)) px(x+a+1+rnd(b-a-1),y+i+j,val(tint,9))
        }
      }
    }
  }
  const flecks=round(w*h/85)
  for(let i=0;i<flecks;i++) {
    const j=rnd(h),edge=round(inset*(1-j/h))+3
    if(w-2*edge<5) continue
    const k=edge+rnd(w-2*edge-4)
    rect(x+k,y+j,1+rnd(4),1,val(c,rnd(41)-22))
    if(i%13===2) {
      px(x+k+1,y+j,0x696543)
      rect(x+k,y+j+1,3,1,0x4e543a)
    }
  }
  for(const d of [-1,1]) {
    const a=x+w/2+d*w/2
    line(a-inset*d-2,y,a-2,y+h,ink,5)
    line(a-inset*d-1,y,a-1,y+h,val(c,14),3)
    line(a-inset*d-1,y,a-1,y+h,val(c,47))
  }
  box(x+inset-2,y-3,w-inset*2+5,5,val(c,9))
  for(let k=x+inset+8;k<x+w-inset-5;k+=11) {
    rect(k,y-3,1,5,val(c,-18))
    rect(k-1,y-3,1,5,val(c,36))
  }
  box(x-3,y+h,w+7,5,val(wood,-16))
  for(let i=x+4;i<x+w-4;i+=13) box(i,y+h+5,5,4,wood)
  shade(x,y+h+6,w,13,.46)
}
function arch(x,y,r,h,c) {
  oval(x,y+r,r,r,c)
  rect(x-r,y+r,2*r+1,h-r,c)
}
function opening(x,y,r,h,c,trim,glass) {
  shade(x+r,y+r,5,h-r,.21,false)
  arch(x,y,r,h,ink)
  arch(x,y+1,r-1,h-2,trim)
  for(let a=0;a<=12;a++) {
    const k=PI*a/12
    line(x+cos(k)*r,y+r-sin(k)*r,x+cos(k)*(r-4),y+r-sin(k)*(r-4),val(trim,-49))
  }
  arch(x,y+4,r-4,h-5,ink)
  arch(x,y+6,r-6,h-8,c)
  if(glass) {
    for(let b=7;b<h-3;b++) {
      const l=b<r?floor(sqrt((r-6)**2-(b-r)**2)):r-6
      for(let k=-l;k<=l;k++)
        px(x+k,y+b,k%7===0||b%11===4?val(wood,-29):val(glass,9-b*.7+rnd(32)-15-(Math.abs(k)>l-3?36:0)-34*(b<13)))
    }
  }
  shade(x-r+4,y+4,r*2-7,10,.34)
  for(let j=r+6;j<h-2;j+=9) {
    rect(x-r+1,y+j,3,1,val(trim,-35)); rect(x+r-3,y+j,3,1,val(trim,-47))
  }
  box(x-r-2,y+h,2*r+5,4,trim)
}
function win(x,y,r=13,h=36,trim=cream,c=0xe3a655) {
  opening(x,y,r,h,0x493234,trim,c)
}
function door(y=183,c=stone,paint=wood) {
  wall(158,254,68,18,c)
  box(155,265,74,6,val(c,11))
  box(160,258,64,5,val(c,7))
  box(166,251,52,5,val(c,4))
  opening(192,y,25,69+183-y,paint,c)
  for(let i=-18;i<19;i+=6) {
    const top=y+26-round(sqrt(19**2-i*i))
    rect(192+i,top,1,251-top,val(paint,-32))
    rect(193+i,top,1,251-top,val(paint,14))
  }
  shade(173,y+9,39,15,.41)
  shade(173,242,39,10,.20,false)
  for(const d of [-1,1]) {
    for(const q of [210,249]) rect(192+(d>0?2:-18),q,17,1,val(paint,-31))
    for(const q of [218,244]) rect(192+(d>0?2:-18),q+1,17,1,val(paint,-21))
  }
  rect(192,y+7,1,245-y,ink)
  for(const d of [-1,1]) {
    const a=192+d*9-6
    box(a,y+23,13,9,val(paint,-10))
    for(let j=0;j<3;j++) rect(a+2+j*4,y+25,1,5,gold)
    for(const h of [218,244]) box(192+d*13-4,h,9,2,black)
    oval(192+d*5,232,2,3,ink); gem(192+d*5,231,2,2,gold)
  }
  box(188,y-2,9,8,val(c,31))
  // Brass sconces bracket the common player threshold.
  for(const x of [159,225]) {
    box(x-2,205,5,10,val(wood,-21))
    oval(x,209,6,7,ink)
    box(x-4,205,9,10,gold)
    rect(x-2,206,5,7,0xffc54b)
    rect(x-1,207,3,4,0xffed9a)
    box(x-5,202,11,3,val(wood,-9))
    gem(x,201,4,3,gold)
    rect(x,206,1,8,0xa76828)
    box(x-3,215,7,3,wood)
  }
}
function flag(x,y,c,h=45) {
  shade(x+3,y+2,12,h+4,.38,false)
  rect(x-10,y,21,h,ink); rect(x-9,y,19,h-1,c)
  gem(x,y+h-1,10,8,c)
  for(let a=0;a<h;a++) {
    rect(x-5,y+a,2,1,val(c,12))
    rect(x+3,y+a,2,1,val(c,-13))
  }
  for(const d of [-1,1]) rect(x+d*7,y,1,h,gold)
  gem(x,y+17,6,10,gold); gem(x,y+17,3,6,c)
  box(x-13,y-2,27,3,gold)
}
function bush(x,y,r,flower=0) {
  oval(x,y,r,r-4,0x263429)
  for(let i=0;i<r*3;i++) {
    const k=rnd(2*r)-r,dy=floor(sqrt(r*r-k*k)),b=rnd(dy+1)
    const tone=val(0x546d34,b*2+k*(-1.2)+rnd(41)-24)
    rect(x+k,y-b,3,3,tone)
    rect(x+k+1,y-b-1,2,1,val(tone,30))
    if(flower&&rnd(11)===2) gem(x+k,y-b,2,2,flower)
  }
}
function finial(x,y,c=gold) {
  line(x,y,x,y-18,ink,2)
  gem(x,y-13,4,7,c)
  box(x-4,y-4,9,5,c)
}
function gable(x,y,r,h,c=cream,beam=wood) {
  for(let i=0;i<h;i++) {
    const dx=round(i*r/h)
    rect(x-dx,y+i,dx*2+1,1,val(c,7-i/h*18))
  }
  for(const side of [-1,1]) {
    line(x-1,y+9,x+r*side-1,y+h+3,val(c,-41),4)
  }
  shade(x-r,y+h,r*2+1,22,.41)
  box(x-3,y,7,h,beam)
  for(const d of [-1,1]) {
    for(let i=1;i<=3;i++) {
      const end=y+round(i*h/4)
      box(x+d*round(i*r/4)-2,end,5,h-(end-y),beam)
    }
    line(x-5,y,x+d*r-5,y+h,ink,10)
    line(x-4,y,x+d*r-4,y+h,beam,8)
    line(x-4,y,x+d*r-4,y+h,val(beam,48),2)
    line(x+1,y+5,x+d*r+1,y+h+5,val(beam,-30),2)
  }
  box(x-r-4,y+h,r*2+9,7,beam)
}
function dial(x,y,r,fill,spokes,c=gold) {
  for(const [k,v] of [[0,ink],[1,c],[3,val(c,-38)],[5,ink],[6,fill]])
    oval(x,y,r-k,r-k,v)
  for(let j=0;j<spokes;j++) {
    const a=j*PI*2/spokes
    line(x,y,x+sin(a)*(r-4),y-cos(a)*(r-4),c,2)
    rect(x+sin(a)*(r-2)-1,y-cos(a)*(r-2)-1,2,2,val(c,66))
  }
  gem(x,y,4,5,c)
}

// Stillwater. A quiet, low blue lantern over the pool and paired spillways.
cell(0)
const aqua=0x57b9bc, porcelain=0xb5babc
wall(36,134,312,109,porcelain)
wall(28,223,328,25,stone)
wall(102,66,180,71,cream)
for(let x=117;x<277;x+=25) win(x,77,12,37,wood,0xa1cecb)
roof(89,24,206,47,blue,58)
for(const x of [145,239]) finial(x,22)
roof(21,103,342,50,blue,59)
for(const x of [43,91,135,249,293,341]) {
  post(x,158,75,wood,10)
  for(const d of [-1,1]) {
    line(x,175,x+d*11,160,ink,4)
    line(x+1,175,x+d*11+1,160,wood,2)
  }
}
for(const x of [67,113,271,317]) {
  win(x,170,16,38,porcelain,0x95bcc5)
  box(x-17,219,35,12,black)
  box(x-14,222,29,8,0x184858)
  for(let y=228;y<249;y++) {
    const dx=round((y-228)/5)
    rect(x-11-dx,y,23+dx*2,1,val(0x428e9a,10-dx*8))
    for(let i=0;i<5;i++) rect(x-10+rnd(20),y,2,1,val(aqua,rnd(61)))
  }
}
for(const x of [36,251]) {
  box(x,246,98,15,stone)
  box(x+4,247,90,7,0x357987)
  for(let i=0;i<27;i++) rect(x+5+rnd(84),248+rnd(5),2+rnd(4),1,val(aqua,rnd(65)))
  for(let i=0;i<2;i++) oval(x+15+i*11,251-i*2,4,1,0x6f904d)
}
wall(142,145,100,114,porcelain)
for(const x of [150,234]) post(x,160,99,wood,11)
roof(127,116,130,43,blue,34)
box(143,165,98,5,gold)
door(188,porcelain,0x495b5e)
gem(192,166,16,18,ink); gem(192,166,14,16,gold); gem(192,166,11,13,blue)
gem(192,165,5,9,aqua)
for(const x of [29,350]) bush(x,252,13)
for(const x of [49,127,263,338]) {
  for(let i=0;i<5;i++) {
    const q=x+rnd(8)-4,h=227+rnd(17)
    line(x,251,q,h,0x516638,2)
    line(x,250,q,h,0x94a85f)
    if(i%2===0) rect(q-1,h-4,2,7,0xa76437)
  }
}

// Ashcourt. Crenellated range with deep embrasures and an exposed bronze bell.
function merlons(x,y,w,c) {
  box(x-3,y,w+6,7,val(c,19))
  for(let a=0;a<w;a+=23) {
    box(x+a,y-14,14,15,c)
    box(x+a-1,y-17,16,4,val(c,31))
    box(x+a+3,y+8,8,8,val(c,-9))
  }
}
function bell(x,y) {
  box(x-19,y-6,39,5,wood)
  rect(x-2,y-1,4,7,ink)
  oval(x,y+10,11,9,ink)
  for(let i=0;i<24;i++) {
    const r=i<7?round(sqrt(100-(i-7)**2)):10+round((i-8)**2/42)
    for(let a=-r;a<=r;a++) px(x+a,y+i,val(gold,28*cos((a/r+.35)*3)-i-21))
  }
  oval(x,y+29,4,5,val(gold,-27))
  box(x-17,y+23,35,5,gold)
}
cell(1)
wall(52,109,280,133,black)
merlons(52,106,280,black)
for(const x of [121,263]) flag(x,131,red,64)
wall(145,61,94,195,black)
opening(192,42,29,65,ink,stone)
bell(192,64)
roof(136,19,112,25,red,29)
box(142,113,100,8,stone)
for(const x of [154,230]) post(x,125,134,val(black,12),15)
door(179,stone,val(wood,-22))
dial(192,146,23,0x472735,8)
gem(192,146,8,15,0xf56a2f)
gem(192,151,4,8,0xffc253)
for(const x of [67,317]) {
  wall(x-32,81,64,172,black)
  wall(x-37,217,74,36,val(black,-13))
  box(x-37,214,74,7,val(black,17))
  for(const a of [-18,0,18]) opening(x+a,101,7,29,ink,val(black,33))
  flag(x,149,0x9e392e,49)
  merlons(x-30,76,61,black)
  for(const d of [-1,1]) {
    box(x+d*25-4,84,8,126,val(black,8))
    box(x+d*25-6,229,12,21,val(black,15))
  }
  for(const k of [-1,1]) {
    box(x+k*14-4,232,9,9,black)
    gem(x+k*14,236,2,3,gold)
  }
  // Two signal braziers
  box(x-5,51,11,10,val(black,15))
  box(x-11,44,22,9,val(black,-5))
  box(x-14,42,28,4,gold)
  for(const dx of [-6,1,6]) {
    gem(x+dx,34,5,8+rnd(7),0xc54125)
    gem(x+dx,37,3,6,0xffac35)
  }
}

// Green Cloister. Open shaded gallery, flowering creepers and dormers.
function vine(x,y,h) {
  for(let i=0;i<h;i+=2) {
    const a=x+round(2*sin(i/5))
    rect(a,y+i,2,3,0x34472b)
    const d=rnd(9)-4
    oval(a+d,y+i,3,2,val(0x56814a,rnd(62)-29))
    px(a+d-1,y+i-1,0xb5cb63)
    if(rnd(4)===2) gem(a+d+1,y+i,2,2,0xe4938a)
  }
}
function dormer(x,y,c,beam=wood) {
  wall(x-19,y,39,31,c)
  win(x,y+3,11,23,beam)
  gable(x,y-24,23,24,c,beam)
  box(x-23,y+31,47,3,beam)
}
cell(2)
wall(37,127,308,115,cream)
wall(125,74,134,72,cream)
for(const x of [151,192,233]) win(x,88,16,37,sage)
roof(114,31,156,43,sage,43)
finial(192,30)
roof(21,115,342,46,sage,34)
for(const x of [66,318]) dormer(x,116,cream)
for(const x of [62,108,276,322]) {
  opening(x,168,24,69,0x3e3a32,stone)
  win(x,182,12,28,val(wood,-12))
  bush(x,224,16,0xeacdbc)
}
for(const x of [38,85,130,254,299,346]) {
  post(x,190,50,cream,12)
  vine(x,165,16+rnd(37))
}
for(const x of [32,252]) {
  wall(x,232,100,18,stone)
  box(x-2,230,104,5,cream)
  for(let i=0;i<4;i++) bush(x+12+i*25,232,13,i%2?0xe47575:0xffd791)
  for(let i=0;i<3;i++) vine(x+6+rnd(85),230,7+rnd(11))
}
wall(134,130,116,128,cream)
door(186,cream,sage)
for(const x of [146,238]) {
  post(x,152,104,cream,12)
  vine(x,161,42)
  bush(x,248,14,0xb3a3f3)
}
gable(192,76,64,69,val(cream,15),sage)
dial(192,129,23,sage,8,cream)
for(let i=0;i<8;i++) gem(192+round(11*sin(i*PI/4)),129+round(11*cos(i*PI/4)),3,5,0xaac666)
gem(192,129,5,6,0xf1ac52)
for(let i=0;i<8;i++) vine(134+i*17,152,7+rnd(23))

// Brasswater. Stepped roof lights, pipe runs, reduction gears and riveted hoods.
function pipe(x,y,w,h,c=gold) {
  box(x,y,w,h,val(c,-19))
  if(w>h) {
    rect(x+1,y+1,w-2,2,val(c,22))
    for(let k=6;k<w-5;k+=32) box(x+k,y-2,5,h+4,c)
  } else {
    rect(x+1,y+1,2,h-2,val(c,22))
    for(let k=6;k<h-5;k+=32) box(x-2,y+k,w+4,5,c)
  }
}
function cog(x,y,r,n,c) {
  for(let i=0;i<n;i++) {
    const a=i*PI*2/n,b=x+sin(a)*(r+1),d=y-cos(a)*(r+1)
    box(b-4,d-4,9,9,val(c,-9))
  }
  dial(x,y,r,0x393033,n/2,c)
  dial(x,y,round(r/3),slate,0,c)
}
function chimney(x,y,w,h,c) {
  wall(x-w/2,y,w,h,c)
  for(const i of [0,10,h-17]) box(x-w/2-3,y+i,w+6,5,val(c,17))
  box(x-w/2+1,y-2,w-2,3,ink)
}
cell(3)
for(const x of [90,132,310]) chimney(x,x===132?15:36,26,105,0x8c5545)
wall(31,105,322,135,0x9a6650)
for(const x of [27,138,249]) {
  for(let i=0;i<105;i++) {
    const t=round(i*.45)
    rect(x+i,107-t,1,9+t,i%12<3?wood:val(0x7b9ea8,i%11))
  }
  line(x-3,104,x+102,56,ink,7)
  line(x-2,105,x+103,57,blue,5)
  line(x-2,105,x+103,57,0x92adb0,1)
  box(x+100,62,8,55,wood)
  for(let j=0;j<9;j++) {
    box(x+12*j,109-j*5,4,5+j*5,val(wood,-13))
    rect(x+12*j+1,110-j*5,2,1,gold)
  }
  line(x+8,110,x+95,72,ink,2)
  line(x+37,111,x+95,85,ink,2)
  line(x+60,113,x+95,97,ink,2)
}
box(25,116,335,9,val(blue,-23))
for(const x of [62,106,278,322]) win(x,139,18,67,slate,0xd49649)
for(const x of [38,129,254,346]) post(x,126,116,black,11)
pipe(36,126,312,8)
pipe(36,211,310,10)
wall(24,224,336,23,black)
pipe(44,130,10,99)
pipe(330,129,10,99)
cog(88,186,39,16,0xb27b3f)
cog(308,192,31,12,0xb4834c)
cog(270,157,17,8,0xb37b3f)
wall(143,98,98,161,black)
roof(133,75,118,29,0x45655f,15)
for(const x of [152,224]) pipe(x,109,9,142)
door(184,0xaa8057,slate)
cog(192,142,25,12,gold)
for(const x of [44,124,260,340]) box(x-7,233,14,7,0x4c4744)
for(const x of [148,226]) {
  box(x,117,11,12,black)
  gem(x+5,123,3,4,gold)
  box(x,238,11,12,black)
  gem(x+5,244,3,4,gold)
}

// Glass College. Smoke flues flank a luminous barrel vault.
function vault(x,y,r,h,n,c,metal,glass=false) {
  for(let a=0;a<h;a++) {
    const width=round(r*sqrt(1-(1-(a+1)/h)**2))
    for(let i=-width;i<=width;i++) {
      const s=i/width,t=1-a/h
      const pane=(s+1)*n/2, f=pane%1
      const sheen=Math.max(0,1-Math.abs(s+.4)*2.2)
      let tone=val(c,10*t+42*sheen-27*s-23+rnd(10))
      if(glass) {
        const shade=[0x5c9c9f,0x798eae,0xb89b9e,0x77b8b0,0x6a8ba8][floor(pane)%5]
        tone=val(shade,15*t+45*sheen-37*s-12+(f<.22?29:0)-20*(a%13<2))
        if((i+a*2)%49===0||a%13===2) tone=val(tone,27)
      } else if(a%6===0||(round(f*101)+floor(a/6)*4)%23<2) tone=val(tone,-14)
      if(f<.08||f>.93||i===width) tone=val(metal,(f<.08?-48:32)+17*t-17*s)
      if(Math.abs(i)>=width-1) tone=ink
      px(x+i,y+a,tone)
    }
  }
  box(x-r-3,y+h,r*2+7,6,metal)
  for(let k=x-r+3;k<x+r;k+=9) box(k,y+h+5,5,4,val(metal,-13))
  shade(x-r,y+h+9,r*2+1,10,.47)
}
function kiln(x,y) {
  chimney(x,y,29,89,val(cream,-19))
  for(let i=0;i<110;i++) {
    const w=round(16+25*(1-cos(PI*i/109))/2)
    for(let k=-w;k<=w;k++) {
      let tint=val(0xb77650,23*cos((k/w+.35)*2)-20*k/w-19*(i%8===0)-13*((k+floor(i/8)*7)%15===0)+rnd(8))
      if(Math.abs(k)===w) tint=ink
      px(x+k,y+45+i,tint)
    }
  }
  for(let i=0;i<4;i++) {
    const w=[18,21,28,40][i]
    const row=y+[42,66,91,124][i]
    box(x-w,row,2*w+1,6,black)
    for(let k=-w+4;k<w;k+=9) {
      rect(x+k,row+2,2,2,ink)
      px(x+k,row+2,stone)
    }
  }
  wall(x-41,y+148,83,59,0xac7157)
  opening(x,y+161,22,42,0x822d22,black)
  for(const k of [-8,0,7]) {
    gem(x+k,y+191,7,9+rnd(6),0xdf5725)
    gem(x+k,y+194,6,7,0xffbd4c)
  }
  for(let k=-12;k<=12;k+=6) rect(x+k,y+180,2,22,ink)
  box(x-24,y+199,49,6,val(black,-7))
  rect(x-15,y+199,30,1,0xe56f39)
  for(const d of [-1,1]) {
    box(x+d*32-6,y+157,13,47,0x87513a)
    rect(x+d*32-3,y+163,7,31,val(red,-22))
    box(x+d*32-8,y+154,17,6,val(stone,-28))
  }
}
cell(4)
wall(87,112,210,136,cream)
vault(192,32,110,91,10,blue,wood,true)
finial(192,31)
for(const x of [112,141,243,272]) win(x,144,15,71,wood,x%2?0x65a6b4:0xc68473)
wall(85,219,214,27,stone)
kiln(63,36); kiln(321,36)
wall(150,140,84,119,0xc49775)
gable(192,103,53,60,cream,0x6a5151)
for(const x of [158,226]) post(x,171,89,cream,10)
door(189,cream,0x6c4952)
gem(192,145,21,32,ink); gem(192,145,19,30,gold)
gem(192,145,16,26,0x779bb8); gem(192,142,9,17,0x91d5cd)
gem(190,137,3,8,0xf8f0dd)

// Concordance. Graduated cylindrical colonnade around a seven-rib dome.
cell(5)
const copper=0x518379
wall(45,121,294,109,stone)
for(const x of [65,100,284,319]) {
  win(x,148,17,58,cream,0x72999b)
  post(x-16,147,86,cream,10)
}
roof(32,97,320,38,copper,46)
wall(76,105,232,136,cream)
vault(192,27,120,91,7,copper,gold)
finial(192,26)
for(const [x,y,h] of [[78,126,110],[292,126,110],[97,130,111],[273,130,111],[118,136,111],[252,136,111],[139,142,111],[231,142,111]]) {
  wall(x,y,14,h,stone)
}
for(const d of [-1,1]) {
  for(let i=0;i<3;i++) {
    const x=192+d*(59+30*i),y=148-i*8
    win(x,y,15,71,stone,0x75aaaa)
    wall(x-19,y+77,39,32,stone)
    box(x-21,y+77,43,6,cream)
    box(x-22,y-16,45,11,gold)
    post(x+d*14,y-4,81,cream,14)
  }
}
wall(143,137,98,117,cream)
for(const x of [150,234]) post(x,147,109,cream,13)
door(187,stone,0x315355)
box(135,134,115,13,gold)
dial(192,133,39,0x273d50,7)
for(let i=0;i<7;i++) {
  const a=PI*2*i/7
  gem(192+sin(a)*25,133-cos(a)*25,5,6,[aqua,red,sage,gold,0x938dc0,0xd299a9,cream][i])
}
dial(192,133,14,copper,0)
gem(192,133,6,7,0xfdf0ac)
for(const x of [45,339]) bush(x,228,14)
for(const d of [-1,1]) for(let i=0;i<3;i++) {
  const a=192+d*(59+30*i),y=148-i*8
  box(a-9,y+87,19,13,val(stone,-24))
  gem(a,y+92,4,6,copper)
}

// Scriptoria. Twin reading towers, leaded lancets and gilt lintels.
function spire(x,y,r,h,c) {
  roof(x-r,y,2*r,h,c,r-6)
  finial(x,y-3)
}
function lancets(x,y,c) {
  for(const dx of [-11,11]) win(x+dx,y,10,38,c)
}
function rune(x,y,n,c) {
  line(x,y-6,x,y+6,c)
  line(x-4,y-4,x,y-1,c)
  if(n%2) line(x,y-1,x+4,y-5,c)
  else line(x+4,y+2,x+4,y-5,c)
  if(n%3) line(x,y+2,x+4,y+5,c)
  else line(x-4,y+5,x,y+2,c)
}
cell(6)
const indigo=0x4a455e
wall(73,107,238,134,cream)
roof(65,45,254,76,indigo,39)
for(const x of [123,261]) dormer(x,78,cream)
for(const x of [121,263]) {
  lancets(x,144,wood)
  box(x-18,196,37,27,wood)
  for(const dx of [-11,0,11]) rune(x+dx,209,dx,gold)
}
for(const x of [63,321]) {
  wall(x-31,85,62,165,val(stone,-5))
  spire(x,26,44,74,indigo)
  for(const dx of [-25,25]) post(x+dx,105,135,wood)
  for(const y of [113,176]) lancets(x,y,wood)
  for(const y of [159,222]) box(x-34,y,69,9,wood)
  for(const dx of [-21,-7,7,21]) rune(x+dx,239,dx,ink)
  for(const dx of [-24,24]) {
    box(x+dx-5,106,11,11,wood)
    gem(x+dx,111,3,5,gold)
  }
}
wall(147,119,90,139,cream)
gable(192,43,54,94,cream,wood)
finial(192,47)
dial(192,109,17,indigo,6)
box(141,149,103,20,wood)
for(let i=-3;i<=3;i++) rune(192+i*13,158,i,0xefd388)
for(const x of [153,231]) post(x,171,90,wood,12)
door(187,stone,val(wood,-13))
// The archive's open book
for(const d of [-1,1]) {
  for(let i=0;i<17;i++) {
    const a=round(4*sin(i*PI/21))
    rect(192+i*d,177-a,1,16,ink)
    rect(192+i*d,178-a,1,13,0xefd09f)
    for(const p of [3,6,9]) if(i>2&&i<15) px(192+i*d,177-a+p,wood)
  }
}

// Charter Square. Council clock and a deep public stair.
cell(7)
wall(37,104,310,134,cream)
roof(20,57,344,66,red,48)
for(const x of [72,312]) dormer(x,81,cream)
for(const x of [60,107,277,324]) {
  win(x,147,17,52,stone)
  box(x-17,205,35,9,stone)
}
wall(33,218,318,27,stone)
for(const x of [39,84,128,256,300,345]) post(x,129,102,cream,13)
wall(137,76,110,180,stone)
spire(192,24,64,55,red)
for(const x of [146,238]) post(x,85,164,cream,13)
dial(192,119,36,0xeccda1,0)
for(let i=0;i<12;i++) {
  const a=PI*2*i/12
  line(192+sin(a)*22,119-cos(a)*22,192+sin(a)*28,119-cos(a)*28,ink,2)
}
line(192,119,178,112,ink,3); line(192,119,203,103,ink,2)
gem(192,119,3,4,wood)
for(const x of [121,263]) flag(x,141,0x843849,61)
box(133,160,119,9,cream)
door(181,cream,wood)
for(let i=0;i<4;i++) box(149-i*6,251+i*5,86+i*12,5,stone)
for(const x of [59,97,287,325]) {
  box(x-14,232,29,14,0x98553a)
  box(x-16,228,33,6,0xc58351)
  bush(x,227,14,0xf1a659)
}

// West Gate. Bonded goods, a slate roof and a balance above the weighhouse.
cell(8)
wall(34,110,316,130,stone)
roof(21,37,342,86,slate,41)
for(const x of [68,316]) dormer(x,81,cream)
for(const x of [40,94,139,245,290,344]) post(x,128,113,wood,12)
for(const x of [67,118,266,317]) win(x,149,16,43,wood)
for(const x of [24,248]) {
  roof(x,176,112,26,0x67534a,12)
  for(const dx of [4,106]) post(x+dx,206,46,wood,8)
  for(const dx of [13,39,69,45]) {
    const a=x+dx,b=dx===45?204:227
    box(a,b,24,22,0x966846)
    line(a+1,b+2,a+20,b+18,ink,3)
    line(a+1,b+2,a+20,b+18,0xb38451,2)
    for(const p of [1,18]) box(a+1,b+p,22,3,wood)
  }
}
wall(142,107,100,150,cream)
gable(192,42,62,69,cream,wood)
for(const x of [149,235]) post(x,118,137,wood,12)
door(186,stone,wood)
box(160,123,65,49,val(wood,-32))
box(191,130,3,37,gold)
box(168,135,49,3,gold)
for(const x of [172,212]) {
  for(const d of [-1,1]) line(x,138,x+d*9,154,gold)
  oval(x,155,10,4,gold)
  rect(x-10,151,21,3,0x372826)
}
gem(192,128,4,7,gold)
box(184,165,17,3,gold)

// Keep the roof-over-wall shadows crisp at native resolution. Only the
// diffused contact under the building uses alpha; the field adds sun shadows.
function finish(index) {
  cell(index)
  const eaves=[[75,158],[49,121],[78,166],[121],[127],[124],[106],[128],[128]][index]
  for(const y of eaves) shade(22,y,340,15,.26)
  for(let x=0;x<W;x++) {
    let ground=0
    for(let y=0;y<H;y++) {
      const i=(y*out.width+x+start)*4,a=out.data
      if(a[i+3]===0) continue
      ground=y
      const sun=(1-x/W)*.12-.07
      const levels=1+sun-.18*(y>235)*(Math.min(1,(y-235)/17))
      const spot=sin(0.05*x+sin(.28*y))*sin(.18*y+sin(.14*x))
      const grain=rnd(9)-4+(rnd(12)?0:rnd(21)-10)
      for(let b=0;b<3;b++) {
        const v=a[i+b]*levels+grain+spot*5+(b===0?5:b===2?-5:0)
        a[i+b]=Math.min(255,Math.max(8,round(v/4)*4))
      }
    }
    if(ground>208) for(let j=1;j<9;j++) {
      const i=((ground+j)*out.width+x+start)*4
      out.data[i]=26;out.data[i+1]=17;out.data[i+2]=27;out.data[i+3]=round((9-j)*15)
    }
  }
}
for(let id=0;id<9;id++) finish(id)

// A changed silhouette must leave transparent gutters for region sampling.
// The last opaque row at the door must still touch the player's foot anchor.
for(let id=0;id<9;id++) {
  const alpha=(x,y)=>out.data[(y*out.width+id*W+x)*4+3]
  for(let y=0;y<H;y++) {
    if(alpha(0,y)||alpha(W-1,y)) throw Error('Horizontal bleed at cell '+id)
  }
  for(let x=0;x<W;x++) {
    if(alpha(x,0)||alpha(x,H-1)) throw Error('Vertical bleed at cell '+id)
  }
  if(alpha(192,271)!==255 || alpha(192,273)===255) throw Error('Misplaced door at cell '+id)
}
const atlas=new URL('../../../../games/hollow/field/east/schools.png', import.meta.url)
if(process.argv.includes('--check')) {
  const saved=PNG.sync.read(readFileSync(atlas))
  if(saved.width!==out.width || saved.height!==out.height || !saved.data.equals(out.data))
    throw Error('The school atlas needs to be rebaked')
} else {
  writeFileSync(atlas,PNG.sync.write(out))
}

// Narrower upper storeys and shared walls for the river trades.
// These cells have the same x pivot as a school, with their sill at y=260.
out=new PNG({width:9*W,height:H})
for(let id=0;id<9;id++){
  cell(id)
  const c=[blue,black,sage,red,0x48757c,0x60645b,slate,red,0x785a48][id]
  const coat=[cream,0xa5968a,0xe2cea0,0xad7056,0xcaa177,0xe3c996,stone,0xe0c098,0xbfa390][id]
  const h=76+id%3*15, beam=val(wood,id%2?-18:0)
  chimney(id%2?153:229,h-47,16,67,0x986551)
  wall(117,h+40,151,257-h-40,coat)
  wall(116,234,153,25,stone)
  for(const x of [120,169,215,264]) post(x,h+42,252-h-42,beam,7)
  for(const x of [143,192,240]){
    win(x,149,12,31,beam,id%2?0xd39859:0xa8c0b6)
    if(x!==192) win(x,210,13,31,beam)
  }
  opening(192,197,17,62,c,cream,false)
  box(171,256,43,5,stone)
  box(112,185,161,7,beam)
  shade(117,192,150,11)
  roof(107,h-17,171,64,c,26)
  if(id%3===0){
    gable(192,h-35,47,75,coat,beam)
    win(192,h+3,11,27,beam)
  } else if(id%3===1) for(const x of [149,233]) dormer(x,h+9,cream)
  else dormer(192,h+6,coat)
  if(id%2===0){
    for(const x of [123,253]){
      vine(x,189,41)
      bush(x,252,14,0xe6be5f)
    }
  } else {
    for(const x of [117,216]){
      for(let k=0;k<6;k++) box(x+k*9,193,10,16,k%2?cream:c)
      shade(x,209,55,10)
    }
  }
  if(id===3||id===8) for(let i=0;i<3;i++)box(117+i*12,230-i%2*14,19,26,wood)
}
const street=new URL('../../../../games/hollow/field/east/streets.png', import.meta.url)
if(process.argv.includes('--check')){
  const saved=PNG.sync.read(readFileSync(street))
  if(saved.width!==out.width || saved.height!==out.height || !saved.data.equals(out.data))
    throw Error('The townhouse atlas needs to be rebaked')
} else writeFileSync(street,PNG.sync.write(out))
