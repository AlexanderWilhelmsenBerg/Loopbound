// Rebuild with node art-source/hollow/field/greenroads/bake.mjs after
// npm ci --prefix scripts/hollow. No 15K textures in the APK. One texel per
// survey square, with opaque RGB floor weights, grouped upright contacts,
// and walkable rows consumed directly by the navigator.
import {PNG} from '../../../../scripts/hollow/node_modules/pngjs/lib/png.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {regions} from './survey.mjs'
import assert from 'node:assert/strict'
const target=new URL('../../../../games/hollow/field/greenroads/',import.meta.url)
const check=process.argv.includes('--check')
const {sin,cos,floor,ceil,round,hypot,min,max,abs}=Math
const clamp=x=>min(1,max(0,x))
const pitch=24
const foot=[[208,82],[172,74],[184,72],[216,88],[224,92],[184,42],[146,74],[146,62],[226,76],[124,68],[128,43],[93,47]]
function bake(data,id){
  const cave=id===5, w=cave?146:640,h=cave?98:480,N=w*h
  const index=(x,y)=>y*w+x,inside=(x,y)=>x>0&&x<w-1&&y>0&&y<h-1
  const mask=new PNG({width:w,height:h}), roads=new Float32Array(N), wet=new Float32Array(N)
  const blocked=new Uint8Array(N), used=new Uint8Array(N), tilled=new Uint8Array(N)
  const points={}, chunks={}, spans=[], fences=[], posts=structuredClone(data.posts)
  let seed=1959+id*743
  function dice(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return floor(n*seed/4294967296)}
  function range(x,y,a,b,c,d,fn){
    for(let v=max(0,y-b);v<=min(h-1,y+d);v++)for(let u=max(0,x-a);u<=min(w-1,x+c);u++)
      fn(index(u,v),u,v)
  }
  function occupy(x,y,a,b,c,d){range(x,y,a,b,c,d,i=>{used[i]=1})}
  function put(kind,x,y,sz=0){
    const key=String(floor(y/16)*40+floor(x/16))
    ;(chunks[key]??=[]).push([kind,x,y,sz])
  }
  const center=y=>{
    const [mid,a,b,,phase]=data.river
    return mid+a*sin(y*.022+phase)+b*sin(y*.049+phase+2)+5*sin(y*.109+phase)
  }
  if(!cave)for(const [i,y] of data.bridges.entries()){
    const x=round(center(y))
    posts["west"+i]=[x-26,y]; posts["east"+i]=[x+26,y]
    spans.push([x,y,data.river[3]+5])
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let weight=0
    if(!cave){
      const bridge=spans.find(([,by])=>abs(y-by)<16)
      const straight=bridge?clamp((16-abs(y-bridge[1]))/11):0
      const u=center(y)*(1-straight)+(bridge?.[0]??0)*straight
      weight=clamp(data.river[3]+(1-straight)*(sin(y*.15)+1.1*cos(y*.25))+1-abs(x-u))
    }
    for(const [a,b,rx,ry] of data.water){
      const dist=hypot((x-a)/rx,(y-b)/ry)
      if(dist<1.4) weight=max(weight,clamp((1-dist)*min(rx,ry)+sin(.4*x)+.7*sin(.5*y)))
    }
    wet[index(x,y)]=weight
  }
  // Rounded junctions and two scales of deviation along surveyed courses.
  function dab(x,y,r){
    const i=ceil(r+1)
    range(round(x),round(y),i,i,i,i,(k,u,v)=>{
      roads[k]=max(roads[k],clamp(r+.6-hypot(u-x,v-y)))
    })
  }
  for(const sequence of data.links){
    const keys=sequence.split(' ')
    for(let k=1;k<keys.length;k++){
      const [x,y]=posts[keys[k-1]], [a,b]=posts[keys[k]]
      const len=hypot(a-x,b-y), phase=dice(100)
      const straight=keys[k-1].startsWith("west")&&keys[k].startsWith("east")
      for(let n=0;n<=ceil(len*2);n++){
        const t=n/ceil(len*2), f=sin(Math.PI*t), s=n*.5
        const drift=straight?0:f*(sin(s*.082+phase)*min(7,len*.085)+sin(s*.225)*min(2,len*.017))*(cave?.33:1)
        dab(x+(a-x)*t+drift*(b-y)/len,y+(b-y)*t-drift*(a-x)/len,cave?2.25:2.6+.5*sin(s*.11))
      }
    }
  }
  for(const [key,[x,y]] of Object.entries(posts)){
    if(/^(home|cabin|farm|worker|arch|tower|shrine|cache|tunnel|to\d|s\d)$/.test(key)){
      points[key]=[x,y]
      occupy(x,y,7,8,7,6)
      dab(x,y,key==='farm'?8:4)
    }
    if(cave){
      const width=key.startsWith('s')?7:4
      range(x,y,width,5,width,5,i=>{roads[i]=1})
    }
  }
  // The boards are the only legal contacts over a river. Posts on both
  // sides sit beyond the foot lane. No dry-looking strip on a wet bank.
  const deck=(x,y)=>spans.some(([cx,cy,r])=>abs(x-cx)<=r&&abs(y-cy)<=2)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=index(x,y)
    if(!inside(x,y)||wet[i]>=.45||(cave&&roads[i]<.44))blocked[i]=1
    if(wet[i]>.15)roads[i]=0
    if(deck(x,y))blocked[i]=0
    if(wet[i]>.05||roads[i]>.06||!inside(x,y))used[i]=1
  }
  for(const [x,y,r] of spans) {
    occupy(x,y,r+1,4,r+1,4)
    for(let u=x-r;u<=x+r;u++)for(const v of [y-3,y+3])blocked[index(u,v)]=1
  }
  function free(x,y,a,b,c,d){
    if(!inside(x-a,y-b)||!inside(x+c,y+d))return false
    for(let v=y-b;v<=y+d;v++)for(let u=x-a;u<=x+c;u++)if(used[index(u,v)]||blocked[index(u,v)])return false
    return true
  }
  function building(kind,x,y){
    const [width,depth]=foot[kind], r=round(width/48),back=ceil(depth/24)-1
    range(x,y,r,back,r,0,(i,u,v)=>{
      if(kind===5&&abs(u-x)<=1)return
      assert(!wet[i], 'Wet foundation '+[id,kind,x,y])
      blocked[i]=1; roads[i]=0
    })
    occupy(x,y,r+2,back+3,r+2,3)
    put(kind,x,y)
  }
  if(!cave){
    for(const [name,kind] of Object.entries({cabin:data.house,farm:3,worker:[1,2,0,0,1][id],arch:5,tower:6,shrine:7,cache:10,tunnel:id===1?9:8})){
      if(!posts[name])continue
      const [x,y]=posts[name]
      building(kind,x,y-2)
    }
    for(const key of ['cabin','worker','farm']){
      const [x,y]=posts[key]
      let homes=0
      for(const [dx,dy] of [[13,-3],[-14,1],[17,9],[-16,11],[5,16],[-6,16],[0,-16],[26,-4],[-27,-6]]){
        if(!free(x+dx,y+dy,5,5,5,2))continue
        const kind=key==='farm'?(homes===0?4:homes===1?11:dice(4)):homes===0?11:dice(3)
        building(kind,x+dx,y+dy)
        if(++homes===(key==='farm'?(id===3?6:4):2))break
      }
      if(key==='farm')assert(homes>=2,'No barn or well '+id)
    }
    // Tilled strips leave their own headlands. Reserve the fence first
    // and keep a gap between every pair of fields.
    for(const name of ['farm','cabin','worker']){
      const [cx,cy]=posts[name]
      let count=0
      const lots=[]
      for(let j=-5;j<=5;j++)for(let k=-5;k<=5;k++)lots.push([cx+14*k,cy+11*j])
      lots.sort(([x,y],[a,b])=>hypot(cx-x,cy-y)-hypot(cx-a,cy-b))
      for(const [x,y] of lots){
        if(!free(x,y,6,5,6,5))continue
        range(x,y,5,4,5,4,i=>{tilled[i]=1;used[i]=1;blocked[i]=1})
        for(const side of [-1,1])fences.push([x-5,y+side*4,11])
        if(++count===(name==='farm'?(id===3?24:7):(id===3?6:1)))break
      }
      assert(count>0)
    }
    for(const [key,[x,y]] of Object.entries(posts)){
      if(key in points||/^(west|east)/.test(key))continue
      // Smaller holdings and ruined outbuildings frame the branch points.
      for(const [u,v] of [[x-8,y-7],[x+9,y-7],[x+12,y+12],[x-11,y+12]]){
        if(free(u,v,6,6,6,3)){building(id===3?3:[0,1,2,5,6,7][dice(6)],u,v);break}
      }
    }
    for(let n=0;n<61000;n++){
      const x=2+dice(w-4),y=2+dice(h-4)
      const richness=sin(x*.103+y*.06)+sin(y*.142-x*.013)+cos(x*.054+y*.028)
      if(dice(100)>49+richness*19||!free(x,y,2,2,2,3))continue
      const kind=data.trees[dice(data.trees.length)]
      const size=125+dice(77)
      put(kind,x,y,size);occupy(x,y,1,1,1,1)
      range(x,y,1,0,1,0,i=>{blocked[i]=1})
      const dir=dice(2)?1:-1
      if(dice(5)===0)put(27,x,y,dir)
      if(dice(3)===1&&free(x+dir*2,y,0,0,0,1)){
        put(24,x+dir*2,y,39+dice(25));used[index(x+dir*2,y)]=1
      }
    }
    for(let n=0;n<10870;n++){
      const x=dice(w),y=dice(h)
      if(!free(x,y,1,1,1,1))continue
      const stone=dice(10)<(id===2?7:3),size=stone?46+dice(49):40+dice(35)
      put(stone?25:24,x,y,size);occupy(x,y,1,1,1,1)
      if(stone||size>60)blocked[index(x,y)]=1
    }
  } else {
    for(const [key,[x,y]] of Object.entries(posts)){
      if(/^to/.test(key))building(9,x,y-2)
      else if(/^s/.test(key)){
        if(/^s\d/.test(key))building(10,x,y-2)
      }
      for(const side of [-1,1])put(29,x+side*3,y+1)
      if(key.startsWith('s')&&free(x-5,y-2,0,0,0,0))put(25,x-5,y-2,63)
    }
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const k=index(x,y)
      if(roads[k]<.44&&roads[k+w]>=.44)put(28,x,y)
    }
  }
  for(const [key,[x,y]] of Object.entries(points)){
    const i=index(x,y)
    assert(!blocked[i],'Blocked '+id+' '+key)
    if(['cabin','farm','worker'].includes(key))blocked[i]=1
  }
  const start=Object.values(points)[0]
  const queue=[index(...start)+w], reached=new Uint8Array(N)
  reached[queue[0]]=1
  for(let n=0;n<queue.length;n++){
    const i=queue[n]
    for(const v of [i+1,i-1,i+w,i-w]){
      if(!blocked[v]&&!reached[v]){reached[v]=1;queue.push(v)}
    }
  }
  for(const [key,p] of Object.entries(points))
    assert(reached[index(...p)+w],'No foot route to '+id+' '+key)
  if(!cave)assert(queue.length>N*.71,'Too little land '+id)
  // Unconnected islands never count as accessible ground or valid save points.
  const runs=[]
  for(let y=0;y<h;y++){
    let from=-1
    for(let x=0;x<w;x++){
      const i=index(x,y)
      if(!reached[i]&&from<0)from=x
      if(from>=0&&(reached[i]||x===w-1)){
        runs.push(index(from,y),x-from+(x===w-1?1:0));from=-1
      }
      mask.data.set([round(roads[i]*255),round(wet[i]*255),tilled[i]*255,255],4*i)
    }
  }
  const name=new URL('sheet'+id+'.json',target),pic=new URL('floor'+id+'.png',target)
  const json=JSON.stringify({w,h,points,spans,fences,chunks,runs,area:queue.length*pitch*pitch})+'\n'
  if(check){
    assert(json===readFileSync(name,'utf8').replaceAll('\r',''),'Resurvey map '+id)
    assert(PNG.sync.read(readFileSync(pic)).data.equals(mask.data),'Stale floor '+id)
  }else{
    writeFileSync(name,json);writeFileSync(pic,PNG.sync.write(mask))
  }
  console.log(id,queue.length*pitch*pitch,'reachable px²,',Object.values(chunks).flat().length,'uprights')
}
regions.forEach(bake)
