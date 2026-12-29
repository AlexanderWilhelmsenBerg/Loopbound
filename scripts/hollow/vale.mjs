// Rebuild the valley from drainage, bedrock and erosion surfaces before fitting roads or placing props.
// All coordinates in the survey are twelve game pixels to the cell. No painted backgrounds are sampled.
import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import {PNG} from "pngjs";
const root=new URL("../../games/hollow/field/",import.meta.url);
const plan=JSON.parse(readFileSync(new URL("vale.json",root)));
const [w,h]=plan.extent,n=w*h;
const areas=JSON.parse(readFileSync(new URL("areas.json",root)));
const SCALE=12;
for(const region of ["west","north","south"]){
  const {roads,stops,props}=JSON.parse(readFileSync(new URL(region+"_reaches.json",root)));
  for(const key of Object.keys(roads))assert(!plan.roads[key],"Duplicate trail "+key);
  for(const key of Object.keys(stops))assert(!plan.gossip[key]&&key.startsWith(region+"_"),key);
  Object.assign(plan.roads,roads);
  Object.assign(plan.gossip,stops);
  plan.buildings.push(...props);
}
const {min,max,floor,round,abs,exp,sin,cos,sqrt,atan2,hypot,PI}=Math;
const clamp=t=>min(1,max(0,t));
const mix=(a,b,t)=>a+t*(b-a);
function smooth(a,b,v){
  const t=clamp((v-a)/(b-a));
  return t*t*(3-2*t);
}
function hash(x,y){
  let a=Math.imul(x,5531)^Math.imul(y,8796077);
  a=Math.imul(a^(a>>>16),0x45d9f3b);
  return ((a^(a>>>16))>>>0)/4294967296;
}
function noise(x,y,scale){
  const a=floor(x/scale), b=floor(y/scale);
  const u=smooth(0,1,x/scale-a),v=smooth(0,1,y/scale-b);
  return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v);
}
const grey=()=>new Uint8Array(n);
const floats=()=>new Float32Array(n);
const elevation=floats(),water=grey(),slope=floats(),bed=floats(),direction=grey();
const bank=floats().fill(999),rise=floats().fill(256);
const at=(x,y)=>y*w+x;
const bounded=(x,y)=>at(max(0,min(w-1,x)),max(0,min(h-1,y)));
function output(name,image){
  const path=new URL("places/alder_vale"+name+".png",root);
  if(process.argv.includes("--check")){
    const old=PNG.sync.read(readFileSync(path));
    assert(old.width===image.width&&old.height===image.height&&old.data.equals(image.data),"Regenerate "+name);
  }else writeFileSync(path,PNG.sync.write(image));
}
function colour(pic,k,r,g,b){
  const p=4*k;
  pic.data[p]=r;pic.data[p+1]=g;pic.data[p+2]=b;pic.data[p+3]=255;
}
// Short line segments along a cubic interpolant. River elevations interpolate
// linearly because cubic overshoot could put a rise in a nearly level reach.
function trace(nodes,visit){
  for(let i=1;i<nodes.length;i++){
    const a=nodes[i-1],b=nodes[i],l=nodes[max(0,i-2)],r=nodes[min(i+1,nodes.length-1)];
    const count=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/6);
    let prev=a;
    for(let j=1;j<=count;j++){
      const t=j/count;
      const p=a.map((v,k)=>k>=2?mix(v,b[k],t):
        mix(v,b[k],t*t*(3-2*t))+.5*t*(1-t)*((1-t)*(b[k]-l[k])-t*(r[k]-v)));
      visit(prev,p);prev=p;
    }
  }
}
function sweep(nodes,range,visit){
  trace(nodes,(a,b)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],inv=1/(dx*dx+dy*dy);
    const angle=round(255*(atan2(dy,dx)+PI)/(2*PI));
    const xmax=min(w-1,Math.ceil(max(a[0],b[0])+range)),ymax=min(h-1,Math.ceil(max(a[1],b[1])+range));
    for(let y=max(0,floor(min(a[1],b[1])-range));y<=ymax;y++)
      for(let x=max(0,floor(min(a[0],b[0])-range));x<=xmax;x++){
        const u=x-a[0],v=y-a[1],t=clamp((u*dx+v*dy)*inv);
        const d=sqrt((u-dx*t)**2+(v-dy*t)**2);
        if(d<range)visit(at(x,y),d,t,a,b,angle);
      }
  });
}
// The main valley widens between the two resistant rock gates. Offset bands
// preserve ridges on alternating banks. A second episode of incision leaves
// fragments of the older floodplain above the modern gravel bars.
const longitudinal=plan.water.Alder;
let section=1;
for(let x=0;x<w;x++){
  while(x>longitudinal[section][0])section++;
  const p=longitudinal[section-1],q=longitudinal[section],t=(x-p[0])/(q[0]-p[0]);
  const axis=mix(p[1],q[1],t),level=mix(p[2],q[2],t);
  for(let y=0;y<h;y++){
    const k=at(x,y),side=y<axis?-1:1;
    const fold=y+x*.18+45*sin(x*.008)+58*noise(x,y,122);
    const rib=.5+.5*cos(fold*.030);
    const flank=abs(axis-y);
    const bench=94+148*smooth(100,640,x)*smooth(2030,1640,x)+
      side*63*sin(.012*x)+98*(noise(x,y,170)-.5);
    const orchard=smooth(210,132,abs(x-350))*smooth(194,103,abs(y-718));
    const toe=flank-bench+44*(noise(x,y,67)-.5)-215*orchard;
    const lithology=.235+.18*rib+.23*noise(x,y,119);
    const regolith=18*(noise(x,y,58)-.5)+7*(noise(x,y,22)-.5);
    elevation[k]=level+4+11*smooth(-176,-123,toe)+max(0,toe)*lithology+
      smooth(-87,86,toe)*(regolith+13*rib)+4*noise(x,y,53);
  }
}
for(const [key,nodes] of Object.entries(plan.water)){
  for(let i=1;i<nodes.length;i++)assert(nodes[i][2]<nodes[i-1][2],key+" flows uphill");
  if(key!=="Alder"){
    const joins={"Gorge Burn":"Cold Spring","East Burn":"Gorge Burn"};
    const sink=plan.water[joins[key]??"Alder"];
    assert(sink.some(p=>p.slice(0,3).every((v,k)=>nodes.at(-1)[k]===v)),key+" misses its outlet");
  }
  const main=key==="Alder",race=key==="Millrace";
  const range=main?105:race?18:145;
  sweep(nodes,range,(k,d,t,a,b,angle)=>{
    const dist=d-mix(a[3],b[3],t),level=mix(a[2],b[2],t);
    if(dist<bank[k]){
      bank[k]=dist;bed[k]=level;direction[k]=angle;
    }
    // Feather the incision back into the surrounding slope. A fixed
    // vertical offset here produces circular walls around every source.
    const grade=level+max(0,dist)*(main?.16:race?1.3:.63);
    const fade=smooth(range*.18,range,d);
    rise[k]=min(rise[k],mix(grade,max(grade,elevation[k]),fade));
  });
}
const relief=new PNG({width:w,height:h}),survey=new PNG({width:w,height:h});
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=at(x,y);
  bank[k]+=(noise(x,y,13)-.5)*3+noise(x,y,3)-.5;
  water[k]=bank[k]<=0?1:0;
  const margin=smooth(0,11,bank[k]);
  const apron=max(0,bank[k])*.32;
  const rim=min(elevation[k],rise[k]+2);
  const z=mix(bed[k]+apron,rim,margin);
  elevation[k]=water[k]?bed[k]:max(1,z>151?151+93*(1-exp((151-z)/93)):z);
}
// Soften joints between spurs without lowering the banks or filling the bed.
for(const offset of [1,w]){
  const source=elevation.slice();
  for(let y=11;y<h-11;y++)for(let x=11;x<w-11;x++){
    const k=at(x,y);
    if(bank[k]<4)continue;
    let sum=0;
    for(let s=-10;s<=10;s++)sum+=source[k+s*offset]*(11-abs(s));
    elevation[k]=mix(source[k],sum/121,smooth(4,23,bank[k]));
  }
}
for(let k=0;k<n;k++){
  const v=round(elevation[k]);
  colour(relief,k,v,v,v);
}
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=at(x,y),z=elevation[k];
  const dx=(elevation[bounded(x+2,y)]-elevation[bounded(x-2,y)])*.25;
  const dy=(elevation[bounded(x,y+2)]-elevation[bounded(x,y-2)])*.25;
  slope[k]=sqrt(dx*dx+dy*dy);
  const light=min(1.28,max(.52,1+.28*dy+.21*dx))*(z%12<1.1?.83:1);
  const a=smooth(20,180,z);
  if(water[k])colour(survey,k,24,96,130);
  else colour(survey,k,min(255,(128+90*a)*light),min(255,(189-24*a)*light),min(255,(138-15*a)*light));
}

output("-survey",survey);

// Ground contact, vegetation and the floor texture all share this plan.
const road=floats().fill(999),bridge=grey(),open=grey(),clear=grey(),shadow=floats();
const marks=new PNG({width:w,height:h});
const rows=[];
for(const [name,span] of Object.entries(plan.bridges)){
  const [[x,y],[u,v],[a,b]]=span;
  const vertical=x===a;
  const radius=name==="Market bridge"?5:4;
  assert(water[at(u,v)]&&!water[at(x,y)]&&!water[at(a,b)],"Check bearings "+name);
  for(let j=y-(vertical?0:radius);j<=b+(vertical?0:radius);j++)
    for(let i=x-(vertical?radius:0);i<=a+(vertical?radius:0);i++)bridge[at(i,j)]=1;
}
for(const [name,[width,...pts]] of Object.entries(plan.roads)){
  const nodes=[];
  for(let i=0;i<pts.length;i+=2)nodes.push(pts.slice(i,i+2));
  sweep(nodes,width+14,(k,d)=>{road[k]=min(road[k],d-width)});
  trace(nodes,(_,p)=>{
    const x=round(p[0]),y=round(p[1]),k=at(x,y);
    assert(!water[k]||bridge[k],"Missing crossing "+name+" "+[x,y]);
  });
}
for(let k=0;k<n;k++){
  open[k]=bridge[k]||(!water[k]&&(road[k]<3||(slope[k]<.69&&elevation[k]<124)))?1:0;
}
// The local map owns its ground. Give each road a cut through the
// perimeter up to the existing, tested walking lane in the original scene.
const occupied=grey();
const mouths=Object.entries(plan.gates).map(([key,p])=>[key,key,...p]);
for(const [key,link] of Object.entries(plan.secondary))mouths.push([key,...link]);
for(const [id,[x,y,dx,dy]] of Object.entries(plan.footprints)){
  const size=id==="village_bellhollow"?[9600,6480]:areas[id].size??(id==="amulet_hollow"?[3840,2304]:[1080,720]);
  assert(dx*SCALE===size[0]&&dy*SCALE===size[1],"Never stretch "+id);
  for(let j=y;j<y+dy;j++)for(let i=x;i<x+dx;i++){
    const k=at(i,j);
    assert(!occupied[k]&&!bridge[k]&&road[k]>-1,"Footprint collision "+[id,i,j]);
    occupied[k]=1;clear[k]=1;open[k]=0;
  }
}
for(const [key,id,x,y] of mouths){
  const [ox,oy]=plan.footprints[id], [u,v]=plan.landings[key];
  assert(!occupied[at(x,y)]&&road[at(x,y)]<0,"Approach "+key);
  sweep([[x,y],[ox+u/SCALE,oy+v/SCALE]],6,(k,d)=>{
    if(d<3){open[k]=1;road[k]=min(road[k],d-3)}
    clear[k]=1;
  });
}
const thresholds=[...mouths.map(r=>r.slice(2)),...Object.values(plan.gossip).map(s=>s.at)];
for(const [x,y] of thresholds){
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)clear[at(x+i,y+j)]=1;
}
function place(kind,x,y,width,fixed=false){
  const tree=["oak","pine","apple","wood","ancient"].includes(kind);
  const radius=max(1,round(width*(tree?.145:kind==="bush"?.29:.426)));
  const depth=max(1,round(width*(tree?.088:fixed?.31:.19)));
  if(!fixed){
    if(x<radius||x>=w-radius||y<depth||y>=h-3)return;
    for(let j=-depth;j<=2;j++)for(let i=-radius;i<=radius;i++){
      const k=at(x+i,y+j);
      if(clear[k]||water[k]||road[k]<1.7||bridge[k])return;
    }
    // A tall crown can obscure a workstation even when its roots are clear.
    if(tree){
      if(plan.buildings.some(([type,u,v,span])=>["cottage","well","kiln","stall","sign"].includes(type)&&
          abs(x-u)<(width+span)*.44&&y>=v-3&&y-v<width*1.15))return;
      for(let j=0;j<width*.75;j+=3)if(road[at(x,y-j)]<1)return;
    }
  }
  for(let j=-depth;j<=1;j++)for(let i=-radius;i<=radius;i++){
    const k=at(x+i,y+j);
    if(fixed)assert(!water[k]&&road[k]>-1&&!clear[k],"Shift "+[kind,x,y]+" away from "+[x+i,y+j]);
    if(fixed||((i/radius)**2+((j+depth*.48)/(depth*.64))**2<1))open[k]=0;
  }
  const gap=fixed?.44:tree?.30:.42;
  for(let j=-floor(width*gap);j<=floor(width*gap*.55);j++)
    for(let i=-floor(width*gap);i<=floor(width*gap);i++)clear[bounded(x+i,y+j)]=1;
  const len=width*(tree?.48:.53);
  for(let j=-floor(len*.51);j<=floor(len*.46);j++)for(let i=-floor(len);i<=len*1.22;i++){
    const t=((i-.12*len)/len)**2+((j+.03*len)/(.46*len))**2;
    if(t<1)shadow[bounded(x+i,y+j)]=max(shadow[bounded(x+i,y+j)],1-t*.6);
  }
  rows.push([kind,x,y,width]);
}
for(const p of plan.buildings)place(...p,true);

const field=grey();
// The north terrace carries narrow curved grain strips, the older southern
// bench has rows of fruit trees with a grassy headland at each turn.
for(let y=386;y<558;y++)for(let x=912;x<1410;x++){
  const k=at(x,y),u=x+14*sin(y*.025);
  if(((u-977)/59)**2+((y-457+.18*(x-1045))/67)**2<1&&road[k]>4&&slope[k]<.28&&!clear[k]&&bank[k]>14)
    field[k]=floor(u%12)<11?1+floor(u/12)%3:0;
}
for(let y=0;y<3;y++)for(let x=0;x<8;x++)
  place("apple",319+x*17-y*3,606+y*7+round(4*sin(x*.6)),13);
let seed=26049;
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
function unplanted(x,y){
  const k=at(x,y);
  if(thresholds.some(([sx,sy])=>abs(x-sx)<9&&y>=sy-4&&y<sy+16))return true;
  return clear[k]||field[k]||water[k]||bank[k]<2||road[k]<2;
}
// Extend the local woodland with deep, irregular stands on the uphill
// side of each clearing. Break up the outline where the two forests meet.
const edges=Object.values(plan.footprints);
function woodlandEdge(x,y){
  return edges.some(([l,t,w,h])=>{
    const inset=min(x-l,l+w-x,y-t,t+h-y);
    return inset<0&&inset>-(7+noise(x,y,40)*37);
  });
}
for(let i=0;i<127000;i++){
  const x=30+floor(random()*(w-60)),y=24+floor(random()*(h-48)),k=at(x,y);
  if(unplanted(x,y))continue;
  const density=noise(x,y,99)*.6+noise(x,y,41)*.4;
  const verge=woodlandEdge(x,y);
  if(!verge&&(slope[k]>.64||elevation[k]>134)){
    // Expose a grassy lip only on a front-facing break in the slope
    // above accessible ground. Keep the back of the ridge bare.
    if(elevation[k]<125&&elevation[k]-elevation[k+8*w]>4.5&&density>.52&&open[k+16*w])
      place("ledge",x,y,16+floor(9*random()));
  }else if(density>(y>650?.32:.45)||verge){
    const spruce=(verge?.13:elevation[k]>76?.77:.24)>random();
    place(spruce?"pine":random()<.82?"wood":"oak",x,y,(spruce?9:14)+floor(7*random()));
  }
}
for(let i=0;i<66000;i++){
  const x=20+floor(random()*(w-40)),y=20+floor(random()*(h-40)),k=at(x,y);
  if(unplanted(x,y)||elevation[k]>128)continue;
  if(bank[k]<22||slope[k]>.23||noise(x,y,35)>.62)place(random()>.54?"rock":"bush",x,y,5+floor(4*random()));
}
rows.sort((a,b)=>a[2]-b[2]);
const props=new URL("places/vale-things.json",root);
const layout=JSON.stringify(rows).replaceAll("],[","],\n[")+"\n";
if(process.argv.includes("--check"))assert(readFileSync(props,"utf8").replaceAll("\r","")===layout,"Stale valley props");
else writeFileSync(props,layout);
// Only retain contiguous terrain. No disconnected island can accept a restored save.
const start=plan.gates.forest_path;
const queue=new Int32Array(n),seen=grey();
let count=1;
queue[0]=at(...start);seen[queue[0]]=1;
for(let i=0;i<count;i++){
  const k=queue[i],x=k%w;
  for(const p of [k-1,k+1,k-w,k+w]){
    if(!open[p]||seen[p]||abs(p%w-x)>1)continue;
    seen[p]=1;queue[count++]=p;
  }
}
for(const [x,y] of thresholds)assert(seen[at(x,y)],"Stranded at "+[x,y]);
for(let k=0;k<n;k++){
  if(road[k]<-2.3&&!seen[k]&&!water[k])throw Error("Road closed at "+[k%w,floor(k/w)]);
  colour(marks,k,seen[k]*255,water[k]*255,direction[k]);
}
output("-ground",marks);
output("-relief",relief);
console.log("Alder Vale",rows.length,"objects,",Object.keys(plan.bridges).length,"bridges,",count,"reachable cells");

// Six game pixels per terrain texel. Patches of ground cover follow moisture
// and shade, the gravel fringe follows the local bank and wagon ruts turn
// with each road. Taller assets remain independent, ordered by their roots.
const ground=new PNG({width:2*w,height:2*h});
function rgb(code){return [code>>16,(code>>8)&255,code&255]}
const palette=a=>a.map(rgb);
const grass=palette([0x244d3d,0x356445,0x4a803f,0x6b963b,0x8aab44,0xacc054,0xc5cc6a,0xe2dc7a]);
const granite=palette([0x343449,0x494a60,0x585e76,0x777b8c,0x968d8d,0xb3aaa0,0xcdbda9]);
const dirt=palette([0x6c503c,0x95603b,0xae7742,0xcb9354,0xe6b36e,0xf1cb87,0xffdfa0]);
const pool=palette([0x10374c,0x134c5d,0x145966,0x136e78,0x1a8791,0x38a5a5,0x74cbb4,0xb1e6cb]);
const wheat=palette([0x82602d,0xae7a2a,0xc99235,0xe7a738,0xf3c34b,0xffdb6c,0xffee8c]);
function pick(p,i){return p[min(p.length-1,max(0,floor(i)))]}
for(let j=0;j<h*2;j++)for(let i=0;i<w*2;i++){
  const x=i>>1,y=j>>1,k=at(x,y),z=elevation[k],salt=hash(i,j),a=noise(i,j,5),b=noise(i,j,16),c=noise(i,j,68);
  const cover=1.7*(a-.5)+2.2*(b-.5)+3*(c-.5)+.56*salt;
  let col;
  const edge=road[k]+(a-.5)*3+(b-.5)*3;
  if(water[k]){
    const wave=noise(i*.4,j,6);
    col=pick(pool,1.2+4.9*smooth(-22,0,bank[k])+wave*1.2+(salt>.94?.5:0));
  }else if(bank[k]<2.8+a*2){
    col=pick(granite,bank[k]<1.2?1+salt:1+3.5*a+salt);
  }else if(edge<0){
    const rut=abs(road[k]+2)<.5?-.7:0;
    col=pick(dirt,2.5+smooth(0,-2,edge)*1.3+.67*cover+rut+(salt>.954?1:0)-(salt<.035?1:0));
  }else if(field[k]){
    const furrow=(i+floor(28*sin(y*.025)))%8;
    col=pick(wheat,1.5+field[k]*.35+salt*2+(furrow<2?-2:0)+cover*.45);
  }else if((slope[k]>.5+a*.31||z>122+24*b)&&edge>2){
    const aspect=(elevation[bounded(x,y+5)]-elevation[bounded(x,y-5)])*.1;
    const stratum=sin(.3*z+1.2*b+noise(x,y,59));
    col=pick(granite,2.7+cover*.54+.56*stratum+.95*aspect+smooth(155,245,z));
  }else{
    const patch=3.65+cover-.94*smooth(19,3,bank[k])-.5*smooth(70,100,z);
    const tuft=hash(i>>1,floor((j+1)/3));
    col=pick(grass,patch+(edge<1?-1.45:0)+(tuft>.91?(j%3===0?-1.3:1.1):0));
    if(salt>.991&&b>.6)col=rgb(c>.55?0xffe382:0xfff3b7);
    if(edge<2.2&&salt>.55)col=pick(dirt,2+a*1.8);
  }
  const shade=shadow[k],light=1-shade*.44;
  colour(ground,j*2*w+i,round(col[0]*light),round(col[1]*light),round(col[2]*(1-.19*shade)));
}
output("",ground);
