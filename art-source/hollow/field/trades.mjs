// Fit the market and yard turnarounds to the same heel and eye lines as
// the hand-painted cast. The sheets contain front, east and back by row.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {PNG}=createRequire(new URL('../../../scripts/hollow/art.mjs',import.meta.url))('pngjs')
const views=new Map()
const ink=0x201629
const {round,floor,min,max,abs}=Math
// name, standing height, hem, outer edge of bodice, eye y (from crown)
const patterns=[
  ['baker',50,45,9,12], ['florist',49,51,8,12], ['urchin',41,46,7,12],
  ['fisher',49,45,9,11], ['carter',50,44,8,12], ['laundress',48,51,9,12],
  ['watchman',52,46,8,14], ['stablehand',49,44,7,11], ['gleaner',49,50,8,11],
  ['student',50,51,8,12], ['brewer',48,45,10,8],
  ['nell',47,49,8,12], ['tavi',49,44,7,12], ['ada',49,51,9,12],
  ['ivo',48,46,9,12], ['rue',48,49,8,12], ['garran',49,46,9,12]
]
export const workers=patterns.slice(0,11).map(p=>p[0])
export const walkers=patterns.slice(11).map(p=>p[0]).concat(workers)
for(const [group,first,cuts,rows] of [
  ['market',0,[0,292,518,753,991,1235,1536],[0,341,686,1024]],
  ['yard',6,[0,285,510,769,985,1250],[0,343,683,1024]],
  ['household',11,[0,275,502,752,995,1255,1536],[0,340,675,1024]]
]){
  const src=PNG.sync.read(readFileSync(new URL('./residents/'+group+'-trades.png',import.meta.url)))
  if(src.width!==1536||src.height!==1024)throw Error("Turnaround dimensions changed for "+group)
  for(let k=1;k<cuts.length;k++){
    const [name,height,hem,waist,eye]=patterns[first+k-1]
    const angles=[]
    for(let j=1;j<rows.length;j++){
      angles.push(register(src,cuts[k-1],rows[j-1],cuts[k],rows[j],height))
    }
    views.set(name,{angles,hem,waist,eye:56-height+eye})
  }
}

// Flood from the outside so flour, white sleeves and eye glints survive.
// Sample each output pixel over its whole square to keep thin hems visible.
function register(src,l,t,r,b,height){
  const {width,data}=src
  const matte=new Uint8Array(width*b)
  const queue=[t*width+l]
  let left=r,top=b,right=l,bottom=t
  while(queue.length){
    const n=queue.pop()
    if(matte[n])continue
    const x=n%width,y=floor(n/width)
    if(x<l||x>=r||y<t||y>=b)continue
    if(min(data[n*4],data[n*4+1],data[n*4+2])<208){
      left=min(left,x);top=min(top,y);right=max(right,x);bottom=max(bottom,y)
      continue
    }
    matte[n]=1
    queue.push(n+1,n-1,n-width,n+width)
  }
  const w=round((right-left+1)*height/(bottom-top+1))
  if(w<13||w>40)throw Error('Check sprite bounds '+[l,t,w,height])
  const out=[]
  for(let y=0;y<height;y++)for(let x=0;x<w;x++){
    const x1=left+round(x*(right-left+1)/w),x2=left+round((x+1)*(right-left+1)/w)
    const y1=top+round(y*(bottom-top+1)/height),y2=top+round((y+1)*(bottom-top+1)/height)
    let rr=0,gg=0,bb=0,n=0,dark=0
    for(let v=y1;v<y2;v++)for(let u=x1;u<x2;u++){
      const idx=v*width+u
      if(matte[idx])continue
      const p=idx*4
      rr+=data[p];gg+=data[p+1];bb+=data[p+2];n++
      if(data[p]+data[p+1]+data[p+2]<190)dark++
    }
    if(n<(x2-x1)*(y2-y1)*.37)continue
    const channel=c=>min(255,max(12,round((c/n*1.22-24)/8)*8))
    const color=dark>n*.55?ink:(channel(rr)<<16)|(channel(gg)<<8)|channel(bb)
    out.push([x-floor(w/2),y+56-height,color])
  }
  return out
}

// The animation shares the eight contact, passing and recovery beats of
// the roadfolk. Six extra cels in each idle row free the hands for tools.
export function trade(name,d,frame,walking){
  const {angles,hem,waist,eye}=views.get(name)
  const side=d===2, rear=d<2, diagonal=d%2
  const points=angles[side?1:rear?2:0]
  const leather=name==='tavi'?[0x551d36,0xce5437,0x942639]:[0x472636,0xb5723c,0x7e4129]
  const linen=[0x302337,0x60404b,0x433041]
  const phase=frame*Math.PI/4
  const sweep=walking?Math.cos(phase):0
  const lift=walking?round(2*abs(Math.sin(phase))):+(frame===2||frame===3)
  const work=!walking&&frame>=6
  const effort=work?[0,1,2,3,2,1][frame-6]:0
  const grid=Array.from({length:64},()=>new Uint32Array(64))
  const put=(x,y,c)=>{grid[y][32+x]=c}
  if(walking){
    // Plant two separate boots. The rear boot crosses behind the lead
    // leg and lifts on its return. The cloth layer hides the hip joint.
    for(const a of sweep>0?[-1,1]:[1,-1]){
      const step=a*sweep, dx=round(a*(side?1:5)+step*(side?7:diagonal?4:0))
      const toe=side?2:diagonal?1:a
      const sole=55-round(4*max(0,-a*Math.sin(phase)))+round(step*(side?0:diagonal?2:3)*(rear?-1:1))
      for(let y=42-lift;y<=sole;y++){
        const x=round(dx+(a*(side?1:4)-dx)*(sole-y)/(sole-41+lift))
        const boot=sole-y<7
        for(let k=-3;k<=3;k++){
          const u=x+k+(sole-y<3?toe:0)
          const tone=boot?leather:linen
          put(u,y,y===sole||abs(k)===3?ink:tone[k===-2||sole-y===6?1:k<1?2:0])
        }
      }
    }
  }
  for(const [u,v,c] of points){
    if(walking&&v>hem)continue
    let x=u,y=v
    const focus=max(0,min(1,(44-v)/12))
    const arm=!side&&abs(u)>=waist&&v>=30&&v<44
    const bend=max(0,min(1,(v-29)/9))
    if(walking){
      y-=lift
      if(diagonal)x+=round((rear?2:1)*focus)
      if(arm)y+=round(Math.sign(u)*sweep*2*bend)
      if(side&&v>27&&v<42&&u>=-5&&u<=1)x-=round(sweep*3*bend)
      if(v>40&&hem>47)x+=round(sweep*(v-40)*.15)
      if(name==='rue'&&u< -9&&v>26)x+=round(sweep*(u+9)*.24)
    }else{
      y+=round((effort*.7-lift)*focus)
      if(work){
        x+=round(effort*.58*focus)
        if(arm){
          y-=round(bend*(2+effort))
          x-=Math.sign(u)*round(3*bend)
        }
      }
    }
    if(!walking&&frame===4&&v===eye&&u>0&&u<9&&c===ink)continue
    put(x,y,c)
  }
  // Close one-pixel openings on the moving cuff and trouser seam.
  for(let y=1;y<61;y++)for(let x=1;x<63;x++){
    if(!grid[y][x]&&grid[y-1][x]&&grid[y+1][x])grid[y][x]=grid[y-1][x]
  }
  return grid
}
