// Cold Spring • finite volume shallow-water fill at the native map resolution.
// Run with Node and FFmpeg after the optical mask and cascade have been baked.
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {join} from "node:path";
const dir=process.argv[2] ?? "games/hollow/field/water";
const {sin,cos,min,max,abs,floor,round,sqrt}=Math;
const clamp=x=>max(0,min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const mask=execFileSync("ffmpeg",["-v","error","-i",join(dir,"spring.png"),"-pix_fmt","rgb24","-f","rawvideo","-"]);
const W=360, H=340, above=80, N=W*(H+above), offset=W*above;
const type=new Uint8Array(N), cells=[], visible=[], inlet=[], outlet=[];
const neighbours=[-1,1,-W,W];
const array=()=>new Float64Array(N);
const bed=array(), depth=array(), u=array(), v=array(), right=array(), down=array();
const arrived=new Uint16Array(N);
const sumX=array(), sumY=array(), limit=array();
for(let p=0;p<W*H;p++) {
  const i=p+offset;
  if(mask[3*p]) type[i]=1; // basin
  else if(mask[3*p+1] || mask[3*p+2]) type[i]=2; // both drops
  if(type[i]) visible.push(i);
}
// Behind the upper canopy the stream continues up past the top of the view.
// The hidden part feeds the first visible cells without exposing an emitter.
for(let x=280;x<295;x++) {
  for(let i=W+x;i<offset+45*W && !type[i];i+=W) {
    type[i]=3;
    if(i<W*2) inlet.push(i);
  }
}
for(let i=0;i<N;i++) if(type[i]) cells.push(i);
if(visible.length>192*160 || mask.length!==W*H*3) throw Error("Unexpected spring mask size");

// Elevation climbs upstream along the channel. The bank shallows gradually
// and an uneven bed leaves small ridges exposed until the last moments.
const queue=[];
const dist=new Int32Array(N).fill(-1);
for(const i of visible) if(type[i]===1) {
  queue.push(i); dist[i]=0;
  const x=i%W, y=floor(i/W)-above;
  let shore=14;
  for(let dy=-12;dy<=12;dy+=2) for(let dx=-12;dx<=12;dx+=2) {
    if(!type[i+dy*W+dx]) shore=min(shore,sqrt(dx*dx+dy*dy));
  }
  const shelf=1.25*smooth(254,322,y)+.61*smooth(144,48,x);
  bed[i]=.12+shelf+.12*sin(.089*x+.05*y)+.11*cos(y*.143-x*.07)
        +.055*sin(.4*x+.1*y)+.6*smooth(13,1,shore);
  // Outflow crosses the submerged face under the north edge of the large
  // right-hand boulder. Its dry pixels and the far bank stay untouched.
  if(x>=267 && x<=301 && y>=229 && y<249 && (!type[i+W]||!type[i+2*W])) outlet.push(i);
}
for(let n=0;n<queue.length;n++) {
  const i=queue[n];
  for(const d of neighbours) {
    const j=i+d;
    if(type[j] && dist[j]<0) {
      dist[j]=dist[i]+1;
      bed[j]=3.+.05*dist[j]+.35*max(0,172-(floor(j/W)-above));
      queue.push(j);
    }
  }
}
if(queue.length!==cells.length || !outlet.length) throw Error("Disconnected spring or missing outlet");
const ids=Int32Array.from(cells);
const ticks=480, dt=1/ticks, samples=118, rate=12900, settle=22;
// Two unused tiles at the end store a sub-frame arrival timestamp.
const history=Buffer.alloc(1920*1920);
let added=0, removed=0;
function step(t) {
  // A constant upstream discharge with a short ramp to avoid a startup impulse.
  const feed=dt*rate*smooth(.03,.33,t)/inlet.length;
  for(const i of inlet) {depth[i]+=feed; added+=feed}
  // Damped face velocities on a staggered grid. Positive flux carries
  // water to the neighbour, negative flux carries it back. Solid faces
  // remain closed. Each face is shared, so the transfer cancels exactly.
  for(let n=0;n<ids.length;n++) {
    const i=ids[n], surface=bed[i]+depth[i];
    const damping=1/(1+dt*(type[i]===1?1.8:15));
    if(type[i+1]) {
      const vel=(u[i]+dt*5600*(surface-bed[i+1]-depth[i+1]))*damping;
      u[i]=max(-170,min(170,vel));
      right[i]=dt*u[i]*(vel>0?depth[i]:depth[i+1]);
    }
    if(type[i+W]) {
      const vel=(v[i]+dt*5600*(surface-bed[i+W]-depth[i+W]))*damping;
      v[i]=max(-215,min(215,vel));
      down[i]=dt*v[i]*(vel>0?depth[i]:depth[i+W]);
    }
    const outgoing=max(0,right[i])+max(0,down[i])-min(0,right[i-1])-min(0,down[i-W]);
    limit[i]=outgoing>depth[i] ? depth[i]/outgoing : 1;
  }
  for(let n=0;n<ids.length;n++) {
    const i=ids[n];
    right[i]*=limit[right[i]>0?i:i+1];
    down[i]*=limit[down[i]>0?i:i+W];
    depth[i]+=right[i-1]+down[i-W]-right[i]-down[i];
    if(depth[i]<-1e-7 || !Number.isFinite(depth[i])) throw Error("Invalid water depth at "+i+" tick "+round(t*ticks)+" value "+depth[i]+"");
    depth[i]=max(0,depth[i]);
    if(!arrived[i] && depth[i]>.02) arrived[i]=round(t*ticks)+1;
    if(t>=settle-2) {
      sumX[i]+=(u[i-1]+u[i])*.5;
      sumY[i]+=(v[i-W]+v[i])*.5;
    }
  }
  for(const i of outlet) {
    const drain=min(max(0,depth[i])*.35,max(0,bed[i]+depth[i]-2.15)*dt*600);
    depth[i]-=drain; removed+=drain;
  }
}
function record(frame) {
  let wet=0, pool=0, volume=0;
  for(let k=0;k<visible.length;k++) {
    const i=visible[k], d=depth[i];
    const x=192*(frame%10)+k%192, y=160*floor(frame/10)+floor(k/192);
    history[y*1920+x]=round(clamp(d/4)*255);
    if(frame===samples-1) {
      const time=arrived[i], first=1920*(1760+floor(k/192))+1536+k%192;
      if(!time) throw Error("Missing arrival time at "+i);
      history[first]=time&255;
      history[first+192]=time>>8;
    }
    if(d>.02){wet++; if(type[i]===1)pool++}
  }
  for(const i of ids) volume+=depth[i];
  if(abs(volume-added+removed)>.001) throw Error("Mass imbalance");
  if(frame===0 && wet!==0) throw Error("Spring should start dry");
  if(frame===samples-1 && wet!==visible.length) throw Error("Basin did not fill");
  if(frame%12===0 || frame===samples-1) console.log("Frame",frame,"wet",wet,"pond",pool,"volume",round(volume));
}
let previous=0;
for(let tick=0;tick<ticks*settle;tick++) {
  // 24 samples/s for the two fast drops, then 10/s for the spreading pool.
  const j=tick-2*ticks;
  if(j<0 && tick%(ticks/24)===0) record(tick/(ticks/24));
  if(j>=0 && j%(ticks/10)===0 && j/(ticks/10)<samples-48) record(48+j/(ticks/10));
  if(tick===(settle-1)*ticks) previous=removed;
  step(tick*dt);
}
const drained=removed-previous, retained=cells.reduce((s,i)=>s+depth[i],0);
if(abs(drained-rate)>rate*.02 || abs(retained+removed-added)>.001) throw Error("Outlet did not balance");
console.log("Plunge",arrived[offset+180*W+241]/ticks);
console.log("cells",visible.length,"inlet",inlet.length,"outlet",outlet.length,"in/s",rate,"out/s",round(drained));

// The two index channels map each visible pixel to its own history slot.
// The other two carry the settled velocity, even after the fill is over.
function save(name,data,w=W,h=H,fmt="rgba") {
  execFileSync("ffmpeg",["-v","error","-y","-f","rawvideo","-pix_fmt",fmt,"-s",w+"x"+h,"-i","-","-frames:v","1",join(dir,name+".png")],{input:data});
}
const lookup=Buffer.alloc(W*H*4,128);
function speed(value) {return 128+round(126*max(-1,min(1,value/(2*ticks*55))))}
for(let k=0;k<visible.length;k++) {
  const i=visible[k], pixel=4*(i-offset);
  lookup.set([k%192,floor(k/192),speed(sumX[i]),speed(sumY[i])],pixel);
}
save("basin_depth",history,1920,1920,"gray");
save("basin_cells",lookup);

// Dry slate chute and a graded gravel bed. Work directly on the native
// grid. Neither the bed nor the simulation can overwrite the bank.
const gravel=Buffer.alloc(W*H*4);
function hash(x,y) {
  let n=Math.imul(x,374761393)+Math.imul(y,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}
function noise(x,y) {
  const a=floor(x), b=floor(y), tx=smooth(0,1,x-a), ty=smooth(0,1,y-b);
  return mix(mix(hash(a,b),hash(a+1,b),tx),mix(hash(a,b+1),hash(a+1,b+1),tx),ty);
}
const earth=[0x1c2633,0x303345,0x393c49,0x464751,0x554f50,0x6b5c52,0x816e57,0x988158,0xb59968,0xd7b878,0xecd391];
const shale=[0x142032,0x22293b,0x303447,0x3a4051,0x484a56,0x59555a,0x666461,0x837a67,0x9e906e,0xb19a70,0xd4bc84];
for(const i of visible) {
  const x=i%W,y=floor(i/W)-above;
  const pool=type[i]===1;
  const grit=hash(x,y), h=noise(x/15,y/8), n=noise(x/4,y/3);
  let shadow=0;
  for(let d=1;d<12;d++) if(!type[i-d*W-floor(d/2)]) shadow+=.13;
  let shade=pool ? 4.35+1.92*smooth(175,309,y)+2.2*(h-.5)+1.47*(n-.5)+.51*grit :
      2.6+3*noise((x+.15*y)/7,y/24)+1.1*n+.35*grit;
  shade-=shadow+.9*smooth(190,159,y);
  // Staggered pebbles in the basin and long, fractured slabs up the wall.
  let palette=pool?earth:shale;
  for(const r of (pool?[3,6,12]:[5,13])) {
    const w=r*2,hgt=pool?1.29*r:r*3.5;
    const fy=(y+sin(x*.09)*2)/hgt, b=floor(fy);
    const fx=(x+(pool?sin(.2*y):.22*y)+hash(b,r)*w)/w, a=floor(fx);
    const stone=hash(a+610*r,b);
    if(pool && stone<.27+.024*r) continue;
    const dx=(fx-a-.34-.30*hash(a,b+19))/(.19+.28*stone);
    const dy=(fy-b-.39-.22*hash(a+89,b))/(.24+.21*hash(a,b+64));
    const q=dx*dx+dy*dy+.22*(grit-.5);
    if(q>1.22) continue;
    shade+=(r<5?.56:1.)*(q>.91?-1.48:dy>.26?-1.26:dy+dx<-.46?1.69:.27);
    if(stone>.79) palette=shale;
  }
  if(pool && grit>.965) shade+=1.35;
  const color=palette[max(0,min(palette.length-1,floor(shade)))];
  gravel.set([color>>16,(color>>>8)&255,color&255,255],(i-offset)*4);
}

// Linear gravity waves on the settled basin. Reflect at each solid
// face by coupling only open neighbours. Drive three parts of the
// plunge with staggered samples from the cascade's actual discharge.
// Only the moving band near the shore needs to be stored.
const impact=JSON.parse(readFileSync(join(dir,"cascade.gd"),"utf8").split("const IMPACT := ")[1]);
const poolIds=Int32Array.from(visible.filter(i=>type[i]===1));
const shore=[], jets=[];
const setback=array();
for(let k=0;k<visible.length;k++) {
  const i=visible[k];
  if(type[i]!==1) continue;
  const x=i%W,y=floor(i/W)-above;
  let dist=10;
  for(let b=-7;b<=7;b++) for(let a=-9;a<=9;a++) {
    if(!type[i+b*W+a]) dist=min(dist,sqrt(a*a+2.1*b*b));
  }
  if(dist<9 && y>=172) {
    setback[i]=dist;
    shore.push({i,k,energy:0});
  }
  for(let j=-1;j<=1;j++) {
    const r=((x-241-j*13)/6)**2+((y-182-2*j)/3.5)**2;
    if(r<7) jets.push({i,j,weight:Math.exp(-r)});
  }
}
const height=array(), impulse=array(), neighbourCount=new Uint8Array(N);
for(const i of poolIds) for(const d of neighbours) if(type[i+d]===1) neighbourCount[i]++;
const hz=240, period=hz*8, poses=120, stepSize=period/poses;
const frames=new Float32Array((poses+15)*shore.length);
for(let t=0;t<period*2+15*stepSize;t++) {
  const theta=t*2*Math.PI/period;
  for(const {i,j,weight} of jets) {
    const force=impact[(floor(t/5)+impact.length+7*j)%impact.length]/1000-1;
    impulse[i]+=weight*(force+.13*sin(13*theta+j*2)+.08*cos(23*theta-3*j));
  }
  for(let n=0;n<poolIds.length;n++) {
    const i=poolIds[n];
    const lap=height[i+1]+height[i-1]+height[i-W]+height[i+W]-neighbourCount[i]*height[i];
    // Courant 0.48. The submerged outlet absorbs part of the returning wave.
    impulse[i]=.995*impulse[i]+.48*.48*lap;
  }
  for(const i of outlet) impulse[i]*=.91;
  for(let n=0;n<poolIds.length;n++) {
    const i=poolIds[n];
    height[i]+=impulse[i];
  }
  if(t>=period && t%stepSize===0) {
    let mean=0;
    for(const i of poolIds) mean+=height[i]/poolIds.length;
    const frame=(t-period)/stepSize;
    for(let q=0;q<shore.length;q++) {
      const {i}=shore[q], value=height[i]-mean;
      frames[frame*shore.length+q]=value;
      if(frame<poses) shore[q].energy+=value*value/poses;
    }
  }
}
const waves=Buffer.alloc(1920*1920,128);
for(let q=0;q<shore.length;q++) {
  const {i,k,energy}=shore[q];
  if(!(energy>0 && Number.isFinite(energy))) throw Error("Inactive shoreline");
  for(let f=0;f<poses;f++) {
    const j=f*shore.length+q;
    const z=f<15 ? mix(frames[j+poses*shore.length],frames[j],smooth(0,15,f)) : frames[j];
    const x=192*(f%10)+k%192, y=160*floor(f/10)+floor(k/192);
    waves[y*1920+x]=round(128+124*Math.tanh(z/(.4+1.42*sqrt(energy))));
  }
  // Distance in the bed's alpha channel. Opaque texels are always deep.
  gravel[4*(i-offset)+3]=round(setback[i]*26);
}
console.log("Wash pixels",shore.length);
save("basin_wash",waves,1920,1920,"gray");
save("basin_bed",gravel);
