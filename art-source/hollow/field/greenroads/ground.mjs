// Node 22+. Run npm ci --prefix scripts/hollow, then
// node art-source/hollow/field/greenroads/ground.mjs [--check]
// World coordinates repeat every 256px. Strokes wrap across the same tile,
// including at corners, so the neighbouring atlas cell never leaks in.
import { readFileSync, writeFileSync } from 'node:fs'
import { PNG } from '../../../../scripts/hollow/node_modules/pngjs/lib/png.js'

const destination = new URL('../../../../games/hollow/field/greenroads/ground.png',import.meta.url)
const N = 256, columns = 4
const {floor, round, abs, min, max} = Math
// Rows are Alderwood, Rushfen, Kingspine, Sunbreak, Cinderholt and the tunnels.
// The wettest undertones stay cool even in the late summer of Sunbreak.
const biomes = [
  ['244934 356136 4c7838 628e3e 76a041 91b84b b4cb61 e0e987',
   '82533b 986541 a8794e bc9056 cea568 dfb979 edce8f f4dda6',
   '0e444f 155762 156970 1c7981 268b8b 3b9f9c 66beb0 a2e1ce',
   '795533 966432 b88532 cc9b3c ddb749 e6cc62 f2e188 f8eda0'],
  ['173738 235448 31664d 407c55 548c59 719f5c 93ae64 bacc79',
   '493d39 665345 795f49 907650 a68957 bc9d6c cfb581 e5ca99',
   '102e3e 123d48 155053 1c605c 287166 3a8273 58a38f 94c9a8',
   '143b38 22503f 3a6844 51803e 789944 99af54 bdbf63 e0dc86'],
  ['1c3540 2a4e49 3a6653 547a5c 648c61 82a267 a2ba79 c7d895',
   '4e4643 67554b 816756 927a5f a79072 bba585 d0bc97 e6d6b6',
   '123452 184669 215d7c 26738f 3989a4 5ca3b4 83bfce bce1e0',
   '244238 2a593e 38734a 508f59 70a865 9bbf75 bfd899 dbe7aa'],
  ['3a5429 546c2b 698331 839d35 95ae3a b1bf48 c5d25c e1dd7d',
   '865439 98623e ab7442 c38d4f d9a45c e9bd75 f5cf8a fbe4ab',
   '14484f 155c66 196f78 1f8787 359999 56aead 74c3b4 c1ead0',
   '835131 a46727 c17b27 d9932a eaad33 f5c743 fbdd65 fff3a0'],
  ['493c35 63482f 80562f 99652f ac7736 c68b37 e1a64a f8c35c',
   '633b30 804833 985633 a96b40 bf8353 d29b62 e4b77b f6d897',
   '1c3749 234859 285b6c 366b76 4b7f83 6b9994 91b2a0 bfcdb0',
   '4a2726 642b30 813138 9b3434 b94031 d8573a ed834a ffaf60'],
  ['171a26 252733 323343 404350 515662 636777 7a7f89 9ca3a8',
   '28252f 39333b 4c4041 594b45 715b48 846952 9c8062 b09c82',
   '0c1623 111e32 162a40 1c354c 214459 30546b 44778a 76acb5',
   '0f101a 171825 212331 2e2e40 3b3e50 4c4f60 5b6272 737986']
].map(set=>set.map(row=>row.split(' ').map(c=>parseInt(c,16))))
const atlas = new PNG({width:N*columns,height:biomes.length*N})
const target = new Uint32Array(N*N)
let state
function rnd(n) {
  state=(Math.imul(1664525,state)+1013904223)>>>0
  return floor(state*n/4294967296)
}
function pick(a) { return a[rnd(a.length)] }
const index=(x,y)=>((y&255)<<8)|(x&255)
const px=(x,y,c)=>{ target[index(x,y)]=c }
function rect(x,y,w,h,c) {
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) px(x+i,y+j,c)
}
function dot(x,y,c) { rect(x,y,2,2,c) }
function line(x,y,u,v,c) {
  const length=max(1,abs(x-u),abs(y-v))
  for(let k=0;k<=length;k++) px(x+round((u-x)*k/length),y+round((v-y)*k/length),c)
}
function scatter(n,f) {
  for(let i=0;i<n;i++) f(rnd(N),rnd(N))
}
// Periodic value noise. Restrict the lower frequencies so visual landmarks
// come from the authored survey, not an obvious recurring light or dark band.
function noise(w,h) {
  const cells=Array.from({length:w*h},()=>rnd(256)/128-1)
  const at=(u,v)=>cells[(u%w)+(v%h)*w]
  const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
  return (x,y)=>{
    const fx=(x&255)*w/N,fy=(y&255)*h/N
    const i=floor(fx),j=floor(fy)
    return mix(mix(at(i,j),at(i+1,j),fx-i),mix(at(i,j+1),at(i+1,j+1),fx-i),fy-j)
  }
}
function wash(p,mid=3,stretch=1) {
  const broad=noise(6,8*stretch),soft=noise(13,18*stretch),fine=noise(37,52*stretch)
  function band(x,y) {
    return min(6,max(1,round(mid+broad(x,y)*.92+soft(x,y)*.71+fine(x,y)*.42)))
  }
  for(let y=0;y<N;y+=2) for(let x=0;x<N;x+=2) dot(x,y,p[band(x,y)])
  return band
}
function pebble(x,y,w,p,level=4) {
  const h=round(w*.5),edge=p[level-2],base=p[level]
  rect(x,y+1,w,h,edge)
  rect(x+1,y+h,w-2,2,p[level-3])
  rect(x+1,y,w-2,h,base)
  rect(x,y+1,2,h-1,base)
  rect(x+1,y,w-3,1,p[level+1])
  if(w>7) rect(x+2,y+1,round(w*.36),1,p[level+2])
}
function blades(x,y,p,mid,n) {
  const h=rnd(4)+3
  rect(x-3,y,8,2,p[mid-2])
  rect(x-2,y-2,6,3,p[mid-1])
  for(let k=0;k<n;k++){
    const u=x+k*2-n,v=y-rnd(h)-1,d=pick([-2,-1,0,2])
    line(u,y,u+d,v,p[mid-1])
    line(u+1,y-1,u+d+1,v,p[mid+1])
    px(u+d+1,v,p[mid+2])
  }
}
function turf(row,p) {
  const band=wash(p,3.68)
  scatter(1550,(x,y)=>{
    const c=p[band(x,y)+pick([-1,0,1])]
    rect(x,y,rnd(5)+2,rnd(2)+1,c)
    if(!rnd(3)) rect(x+2,y+2,3,1,c)
  })
  scatter(86,(x,y)=>{
    for(let i=rnd(4)+2;i>0;i--){
      const u=x+rnd(23),v=y+rnd(14),m=min(5,max(2,band(u,v)))
      blades(u,v,p,m,rnd(3)+2)
    }
  })
  const flowers=[[0xffdc65,0xfdf1be],[0xe7abcf,0xe9e4ee],[0xb1bdeb,0xf7e6ac],[0xffcd58,0xf7f4bd],[0xec6c2f,0xffb536]][row]
  scatter(row===4?64:20,(x,y)=>{
    const accent=pick(flowers)
    for(let k=rnd(4)+2;k>0;k--){
      const u=x+rnd(15),v=y+rnd(10)
      if(row===4){
        rect(u,v+2,4,2,p[2])
        rect(u+1,v+1,3,2,accent)
        rect(u+3,v,2,2,p[6])
      } else {
        line(u,v,u-1,v+4,p[1])
        rect(u-2,v,5,3,p[2])
        rect(u-2,v,4,1,accent)
        rect(u-1,v-1,2,3,accent)
        px(u,v,0xffb637)
      }
    }
  })
  scatter([8,11,28,7,13][row],(x,y)=>pebble(x,y,rnd(5)+4,biomes[row===2?5:row][row===2?0:1]))
}
function track(row,p) {
  const band=wash(p,row===5?2.4:4.16)
  scatter(310,(x,y)=>{
    const m=max(2,min(5,band(x,y)))
    for(let k=0;k<5;k++){
      const u=x+rnd(15),v=y+rnd(10)
      rect(u,v,rnd(7)+1,rnd(2)+1,p[m+pick([-1,1])])
    }
  })
  // Small intermittent ruts that read as crushed earth at a bend.
  scatter(24,(x,y)=>{
    const c=p[band(x,y)-1]
    const w=rnd(27)+6
    for(let k=0;k<w;k++){
      const j=y+floor(k/6)
      if(rnd(6)) rect(x+k,j,1,2,c)
      if(!rnd(3)) rect(x+k,j+2,2,1,p[4])
    }
  })
  scatter(row===2?48:27,(x,y)=>{
    const c=band(x,y),m=min(5,max(3,c))
    for(let j=0;j<3;j++){
      pebble(x+rnd(20),y+rnd(15),4+rnd(j?4:9),p,m)
    }
  })
}
function stream(row,p) {
  const band=wash(p,2.92,3)
  scatter(430,(x,y)=>{
    const m=band(x,y)
    const w=rnd(12)+4,c=p[max(1,min(6,m+pick([-1,1])))]
    rect(x,y,w,2,c)
    rect(x+3,y-1,w-2,1,c)
    if(rnd(2)) rect(x+w-2,y+2,4,1,c)
  })
  scatter(54,(x,y)=>{
    const m=band(x,y),w=rnd(9)+6
    rect(x,y,w,1,p[min(6,m+2)])
    rect(x+3,y+1,w-4,1,p[min(6,m+1)])
    rect(x+w+1,y-1,4,1,p[m+1])
    if(row!==5&&!rnd(3)) rect(x+2,y,3,1,p[7])
  })
}

// Half-step planting: a view across the rows, with enough packed soil
// between them to keep the crops from reading as a second grass texture.
function grain(x,y,p) {
  const stalks=[]
  for(let i=0;i<6;i++){
    const u=x+2*i-6,v=y-rnd(8)-6,bend=rnd(6)-3
    line(u,y,u+bend,v,p[1])
    line(u+1,y,u+bend+1,v,p[4])
    line(u,y-2,u-5,y-5,p[3])
    line(u,y-2,u+4,y-7,p[5])
    stalks.push([u+bend,v])
  }
  for(const [u,v] of stalks){
    const m=rnd(3)+3
    rect(u-1,v-4,3,6,p[m-2])
    rect(u-1,v-5,2,5,p[m])
    rect(u,v-7,1,3,p[m+1])
    for(let i=0;i<3;i++)rect(u-1+i%2,v-i*2,2,1,p[m+2])
  }
}
function reeds(x,y,p) {
  for(let i=0;i<8;i++){
    const u=x+i*2-7,v=y-rnd(7)-12,d=rnd(10)-5
    line(u,y,u+d,v,p[0])
    line(u-1,y,u+d-1,v+2,p[3+rnd(3)])
    line(u-2,y,u+d-2,v+4,p[2])
    if(!(i%3)){
      line(u,y,u,v,p[5])
      rect(u-1,v-4,3,6,0x5e402f)
      rect(u-1,v-5,2,5,0xa86e34)
      rect(u-1,v-5,1,2,0xe9b863)
    }
  }
}
function leaves(x,y,p) {
  for(let j=0;j<3;j++){
    const w=7-j*2,v=y-5-j*2
    for(let k=0;k<5;k++){
      const u=x+round(w*(k-2)/2),top=v-rnd(4)
      rect(u-2,top,5,5,p[j+1])
      rect(u-1,top-2,3,6,p[j+2])
      rect(u-2,top,4,3,p[j+3])
      rect(u-1,top-2,3,2,p[j+5])
      rect(u-1,top+1,1,3,p[j+4])
      if(j===2)line(u,v,x,y-9,p[j+4])
    }
  }
}
function farm(row,p) {
  const soil=biomes[row][1]
  wash(soil,2)
  const plant=[grain,reeds,leaves,grain,leaves][row]
  const rows=[12,9,10,13,11][row]
  const bunches=plant===leaves?12:21
  const starts=[]
  for(let j=0;j<rows;j++){
    const baseline=round((j+.5)*N/rows)
    rect(0,baseline-9,N,10,soil[1])
    rect(0,baseline,N,3,soil[0])
    for(let k=0;k<98;k++){
      const x=rnd(N),y=baseline+2+rnd(5)
      rect(x,y,3+rnd(8),2,soil[pick([1,2,3,3,4])])
    }
    for(let i=0;i<bunches;i++){
      const x=round(N*(i+.5*(j%2))/bunches)+rnd(5)-2
      starts.push([x,baseline+rnd(5)-2])
    }
  }
  for(const [x,y] of starts){
    rect(x-7,y-2,13,3,soil[0])
    plant(x,y,p)
  }
}
// A dressed floor with staggered joints and chipped corners.
function flagstone(x,y,w,h,p) {
  const m=rnd(2)+3
  const cut=rnd(3)+1, chip=rnd(3)+1
  const depth=2
  for(let i=0;i<h;i++){
    const u=x+max(0,cut-i,i-h+chip)
    const end=x+w-max(0,chip-i,i-h+cut)
    const length=end-u
    if(length<=0)continue
    const c=i===0?m+1:i>=h-depth?1:m
    rect(u,y+i,length,1,p[c])
    rect(u,y+i,min(length,2),1,p[min(6,c+1)])
    px(end-1,y+i,p[c-1])
    if(i===h-depth) rect(u+1,y+i,length-2,1,p[m-1])
  }
  rect(x+cut+1,y+1,w-cut-chip-3,1,p[m+1])
  for(let j=0;j<w/4;j++){
    const u=x+4+rnd(w-9),v=y+2+rnd(max(1,h-depth-4))
    rect(u,v,2+rnd(4),1,p[m+pick([-1,1])])
  }
  if(!rnd(4)){
    let u=x+4+rnd(w-8)
    for(let i=0;i<min(h-depth-1,5+rnd(8));i++){
      u=max(x+3,min(u+rnd(3)-1,x+w-3))
      px(u,y+i,p[0])
      px(u+1,y+i,p[m+1])
    }
  }
}
function floorTiles(p) {
  target.fill(p[0])
  for(let y=7;y<N;y+=16){
    let x=rnd(30),left=N
    while(left>0){
      const w=left<42?left:min(left-16,18+rnd(16))
      flagstone(x,y,w-1,15,p)
      x+=w
      left-=w
    }
  }
  scatter(7,(x,y)=>{
    for(let j=0;j<4;j++) pebble(x+rnd(12),y+rnd(8),4+rnd(5),p,3)
  })
}
// Underground limestone follows uneven bedding planes. Each stone's
// top is lit from the upper left, the face beneath falls away into shadow.
function outcrop(x,y,w,h,p) {
  const cut=rnd(6)+2,roll=rnd(7)+4
  const m=rnd(2)+2,rise=rnd(3)+3
  const hx=noise(4,4)
  for(let i=0;i<w;i++){
    const side=min(i,w-i-1)
    const u=x+i, v=y+round(hx(u,y)*4.5)+max(0,cut-side)
    const face=round(hx(u+31,y+3)*5)+rise
    const depth=h+round(hx(u,y+23)*3)-max(0,roll-side)
    rect(u,v,1,depth+2,p[0])
    rect(u,v+1,1,depth-2,p[1])
    if(i===0||i===w-1)continue
    rect(u,v+1,1,depth-5,p[m-1])
    rect(u,v+1,1,max(1,min(depth-4,face+2)),p[m])
    rect(u,v,1,max(1,min(depth-7,face)),p[m+1])
    if(side>3)px(u,v,p[m+2])
    if(i<w*.35)rect(u,v,1,2,p[m+2])
  }
  let u=x+rnd(w>>1)+(w>>2)
  for(let j=0;j<min(12,h);j++){
    if(!rnd(2))u+=pick([0,1,-1])
    rect(u,y+j+3,2,1,p[1])
    if(j<5)px(u-1,y+j+3,p[m+1])
  }
}
function rock(p) {
  target.fill(p[0])
  const start=state
  // Repeat the first row for correct occlusion across the wrap.
  for(let y=0;y<=N;y+=16){
    if(y===N)state=start
    let left=N,x=rnd(40)
    while(left>0){
      const w=left<44?left:min(left-14,21+rnd(26))
      outcrop(x,y,w+rnd(6),20+rnd(4),p)
      x+=w
      left-=w
    }
  }
  scatter(24,(x,y)=>{
    for(let j=0;j<5;j++)pebble(x+rnd(14),y+rnd(6),4+rnd(5),p,3)
  })
}
function bake(row,col) {
  state=369203+row*40127+col*11371
  const p=biomes[row][col]
  target.fill(0)
  if(row===5&&col===0)floorTiles(p)
  else if(row===5&&col===3)rock(p)
  else [turf,track,stream,farm][col](row,p)
  if(process.argv.includes('--check'))checkSeam(row,col)
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const c=target[index(i,j)],off=4*((row*N+j)*atlas.width+col*N+i)
    if(!c)throw Error('Unpainted texel')
    atlas.data[off]=c>>16
    atlas.data[off+1]=c>>8
    atlas.data[off+2]=c
    atlas.data[off+3]=255
  }
}
// Surface samples cross the same texture boundary in every map. A strip
// of unrelated colours at a tile edge would make a fence across an entire
// forest. Compare the wrap's contrast with the interior of the same tile.
function checkSeam(row,col) {
  const gap=(a,b)=>abs((a>>16)-(b>>16))+abs((a>>8&255)-(b>>8&255))+abs((a&255)-(b&255))
  let dx=0,dy=0,sx=0,sy=0
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const c=target[index(x,y)]
    const h=gap(c,target[index(x-1,y)]),v=gap(c,target[index(x,y-1)])
    dx+=h
    dy+=v
    if(x===0)sx+=h
    if(y===0)sy+=v
  }
  if(dx===0||dy===0||N*sx>2.5*dx||N*sy>2.5*dy)
    throw Error('Check the edge of ground texture '+col+','+row)
}
for(let row=0;row<biomes.length;row++) for(let col=0;col<columns;col++) bake(row,col)
if(process.argv.includes('--check')){
  const saved=PNG.sync.read(readFileSync(destination))
  if(saved.width!==atlas.width||saved.height!==atlas.height||!saved.data.equals(atlas.data))
    throw Error('Greenroads ground atlas needs to be rebaked')
  console.log('24 ground textures match the Greenroads survey')
}else writeFileSync(destination,PNG.sync.write(atlas,{colorType:2}))
