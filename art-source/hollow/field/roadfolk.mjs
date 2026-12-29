// Original field sprites. Run with Node 22+ from the repository root.
// Feet share the leads' (32,56) pivot. Rows 0..21 are idle cels, followed by
// the scout's walk in the field compass order N, NE, E, SE, S, SW, W, NW.
import { deflateSync, crc32 } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const roles = [
  // role, cloth, secondary, hair, skin, silhouette, prop, facing left
  ['witch','iris','jade','mist','honey','witch','staff',true],
  ['sema','sea','flax','mist','clay','bun','book',true],
  ['baker','flax','rust','ginger','honey','kerchief','bread',false],
  ['florist','jade','rose','cocoa','clay','braid','flowers',true],
  ['urchin','rust','sea','ginger','honey','crop','apple',false],
  ['fisher','sea','flax','mist','clay','beard','fish',true],
  ['carter','russet','jade','cocoa','honey','cap','sack',false],
  ['laundress','iris','flax','cocoa','umber','kerchief','linen',true],
  ['watchman','iron','sea','cocoa','clay','helm','spear',false],
  ['stablehand','jade','russet','ginger','honey','crop','apple',true],
  ['gleaner','russet','flax','wheat','umber','braid','sheaf',false],
  ['student','sea','iris','ginger','honey','bun','book',true],
  ['brewer','rust','flax','cocoa','clay','beard','flagon',false],
  ['armsman','rust','iron','cocoa','clay','hood','sword',false],
  ['paymaster','iris','russet','wheat','honey','cap','book',true],
  ['trapper','jade','russet','ginger','honey','hood','bow',false],
  ['sawbones','sea','flax','mist','umber','kerchief','bottle',false],
  ['porter','russet','rust','cocoa','clay','beard','sack',true],
  ['bowyer','russet','jade','wheat','honey','braid','bow',false],
  ['east_spear','iron','rust','ginger','clay','helm','spear',true],
  ['lookout_hand','iris','russet','cocoa','honey','hood','bow',false],
  ['scout','rust','iron','cocoa','clay','hood','knife',false],
]
const ramps = {
  iris:'302341 503763 86549b b279bc e593cc', jade:'11323c 185257 25857a 62c789 bff099',
  sea:'1c2941 214066 326690 54afb5 9ee1d6', iron:'26233a 484059 746d84 adb4bf e2f1ec',
  rust:'451d30 7e2734 be3937 e8613d f09950', rose:'571d3f 943058 d04c68 f08987 ffbaa6',
  russet:'321e2b 593034 93503a bf7547 e5a458', flax:'533342 905045 c48955 e9bd76 fff1bd',
  cocoa:'20172c 372236 5b3540 824541 aa5f4a', mist:'353150 625778 9f8ca3 d8c6c4 fff1d2',
  ginger:'391930 662338 a54133 dc6532 f7ad51', wheat:'562e34 945038 c48344 f4bd5a ffe198',
  honey:'712c37 b9503a e88254 ffb977 ffe3a2', clay:'512333 8c3932 c65e39 e68950 ffb879',
  umber:'3b1b2d 63283a 8c4040 b96645 e29254'
}
for(const key in ramps) ramps[key]=ramps[key].split(' ').map(s=>parseInt(s,16))
const {flax,iron,russet:hide,wheat:gold,sea,jade,rose,rust,mist,cocoa}=ramps
const ink=0x191224, white=0xffedc6
// In walk mode, eight compass rows by eight steps per person, four across.
// Use the finished six Aseprite silhouettes for the forward-facing walks.
const walking=process.argv[3]==='--walk'
const neighbours=[
  ['nell','russet','flax','ginger','honey','braid',''],
  ['tavi','sea','russet','cocoa','honey','crop',''],
  ['ada','iris','flax','cocoa','honey','bun',''],
  ['ivo','russet','sea','cocoa','clay','cap',''],
  ['rue','sea','rust','cocoa','honey','crop',''],
  ['garran','iron','flax','cocoa','clay','helm',''],
]
const walkers=[...neighbours,...roles.slice(2,13)]
const locals=walking ? createRequire(new URL('../../../scripts/hollow/art.mjs',import.meta.url))('pngjs')
  .PNG.sync.read(readFileSync('games/hollow/field/residents/villagers.png')) : null
const cols=walking?32:12, size=64, width=cols*size
const height=(walking?8*Math.ceil(walkers.length/4):roles.length+8)*size
const data=Buffer.alloc((4*width+1)*height)
const round=Math.round
function paint(row,col,role,heading=3) {
  const [name,main,trim,hair,face,cut,item,flip]=role
  const c=ramps[main], t=ramps[trim], h=ramps[hair], s=ramps[face]
  const walk=walking||name==='scout', back=heading<2, side=heading===2, front=heading===4
  const witch=cut==='witch', child=name==='urchin', old=hair==='mist', hood=cut==='hood'
  const skirt=witch || ['bun','braid','kerchief'].includes(cut)
  const blink=!walk&&col===4, beat=walking?(col%8)*Math.PI/4:walk?col*Math.PI/6:0
  const step=Math.cos(beat), stride=walk?round(step*6):0
  const lift=walk?round(Math.abs(Math.sin(beat))*2):+(col===2 || col===3)
  let y0=0
  const pixels=Array.from({length:size},()=>new Uint32Array(size))
  function dot(x,y,v){x=round(x);y=round(y+y0); if(!v||x<1||x>62||y<1||y>60)throw Error([name,x,y,v]);pixels[y][x]=v}
  function bar(x,y,w,h,v){for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,v)}
  function line(x,y,u,v,color,weight=1){
    const n=Math.max(1,Math.abs(x-u),Math.abs(y-v))
    for(let i=0;i<=n;i++)bar(x+(u-x)*i/n,y+(v-y)*i/n,weight,weight,color)
  }
  function disc(x,y,a,b,v){
    for(let j=-b;j<=b;j++){const r=round(a*Math.sqrt(1-(j/(b+.25))**2));bar(x-r,y+j,r*2+1,1,v)}
  }
  function poly(color,...p){
    let a=p.filter((_,i)=>i%2)
    for(let y=Math.min(...a);y<=Math.max(...a);y++){
      const edges=[]
      for(let i=0;i<p.length;i+=2){
        const j=(i+2)%p.length
        if((p[i+1]>y)!=(p[j+1]>y))edges.push(round(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1])))
      }
      edges.sort((x,y)=>x-y)
      for(let i=0;i<edges.length;i+=2)bar(edges[i],y,edges[i+1]-edges[i]+1,1,color)
    }
  }
  function gem(x,y,p){disc(x,y,2,2,ink);disc(x,y,1,2,p[2]);bar(x-1,y-1,2,2,p[4]);dot(x,y+2,p[1])}
  function leaf(x,y,dir,p){line(x,y,x+dir*2,y-2,p[2],2);dot(x+dir,y-1,p[4]);dot(x+dir*3,y-3,p[3])}
  function flower(x,y,p){ for(let [u,v] of [[0,-2],[2,0],[0,2],[-2,0]])disc(x+u,y+v,1,1,p[3]);dot(x,y,gold[3]);dot(x-1,y-1,white)}
  // Keep opposite soles on the ground on alternate half cycles.
  const forward=side?1:front||heading===0?0:.72
  const depth=side?0:(back?-1:1)*(forward===0 ? .75 : .54)
  const armX=round(stride*forward)
  const armY=round(stride*depth*.65)
  for(let a of (stride*depth>0?[-1,1]:[1,-1])){
    const far=a===1, stepX=round(a*stride*forward)
    const x=32+a*(side?1:5)+stepX
    const up=walk?round(Math.max(0,-a*Math.sin(beat))*4):0
    const y=55-up+round(a*stride*depth)
    const ankle=y-5
    line(29+4*a,40,x-3,ankle-3,cocoa[0],7)
    line(30+4*a,40,x-2,ankle-1,iron[1],4)
    line(32+4*a,42,x,ankle,iron[2])
    bar(x-3,ankle-2,7,7,ink);bar(x-2,ankle-2,5,6,hide[2])
    bar(x-3,ankle-2,7,2,hide[far?2:3]);bar(x-2,ankle,2,4,hide[1])
    const toe=x+(side?3:front||heading===0?a:1)
    bar(toe-4,y-2,9,3,ink);bar(toe-3,y-2,7,2,hide[far?1:2]);bar(toe,y-2,3,1,hide[3])
    dot(x+1,ankle,gold[3])
  }
  y0=(child?5:0)-lift
  const local=walking?neighbours.findIndex(r=>r[0]===name):-1
  const boots=local>=0&&!back?pixels.map(row=>row.slice()):null
  if(skirt){
    const hem=child?47:52
    poly(ink,24,30,40,30,44,hem-2,40,hem,23,hem,20,hem-3)
    poly(c[1],25,32,39,32,43,hem-3,38,hem-1,24,hem-1,21,hem-3)
    poly(c[2],30,36,34,36,36,hem-2,27,hem-2)
    line(37,38,39,hem-4,c[3],2);line(26,42,24,hem-4,c[0])
    bar(24,hem-3,16,1,t[3]);dot(32,hem-4,gold[3])
  }
  // Hooded cloak, trailing locks and off-side sleeve.
  const swing=walk?round(Math.sin(beat)*2):col<3?0:1
  if(hood||witch){
    const tip=side?14+swing:18+swing
    poly(ink,26,23,39,25,44,42,36,45,tip,44,20,37)
    poly(c[1],27,24,38,26,43,41,35,44,tip+2,43,22,36)
    poly(c[2],25,30,31,29,26,40,tip+3,42)
    line(tip+3,42,25,42,c[3])
  }
  if(skirt){
    for(let a of [-1,1]){
      const x=32+a*9
      disc(x,24,5,9,h[0]);disc(x,24,4,8,h[1])
      for(let j=0;j<3;j++){disc(x+a*(j%2),21+j*4,3,3,h[2]);line(x-2,21+j*4,x,19+j*4,h[3])}
      if(witch||cut==='braid'){disc(x,32,3,3,h[2]);bar(x-2,33,5,2,gold[3]);disc(x+swing,36,2,2,h[3])}
    }
  }
  function hand(x,y,far){
    const a=far?1:-1
    const u=32+a*(side?2:8)
    line(u-3,30,x-3,y-3,ink,7)
    line(u-2,29,x-2,y-4,c[far?1:2],5)
    disc(u,31,4,4,ink);disc(u,31,3,3,t[2]);line(u-2,30,u,28,t[4])
    bar(x-3,y-4,7,3,ink);bar(x-2,y-3,5,1,gold[2])
    disc(x,y,3,3,ink);disc(x,y,2,2,hood?hide[2]:s[2]);bar(x-1,y-2,3,2,hood?hide[3]:s[4])
  }
  hand(32+(side?1:10)-armX,39-armY-round(Math.abs(stride)*.4),true)
  // Tunic, collar, crossbelt, split hem and buckle.
  const x=side?34:32
  bar(x-8,26,17,17,ink);bar(x-7,27,15,15,c[1])
  poly(c[2],x-6,29,x+6,29,x+6,39,x-4,42)
  bar(x-4,31,3,7,c[3]);bar(x+3,32,2,6,c[3])
  if(!back){bar(x+1,30,1,11,c[0]);for(let i=32;i<39;i+=3)dot(x+2,i,gold[4])}
  line(x-6,28,x+5,37,ink,3);line(x-6,28,x+5,37,hide[3],2)
  bar(x-8,37,17,4,ink);bar(x-7,38,15,2,hide[2]);bar(x,37,4,4,gold[3]);bar(x+1,38,2,2,hide[1])
  bar(x-7,39,5,5,hide[0]);bar(x-6,39,4,3,hide[2]);dot(x-5,40,gold[3])
  if(skirt&&item!=='book'&&!witch){poly(t[3],30,38,37,38,40,48,31,48);bar(32,40,4,6,t[4]);bar(31,47,9,1,t[1])}
  if(back){poly(c[0],23,26,40,26,44+swing,43,31,46,19+swing,43);poly(c[2],24,26,39,26,42+swing,42,30,44,21+swing,42);line(27,32,25+swing,41,c[3],2);line(37,32,38+swing,41,c[1],2);line(26,42,36,42,gold[2])}
  disc(32,28,9,3,ink);disc(32,28,8,2,t[2]);line(27,28,33,30,t[3]);gem(35,29,gold)
  // Heads face three quarters except the moving guard's profile and rear.
  const cx=32+(side?4:front?0:2)
  const dy=witch?2:0
  y0+=dy
  disc(32,16,11,11,h[0]);disc(32,15,10,10,h[1])
  if(!back){
    disc(cx,19,9,8,ink);disc(cx,18,8,8,s[1])
    disc(cx+1,19,7,6,s[2]);disc(cx+2,20,6,5,s[3])
    bar(cx-4,22,7,2,s[3]);bar(cx,24,4,1,s[3])
    if(side){bar(cx+7,20,3,2,s[3]);dot(cx+9,21,s[2])}
    for(const a of side?[1]:[-1,1]){
      const ex=cx+(side?5:front?4*a:a===-1?-2:6),ey=19
      line(ex-2,ey-3,ex+1,ey-3,h[0]);dot(ex+(a<0?-3:2),ey-2,h[0])
      if(blink){bar(ex-2,ey+1,4,1,ink);continue}
      bar(ex-2,ey,4,3,white);bar(ex-2,ey-1,5,1,ink);bar(ex,ey,2,3,ink)
      dot(ex,ey+2,witch?jade[2]:h[1]);dot(ex,ey,white);dot(ex-2,ey+3,s[2])
      if(skirt)dot(ex-3,ey-1,ink)
    }
    if(!side){bar(cx+1,23,3,1,s[0]);dot(cx+3,21,s[4]);dot(cx+2,22,s[2])}
    if(old&&!witch)dot(cx-4,22,s[1])
    if(name==='sema'){
      for(let x of [cx-3,cx+5]){
        line(x-3,18,x-3,21,gold[2]);bar(x-2,22,5,1,gold[3]);bar(x+3,18,1,4,hide[1])
        dot(x-2,21,white);bar(x-2,18,5,1,hide[0])
      }
      bar(cx,19,2,1,gold[3])
    }
    if(child){bar(cx-5,22,3,1,rose[3]);dot(cx+2,23,s[0]);dot(cx+3,22,s[0])}
    if(cut==='beard'){
      poly(h[0],25,20,30,23,37,21,42,23,39,30,33,32,27,28)
      poly(h[2],26,21,31,24,38,22,41,24,38,29,34,31,28,27)
      line(31,25,35,29,h[3],2);bar(35,24,4,1,h[0]);line(37,26,37,28,h[4])
    }
    if(hood){poly(ink,cx-8,19,cx,21,cx+8,20,cx+7,26,cx,29,cx-6,27);line(cx-6,21,cx+3,23,t[1],2);line(cx,25,cx+6,22,t[2]);bar(cx+4,21,3,1,t[3])}
  }
  // Chunked, two-tone bangs and side locks.
  disc(31,11,10,5,h[2]);disc(29,10,8,4,h[3]);bar(27,7,6,2,h[4])
  if(!back){
    poly(h[1],22,12,36,10,42,13,35,14,30,18,31,13,26,19,25,23,22,19)
    poly(h[2],23,10,39,10,32,15,33,11,26,17,26,14,23,16)
    line(25,13,31,9,h[3],2);line(30,12,34,10,h[4]);line(34,13,38,10,h[3])
    disc(25,20,2,2,s[2]);dot(26,20,s[1]);dot(25,22,gold[4])
    if(side){disc(28,17,5,6,h[1]);line(25,17,31,12,h[3],2);bar(30,20,2,3,h[2])}
  }
  if(cut==='bun'||cut==='braid'){
    disc(22,9,6,6,ink);disc(22,9,5,5,h[1]);disc(21,8,4,3,h[2]);line(19,8,22,5,h[4])
    line(24,7,26,11,gold[3]);flower(22,13,rose)
  }
  if(cut==='crop'){
    for(let i=0;i<4;i++){const u=20+i*4;poly(h[2],u,6+i%2*2,u+7,10,u+2,14);line(u+1,7+i%2*2,u+4,10,h[4])}
  }
  if(cut==='cap'||cut==='kerchief'){
    poly(t[0],19,17,21,9,29,3,39,5,44,11,32,11)
    poly(t[2],20,15,23,9,29,4,39,6,42,10,31,10)
    line(25,8,31,5,t[3],2);line(28,10,39,8,t[3])
    if(cut==='cap'){bar(22,11,24,3,ink);bar(23,11,22,2,t[1]);bar(32,11,10,1,t[4]);gem(26,11,gold)}
    else{poly(t[2],22,15,15,18,18,20,15,24,22,21);bar(19,16,4,3,t[3]);dot(21,16,t[4])}
  }
  if(hood){
    const X=side?33:32
    poly(c[0],X-14,25,X-12,11,X-6,4,X+3,4,X+11,10,X+12,21,X+7,12,X+3,11,X-6,18,X-7,26)
    poly(c[2],X-13,24,X-11,11,X-5,5,X+3,5,X+9,10,X+2,9,X-7,16,X-9,25)
    line(X-10,12,X-5,6,c[3],2);line(X-5,6,X+2,5,c[4]);line(X-7,15,X+2,9,gold[3]);line(X-11,20,X-10,16,c[1],2)
    line(X-12,15,X-8,17,gold[3]);line(X-12,18,X-9,20,gold[2])
    if(back){
      disc(X,16,12,11,c[0]);disc(X-1,15,11,10,c[1]);disc(X-2,13,10,8,c[2])
      line(X-9,12,X-4,6,c[3],2);line(X-6,18,X+5,18,c[1])
      line(X-8,20,X,24,c[3]);line(X,24,X+9,21,c[0])
      line(X-4,9,X+4,14,c[1]);line(X+4,14,X+5,19,c[0])
      line(X,10,X-1,12,gold[2]);line(X+3,12,X+2,14,gold[2])
      if(heading===1){bar(X+9,16,3,7,h[0]);bar(X+10,18,2,3,s[2])}
    }
  }
  if(cut==='helm'){
    disc(31,12,11,9,iron[0]);disc(31,12,10,8,iron[2]);disc(29,10,7,5,iron[3])
    line(26,9,30,5,iron[4],2);bar(34,4,2,10,gold[3]);bar(20,13,24,4,ink)
    bar(20,13,24,2,iron[1]);bar(21,13,21,1,iron[3]);gem(35,14,gold)
    bar(21,16,5,8,iron[1]);bar(21,16,2,7,iron[3]);dot(24,21,gold[3])
  }
  if(witch){
    // Crooked brim and turned crown, copper hatpin and sprigs of sage.
    poly(c[0],19,15,24,5,19+swing,4,23,1,33,2,39,5,43,13,50,14,53,17,46,18,37,14,27,15,18,20,12,19,10,16)
    poly(c[1],21,14,26,5,21+swing,4,24,2,33,3,38,6,41,12,31,11)
    poly(c[2],26,4,32,3,38,7,30,6,25,10)
    line(26,3,31,3,c[4]);line(23,11,28,7,c[3])
    poly(jade[2],21,12,30,9,40,9,41,12,30,12,20,15)
    line(26,11,32,10,jade[4]);line(33,10,39,10,jade[3])
    line(11,16,17,17,c[3],2);line(17,17,29,12,c[3],2);line(29,12,40,12,c[3],2);line(39,12,50,15,c[2],2)
    line(14,16,19,16,c[4]);line(30,12,38,12,c[4])
    for(const [u,v] of [[22,21],[20,25],[18,29],[18,33]]){
      disc(u,v,3,3,h[0]);disc(u,v,2,2,h[2]);line(u-2,v,u,v-2,h[4]);dot(u+1,v,h[3])
    }
    gem(18,35,gold);line(18,37,16,40,h[3],2)
    dot(36,8,gold[4]);dot(29,6,gold[3]);line(43,17,43,22,gold[2]);gem(43,23,jade)
    leaf(21,13,-1,jade);leaf(21,11,-1,jade);flower(23,12,rose);gem(26,12,gold)
  }
  y0-=dy
  // Individual tools and hand poses.
  let grip=walk?[32-(side?1:10)+armX,39+armY-round(Math.abs(stride)*.5)]:[23,39]
  if(['staff','spear','bow'].includes(item)){
    const x=item==='staff'?10:16
    line(x,16,x,54,ink,3);bar(x+1,16,1,38,hide[3])
    if(item==='staff'){
      line(11,25,7,21,hide[2],2);line(7,20,7,16,hide[3],2);line(7,16,10,14,gold[3],2)
      line(10,26,14,21,hide[3],2);gem(11,19,jade);bar(10,25,3,2,gold[3]);leaf(8,20,-1,jade)
      line(9,25,6,29,jade[2]);bar(6,29,1,3,gold[3]);dot(6,32,white)
    }else if(item==='bow'){
      line(17,15,9,29,hide[3],2);line(10,30,10,39,gold[3],2);line(10,40,17,54,hide[3],2)
      bar(16,18,2,35,iron[2]);grip=[12,36]
    }else{
      poly(iron[2],17,7,20,16,17,21,14,16);line(17,9,17,18,iron[4])
      line(17,19,10,24,rust[3],2);bar(16,19,3,3,gold[3])
    }
    if(item!=='bow')grip=[x+1,37]
  }
  if(item==='knife'){
    line(26,39,23,48,hide[0],3);line(26,40,23,47,iron[3]);bar(24,39,7,2,gold[2])
  }
  if(item==='sword'){
    line(22,40,12,24,iron[2],3);line(23,40,12,24,iron[4]);line(16,39,24,34,gold[3],2);grip=[23,40]
  }
  if(!back&&['book','flagon','bread','flowers','sheaf','fish','linen','sack','apple','bottle'].includes(item)){
    grip=[28,39]
    if(item==='book'){
      poly(ink,26,31,35,33,44,31,43,41,35,44,27,41)
      poly(t[1],27,32,35,34,43,32,42,40,35,43,28,40)
      line(27,32,35,34,white);line(35,34,43,32,white)
      bar(35,34,1,8,gold[3]);gem(39,37,gold)
    }else if(item==='flagon'||item==='bottle'){
      const p=item==='flagon'?gold:jade
      disc(34,38,5,4,ink);disc(34,38,4,3,p[2]);bar(32,30,5,6,p[1]);bar(32,30,5,2,flax[4]);bar(32,36,2,3,p[4])
    }else if(item==='linen'){
      for(let i=0;i<3;i++){bar(28+i,40-i*3,14,3,flax[2]);bar(29+i,40-i*3,12,2,white);dot(39,40-i*3,sea[2])}
    }else if(item==='apple'){
      disc(32,36,4,4,ink);disc(32,36,3,3,rust[2]);bar(30,34,2,2,rust[4]);leaf(33,33,1,jade)
    }else if(item==='fish'){
      poly(sea[1],28,37,35,32,42,38,47,34,47,42,41,39,34,41)
      line(31,36,38,36,sea[3],2);line(32,39,39,38,iron[4]);dot(32,36,ink)
    }else if(item==='sack'){
      disc(35,37,7,6,hide[2]);disc(34,37,5,5,flax[2]);bar(32,30,6,3,hide[2]);line(31,37,36,34,flax[3])
    }else{
      if(item==='bread')for(let i=0;i<2;i++){disc(31+7*i,35-i*2,4,6,hide[1]);disc(31+7*i,34-i*2,3,5,gold[2]);for(let j=0;j<3;j++)line(30+i*7,31+j*2-i*2,32+i*7,30+j*2-i*2,white)}
      if(item==='flowers'){for(let x=27;x<43;x+=3)leaf(x,36,x>34?1:-1,jade);flower(28,33,rose);flower(36,32,flax);flower(41,35,rose);flower(33,35,ramps.iris)}
      if(item==='sheaf')for(let i=-2;i<=2;i++){line(33+i,37,35+3*i,30,gold[2],2);line(34+3*i,29,36+3*i,26,gold[3],2)}
      poly(hide[1],25,36,45,36,42,43,28,43);bar(26,37,18,2,gold[2]);bar(28,40,14,1,hide[3]);for(let x=30;x<43;x+=4)dot(x,41,gold[3])
    }
  }
  hand(...grip,false)
  if(walking&&back){
    // Back of the head and loose cloth turn with the stride.
    if(cut!=='helm'&&cut!=='cap'&&cut!=='kerchief'){
      disc(31,17,10,9,h[1]);disc(30,15,9,7,h[2]);line(24,14,32,9,h[3],2)
      line(26,19,34,15,h[3]);line(34,20,38,17,h[2],2)
      if(heading===1)bar(41,18,2,4,s[2])
    }
    if(name==='rue'||name==='ivo'){
      const p=name==='rue'?rust:sea
      line(23,26,41,26,p[2],4);line(24,26,39,26,p[4])
      line(24,27,15+swing,33,p[2],3);line(16+swing,33,20,31,p[3])
    }
    if(name==='garran'){bar(20,13,24,4,iron[1]);bar(21,14,23,1,gold[2])}
  }
  if(boots){
    for(let y=0;y<size;y++)pixels[y].set(boots[y])
    // Keep the basket, tray, scarf and other signature details together.
    // The forward shoulder leads in profile and the skirt follows the step.
    const hem=[49,44,51,44,44,45][local]
    for(let y=1;y<=hem;y++)for(let x=1;x<63;x++){
      const i=((local*64+y)*locals.width+x)*4
      if(!locals.data[i+3])continue
      const u=side?round(32+(x-32)*.88)+(y<31?2:1):x
      const sway=y>38?round(swing*(y-38)/16):0
      dot(u+sway,y,locals.data.readUInt32BE(i)>>>8)
    }
  }
  // One-pixel plum contour. Never soften a diagonal by interpolation.
  for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
    let v=pixels[y][x]
    if(!v && (!boots||y>=42) && (pixels[y-1][x]||pixels[y+1][x]||pixels[y][x-1]||pixels[y][x+1]))v=ink
    if(v){
      const px=flip?63-x:x
      const offset=(row*size+y)*(4*width+1)+1+(col*size+px)*4
      data.writeUInt32BE(v*256+255,offset)
    }
  }
}
if(walking){
  for(const [i,person] of walkers.entries())for(let d=0;d<8;d++)for(let f=0;f<8;f++){
    const role=person.slice()
    role[7]=d>4
    paint(Math.floor(i/4)*8+d,i%4*8+f,role,Math.min(d,8-d))
  }
}else{
  for(let i=0;i<roles.length;i++)for(let f=0;f<6;f++)paint(i,f,roles[i])
  for(let d=0;d<8;d++)for(let f=0;f<12;f++){
    const role=roles.at(-1).slice()
    role[7]=d>4
    paint(roles.length+d,f,role,Math.min(d,8-d))
  }
}
function int32(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(tag,value){
  const body=Buffer.concat([Buffer.from(tag),value])
  return Buffer.concat([int32(value.length),body,int32(crc32(body))])
}
const hdr=Buffer.concat([int32(width),int32(height),Buffer.from([8,6,0,0,0])])
writeFileSync(process.argv[2] || 'games/hollow/field/residents/roadfolk.png',Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',hdr),chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
]))
