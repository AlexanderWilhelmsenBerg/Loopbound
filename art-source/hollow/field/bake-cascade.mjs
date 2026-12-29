// Cold Spring • offline weakly compressible smoothed-particle hydrodynamics.
// Run with Node and FFmpeg after bake-spring.gd. Only the flipbook and its
// discharge samples ship. All spatial units are in native field pixels.
import {execFileSync} from "node:child_process";
import {writeFileSync} from "node:fs";
import {join} from "node:path";

const out=process.argv[2] ?? "games/hollow/field/water";
const fps=48, frames=4*fps, columns=16, overlap=36;
const width=96, height=160, left=208, top=32, stride=columns*width;
const {sin,cos,exp,sqrt,PI,floor,min,max,round}=Math;
const clamp=x=>max(0,min(1,x));
function smooth(a,b,x) {
  const f=clamp((x-a)/(b-a));
  return f*f*(3-2*f);
}

// Unroll the channel into transverse x and downstream s. Its two drops
// share a single inlet and outlet. A shallow shelf dissipates the first
// plunge, then the bed rolls over the second sill and gravity takes over.
const span=32, length=210, dt=1/(fps*5), h=2.25, h2=h*h;
const pad=40;
const nx=Math.ceil((span+2*pad)/h)+2, ny=Math.ceil(length/h)+2;
const buckets=new Int32Array(nx*ny), limit=12000;
const links=new Int32Array(limit);
const array=()=>new Float32Array(limit);
const x=array(), s=array(), u=array(), v=array(), foam=array(), dye=array();
const fleck=array(), rho=array(), pressure=array(), ax=array(), ay=array();
let count=0;
const lanes=36;
function feed(tick) {
  const a=2*PI*(tick%(fps*5*4))/(fps*5*4);
  const pulse=sin(a*7)+.51*cos(a*11);
  if (count+lanes>limit) throw Error("Channel overflow");
  for(let j=0;j<lanes;j++) {
    const i=count++, side=j/lanes;
    x[i]=(j+.5+.16*sin(j*41+a*121))*span/lanes;
    s[i]=.16+.14*cos(j*23+a*191);
    u[i]=5*sin(a*3+side*4)+2.3*cos(a*8+j*.7);
    v[i]=80+9*pulse+6*sin(a*5+j*.43)+3*cos(a*16+j*.16);
    // A passive streak from the upstream rapids travels with each parcel.
    dye[i]=.24*sin(j*.9+a*2+.9*cos(a*5+j*.28))+.2*cos(j*.53-a*3)
          +.34*sin(j*.37+a*19)+.29*cos(j*1.77+a*33)+.23*sin(j*17+a*62)
          +.32*cos(1.3*j+1.4*cos(j*.48-a*13)+.6*sin(a*7));
    const hash=sin((tick%960+1)*43.73+j*191.83)*4678.13;
    fleck[i]=hash-floor(hash);
    foam[i]=.16+.35*clamp(dye[i]);
  }
}

const neighbours=[0,1,nx-1,nx,nx+1];
// Visit pairs once, applying equal and opposite forces to both particles.
function pairs(density) {
  for(let row=1;row<ny-1;row++) for(let col=1;col<nx-1;col++) {
    const cell=row*nx+col;
    for(let i=buckets[cell];i>=0;i=links[i]) {
      for(const d of neighbours) {
        for(let j=d===0?links[i]:buckets[cell+d];j>=0;j=links[j]) {
          const dx=x[i]-x[j], dy=s[i]-s[j], q=1-(dx*dx+dy*dy)/h2;
          if(q<=0) continue;
          const w=q*q*q;
          if(density) {
            rho[i]+=w; rho[j]+=w;
          } else {
            const push=(pressure[i]+pressure[j])*6*q*q/h2;
            const viscosity=16*w/(rho[i]+rho[j]);
            const fx=push*dx+viscosity*(u[j]-u[i]);
            const fy=push*dy+viscosity*(v[j]-v[i]);
            ax[i]+=fx; ay[i]+=fy; ax[j]-=fx; ay[j]-=fy;
          }
        }
      }
    }
  }
}

// Some incoming parcels leave the shallow sheet at the first impact
// and on the shoulders of the lower sill. Transfer them to free flight in
// projected map coordinates. Keep the random choices tied to the parcel.
const airborne=[];
function scatter(i,upper,tick) {
  const side=x[i]*2/span-1;
  const phase=tick*dt*PI*.5;
  const burst=.66+.34*sin(7*phase+side*3)*cos(4*phase-1.5);
  const energy=clamp(v[i]/135);
  const chance=upper ? .031 : .103*smooth(.46,.87,Math.abs(side));
  // The second lip can release coherent strands where water runs past
  // the side boulders. Break-up is strongest during an incoming surge.
  const strand=!upper && Math.abs(side)>.77 &&
    (fleck[i]*143.17%1)<(.08+.59*smooth(.32,.91,sin(phase*5+side*3.5)+.29*dye[i]));
  if(!strand && (upper ? fleck[i] : (fleck[i]*23.9%1))>=burst*chance*(.43+.75*energy)) return false;
  const r=fleck[i]*15731%1, a=fleck[i]*9133%1, b=fleck[i]*30219%1;
  const dir=side+.23*(a-.5)<0 ? -1:1;
  const speed=v[i], cross=u[i];
  const px=upper ? 270+11*side : 251+14*side;
  const py=upper ? 62+1.6*b : 76-2*side+2*b;
  // The upper ledge kicks water up and across the shelf. The lower
  // edge throws narrow, faster streamers obliquely down the cliff.
  let vx=cross*.6+(upper ? -13+dir*speed*(.15+.42*r)
                           : -14+dir*speed*(.13+.42*r));
  let vy=upper ? -speed*(.23+.48*a) : speed*(.71-.91*a);
  if(strand) {
    vx=cross*.37+(dir<0 ? -44 : 6)+7*sin(phase*7+side*2)+8*(r-.5);
    vy=speed*(.67+.29*a);
  }
  airborne.push({px,py,vx,vy,age:0,upper,strand,life:upper ? .55 : .79,
                  weight:.55+.45*b,seed:a,secondary:false});
  return true;
}

function fly() {
  let kept=0;
  const fragments=[];
  for(const p of airborne) {
    p.age+=dt;
    const drag=p.secondary ? 2.6:1.28;
    p.vx*=1-drag*dt;
    if(p.strand && p.py>95) p.vx+=(p.px<241 ? 64 : -61)*dt;
    p.vy+=(560-p.vy*drag*.24)*dt;
    p.px+=p.vx*dt; p.py+=p.vy*dt;
    if(p.age>=p.life || p.py>=178 || p.px<left+1 || p.px>=left+width-1) continue;
    // Approximate the silhouettes of the two mossy side shelves. Spray
    // returning to the main sheet is absorbed instead of bouncing.
    if(!p.secondary && p.vy>0) {
      const right=p.px>261;
      const ledge=p.upper ? 68+max(0,270-p.px)*.23 :
        (right ? 112-(p.px-262)*.94 : 124-(224-p.px)*1.26);
      const rock=p.strand ? p.px>270 || p.px<218 : right || p.px<225;
      if(p.py>=ledge && (p.upper || rock)) {
        const col=floor(p.px)-left, row=floor(p.py)-top;
        const k=3*(row*width+col);
        if(!mask[k+1] && !mask[k+2]) {
          for(const dir of [-1,1]) {
            fragments.push({...p,age:0,life:.1+p.seed*.11,secondary:true,strand:false,
              vx:.23*p.vx+dir*(14+21*p.seed),vy:-min(49,p.vy*(.14+.11*p.seed)),
              weight:p.weight*(dir<0 ? .57 : .76)});
          }
        }
        continue;
      }
    }
    airborne[kept++]=p;
  }
  airborne.length=kept;
  airborne.push(...fragments);
}

function step(tick) {
  fly();
  if(tick%2===0) feed(tick);
  buckets.fill(-1);
  for(let i=0;i<count;i++) {
    const cell=(floor(s[i]/h)+1)*nx+floor((x[i]+pad)/h)+1;
    links[i]=buckets[cell]; buckets[cell]=i;
    rho[i]=1; ax[i]=ay[i]=0;
  }
  pairs(true);
  for(let i=0;i<count;i++) {
    // The free sheet thins as it accelerates. Do not pull particles
    // together under negative pressure where the sheet breaks into spray.
    const target=5.85-2.2*smooth(19,39,s[i])+1.6*smooth(39,57,s[i])
               -3.8*smooth(68,160,s[i]);
    pressure[i]=34*34*max(0,rho[i]-target)/(rho[i]*rho[i]);
  }
  pairs(false);
  let kept=0;
  for(let i=0;i<count;i++) {
    const y=s[i], lip=smooth(58,79,y);
    const upper=smooth(15,24,y)*(1-smooth(33,42,y));
    const shelf=smooth(34,42,y)*(1-lip);
    const gravity=540*(.17+.83*(upper+lip));
    const drag=(1-lip)*(.93*(1-upper)+2.35*shelf);
    // Rough stone under the shelf splits the sheet into winding rivulets.
    const stone=sin(x[i]*.86+.72*sin(y*.29))+.46*cos(x[i]*1.61-y*.17);
    let vx=u[i]+dt*(ax[i]-u[i]*(1.9+4*shelf)+shelf*145*stone);
    let vy=v[i]+dt*(ay[i]+gravity-drag*v[i]+shelf*78*stone);
    let px=x[i]+vx*dt;
    // The stone channel ends at the lip. Downstream the sheet has
    // free sides. Each parcel keeps the transverse kick of its own
    // eddy, so the silhouette evolves with travel time and pressure.
    if((y<17 || (y>=39 && y<67)) && (px<0 || px>span)) {
      px=min(span,max(0,px)); vx*=-.34;
    }
    const py=max(0,y+vy*dt);
    if(py>=length) continue;
    if((y<17 && py>=17) || (y<67 && py>=67)) {
      const side=px/span*2-1, a=tick*dt*PI*.5;
      const curl=sin(a*5+side*3.5)+.56*cos(a*13-side*4)+.28*sin(a*21+side);
      vx+=(y<17 ? 1.35 : 1.)*(side*2.5+curl*(3+8*side*side)+2*dye[i]);
    }
    if(px<=-pad || px>=span+pad) throw Error("Increase free flight grid");
    if(y<39 && py>=39 && scatter(i,true,tick)) continue;
    if(y<71 && py>=71 && scatter(i,false,tick)) continue;
    const churn=exp(-(((y-39)/5)**2))*(.75+.25*stone);
    const white=foam[i]+dt*(churn*13+min(3,Math.abs(ay[i])*.00076)-foam[i]*2.5);
    const k=kept++;
    x[k]=px; s[k]=py; u[k]=vx; v[k]=vy;
    dye[k]=dye[i]; foam[k]=clamp(white); fleck[k]=fleck[i];
  }
  count=kept;
}

// The optical mask holds the inlet and shelves. Between them, project
// the actual particle density across both sides of the hand-drawn channel.
const mask=execFileSync("ffmpeg",["-v","error","-i",join(out,"spring.png"),
  "-vf","crop="+width+":"+height+":"+left+":"+top,"-pix_fmt","rgb24","-f","rawvideo","-"]);
const pixels=[];
for(let row=0;row<height;row++) {
  const y=row+top+.5;
  const centre=288-14*smooth(35,52,y)-22*smooth(56,78,y)-10*smooth(76,121,y);
  const breadth=21+6*smooth(34,52,y)+10*exp(-(((y-65)/6)**2))
                 +11*smooth(72,106,y)+13*smooth(158,189,y);
  for(let col=0;col<width;col++) {
    const i=row*width+col, edge=max(mask[3*i+1],mask[3*i+2])/255;
    const dx=col+left+.5-centre;
    const reach=y+.19*dx;
    const extra=mask[3*i] && y>166 ? smooth(27,12,Math.abs(dx))*smooth(191,173,reach):0;
    const free=smooth(40,48,y)*(1-smooth(57,64,y))
              +smooth(68,83,y)*(1-smooth(167,180,y));
    if(!edge && !extra && !free) continue;
    const sy=y-32+9*smooth(34,46,y)+18*smooth(56,79,y);
    const turn=smooth(57,70,y)*(1-smooth(81,108,y));
    const coord=16+dx*span/breadth;
    const across=free ? coord : max(.6,min(31.4,coord));
    const along=sy+turn*(dx*.24+sin(dx*.57))+.1*dx;
    pixels.push({i,col,row,y,edge,free,alpha:edge?1:extra,across,along});
  }
}

// Accumulate moving parcels on a subpixel lattice, lengthening the exposure
// along the direction of travel. Density and entrained air drive the palette.
const pitch=2*(span+2*pad)+8, size=pitch*(length+12);
const foamBits=new Float32Array(size);
const mass=new Float32Array(size), light=new Float32Array(size);
function sample(a,px,py) {
  if(px<1 || px>=pitch-2) return 0;
  const ix=floor(px), iy=floor(py), b=iy*pitch+ix, t=px-ix, r=py-iy;
  return (1-r)*(a[b]*(1-t)+a[b+1]*t)+r*(a[b+pitch]*(1-t)+a[b+pitch+1]*t);
}
// Rasterize a short shutter exposure. The leading pixel catches the
// light, with a blue tail following the projected velocity.
function paintSpray(rgba) {
  for(const p of airborne) {
    const fade=smooth(0,.025,p.age)*smooth(p.life,p.life*.62,p.age)
      *smooth(0,5,min(p.px-left,left+width-p.px));
    const shutter=p.strand ? .024 : .014;
    const steps=Math.ceil(max(Math.abs(p.vx),Math.abs(p.vy))*shutter);
    for(let n=steps;n>=0;n--) {
      const dt=n*shutter/max(1,steps);
      const px=floor(p.px-p.vx*dt)-left, py=floor(p.py-p.vy*dt)-top;
      if(px<0 || px>=width || py<0 || py>=height) continue;
      const j=4*(py*width+px);
      const a=fade*p.weight*(n===0 ? 1 : (p.strand ? .87 : .68)-.44*n/steps);
      const remain=(1-a)*rgba[j+3]/255, alpha=a+remain;
      if(alpha<.02) continue;
      const tint=n===0 ? [231,255,251] : (p.strand ? [108,201,216] : [157,225,240]);
      for(let c=0;c<3;c++) rgba[j+c]=round((rgba[j+c]*remain+tint[c]*a)/alpha);
      rgba[j+3]=round(alpha*255);
    }
  }
}
function expose() {
  mass.fill(0); light.fill(0); foamBits.fill(0);
  let discharge=0;
  for(let i=0;i<count;i++) {
    const px=4+2*(x[i]+pad), py=5+s[i];
    if(s[i]>166 && s[i]<178) discharge+=v[i]*v[i];
    const radius=1.28+.0085*v[i];
    const bubble=fleck[i]>.962 || (s[i]>33 && s[i]<57 && fleck[i]>.87);
    const pigment=.49*dye[i]+.44*foam[i]+.16*(rho[i]-3.)/4.;
    for(let j=Math.ceil(py-radius);j<=py+radius;j++) {
      const a=1-((j-py)/radius)**2;
      for(let k=Math.ceil(px-2.65);k<=px+2.65;k++) {
        const w=a-((k-px)/2.65)**2;
        if(w<=0) continue;
        const b=j*pitch+k, m=w*w;
        mass[b]+=m;
        light[b]+=m*pigment;
        if(bubble) foamBits[b]+=m*w;
      }
    }
  }
  const rgba=Buffer.alloc(width*height*4);
  for(const {i,y,edge,free,alpha,across,along} of pixels) {
    const px=4+(across+pad)*2, py=5+along;
    const m=sample(mass,px,py);
    const ridge=(sample(mass,px-1,py)-sample(mass,px+1,py))/(2.+m);
    const white=sample(light,px,py)/max(.01,m);
    const upper=smooth(42,52,y)*(1-smooth(61,70,y));
    const curtain=smooth(69,84,y);
    const fall=upper+curtain;
    const plunge=smooth(139,178,y);
    const crest=exp(-(((along-40)/5.2)**2))+.65*exp(-(((along-74)/6)**2));
    const bank=edge ? 1.-.22*(1.-edge)*(1.-free) : 1.;
    const side=smooth(7,17,Math.abs(across-16));
    const veil=sample(mass,px-2,py)+sample(mass,px+2,py)+sample(mass,px,py-1)+sample(mass,px,py+1);
    const body=smooth(.16,1.6,m+.12*veil);
    const cover=max(1.-side,body)*smooth(0,5,min(i%width,width-1-i%width));
    const opacity=alpha+(cover-alpha)*free;
    if(opacity<=0) continue;
    const glint=.16*sin(across*.96+.41*sin(along*.098))+.09*cos(across*1.93);
    const bubble=smooth(.05,.42,sample(foamBits,px,py));
    const shelf=smooth(53,62,y)*(1-smooth(66,73,y));
    let value=.16+.28*fall+.19*crest+.35*plunge+.69*white+.42*ridge+fall*glint;
    value+=free*side*(.08+.18*(1.-body));
    value+=.5*bubble+.13*shelf*clamp(m-2.2);
    value*=.7+.3*smooth(.1,1.3,m);
    // Restrained tone steps preserve the small pixel clusters at field scale.
    const f=round(clamp(value)*13)/13;
    const shade=bank*(.58+.42*smooth(34,49,y));
    rgba[4*i]   = round(shade*(10+220*f*f+13*f));
    rgba[4*i+1] = round(shade*(72+177*smooth(-.04,1.,f)+10*shelf*(1-f)));
    rgba[4*i+2] = round(shade*(90+162*smooth(-.17,.98,f)-18*shelf*(1-f)));
    rgba[4*i+3] = round(255*opacity);
  }
  paintSpray(rgba);
  return {rgba,discharge};
}

// Pre-roll to steady flow. Bake an extra tail, then overlap that moving
// tail with the start at the same inlet phase. Never repeat an end frame.
const film=[];
for(let tick=0;tick<(frames*2+overlap)*5;tick++){
  step(tick);
  if(tick>=frames*5 && tick%5===0) film.push(expose());
}
const atlas=Buffer.alloc(stride*height*frames/columns*4);
const power=[];
for(let n=0;n<frames;n++) {
  const a=film[n], b=film[n+frames] ?? a;
  const mix=smooth(0,overlap,n);
  const tile=(floor(n/columns)*stride*height+(n%columns)*width)*4;
  for(let row=0;row<height;row++) {
    // Crossfade in premultiplied colour so a fading airborne droplet
    // keeps its highlights even over fully transparent rock pixels.
    for(let x=0;x<width*4;x+=4) {
      const i=row*width*4+x, output=tile+row*stride*4+x;
      const wa=a.rgba[i+3]*mix, wb=b.rgba[i+3]*(1-mix);
      if(wa+wb===0) continue;
      for(let c=0;c<3;c++) atlas[output+c]=round((a.rgba[i+c]*wa+b.rgba[i+c]*wb)/(wa+wb));
      atlas[output+3]=round(wa+wb);
    }
  }
  power.push(b.discharge+(a.discharge-b.discharge)*mix);
}
const mean=power.reduce((a,b)=>a+b,0)/frames;
const force=power.map((_,i)=>round(1000*(power[(i+frames-1)%frames]+2*power[i]+power[(i+1)%frames])/(4*mean)));
if(!mean || force.some(f=>!Number.isFinite(f)||f<100)) throw Error("Interrupted stream");
const lines=[];
for(let i=0;i<frames;i+=columns) lines.push("    "+force.slice(i,i+columns).join(", "));
writeFileSync(join(out,"cascade.gd"),[
  "extends RefCounted", "## Generated by bake-cascade.mjs. Impact momentum relative to the mean, in thousandths.",
  "const FPS := "+fps, "const COLUMNS := "+columns,
  "const ORIGIN := Vector2("+left+","+top+")","const IMPACT := [",lines.join(",\n"),"]",""
].join("\n"));
execFileSync("ffmpeg",["-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",
  stride+"x"+height*frames/columns,"-i","-","-frames:v","1",join(out,"cascade.png")],{input:atlas});
console.log(frames,"frames at",fps,"fps,",pixels.length,"projected pixels, impact range",min(...force),max(...force));
