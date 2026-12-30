// Bell Court was cut into the hillside above Well Market. The old lane
// skirts its west side. Loaded wagons take the newer stone bend to the east.
const {min,max,round,floor,abs,hypot,sin}=Math;
const unit=t=>max(0,min(1,t));
const smooth=t=>unit(t)**2*(3-2*unit(t));
const blend=(a,b,t)=>a+(b-a)*t;

export function courtRoads(roads){
  const cart=roads.find(([,x,y])=>x===1160&&y===2112);
  const west=roads.find(([,x,y])=>x===966&&y===2537);
  if(!cart||!west)throw Error("Missing Bell Court approach in town roads");
  return {cart,west};
}

// The rise happens *along* the east road. Spread part of it along both
// arms of the bend so even the outside wheel can get up the corner.
export function courtHeight(x,y,original,[left,right,mid,top,bottom,width,drop],[a,b]){
  const weight=smooth((x-790)/105)*smooth((1620-x)/140)*smooth((y-1690)/130)*smooth((2240-y)/103);
  const foot=94, upper=foot+drop;
  const west=foot+drop*smooth((2018-y)/212);
  const turn=smooth((x-1190)/205);
  const east=blend(foot+turn*9,upper-turn*8,unit((2112-y)/132));
  // Finish the last few units between the landing and the north street.
  const lane=x<mid?west:east+turn*6*smooth((1970-y)/130);
  // Above the west return, a grassy bank rolls out towards the homes.
  const bank=blend(23,135,smooth((1960-y)/60));
  const inside=smooth((x-left)/bank)*smooth((right-x)/23);
  const landing=upper-8*turn*(1-smooth((1980-y)/130));
  const lower=foot+turn*9;
  const stair=unit((bottom-y)/(bottom-top));
  const face=unit((b-y)/(b-a));
  const raised=blend(stair,face,smooth((abs(x-mid)-width)/24));
  const surface=blend(lower,landing,raised);
  return blend(original,blend(lane,surface,inside),weight);
}

// Find one contact on a polyline for each texel. The two ruts then follow
// the same turn as the movement graph, even where successive spans overlap.
function surface(ctx,line,cart){
  const {region,noise,pixels,mask,mix,light,stone,rock,hex}=ctx;
  const segments=[];
  let length=0;
  for(let i=1;i<line.length-2;i+=2){
    const x=line[i],y=line[i+1],dx=line[i+2]-x,dy=line[i+3]-y;
    const span=hypot(dx,dy);
    segments.push({x,y,dx,dy,span,offset:length});
    length+=span;
  }
  const gutter=hex("433f46"),ochre=hex("bd8655"),clay=hex("703f2c"),chalk=hex("edcf95");
  const paint=(x,y,n)=>{
    if(!(mask[n]&255))return;
    let d=1e6,s=0,side=0;
    for(const seg of segments){
      const u=x-seg.x,v=y-seg.y;
      const t=unit((u*seg.dx+v*seg.dy)/seg.span**2);
      const distance=hypot(u-t*seg.dx,v-t*seg.dy);
      if(distance>=d)continue;
      d=distance;
      s=seg.offset+seg.span*t;
      side=u*seg.dy-v*seg.dx;
    }
    if(d>35)return;
    const fleck=noise(x,y,3),wear=noise(x,y,10),fade=smooth(min(s,length-s)/40);
    const r=d+1.6*wear+.48*fleck;
    const signed=side>0?d:-d;
    let color=pixels[n];
    if(cart){
      // Ochre setts, bevelled joints and a single downhill drain on the
      // outside of the hairpin. Avoid transverse lines that read as treads.
      const row=floor((signed+48)/8),v=(signed+48)%8;
      const u=(s+row*9)%17;
      const grain=noise(row*17,floor((s+row*9)/17)*7,5);
      const base=light(ochre,1+.16*grain+.12*fleck+.08*wear);
      const sett=v<1||u<1?light(base,.68):v<2||u<2?light(base,1.22):base;
      color=mix(color,sett,.86*smooth((29-r)/9));
      const rut=abs(r-12-.9*sin(s*.08));
      if(rut<4){
        color=mix(color,rut<2.2?clay:chalk,(rut<2.2?.69:.35)*(.83+.16*wear));
      }
      if(side<0&&d>22&&d<30){
        const joint=s%14<1.5;
        const bar=s%78<13 && floor(s)%4<2;
        const shade=d<26?(bar?rock[4]:gutter):joint?stone[0]:d<28?stone[5]:stone[3];
        color=mix(color,light(shade,1+.16*fleck),.87*smooth(min(s-54,length-s-68)/36));
      }
    }else{
      // Well-worn, narrow residential lane. Pale irregular marginal stones
      // trace the bend above the cottages, away from the straight cart road.
      const sand=light(stone[3],.94+.13*wear+.14*fleck);
      color=mix(color,sand,.57*smooth((28-r)/13));
      if(r>21&&r<26&&s%16>2)color=mix(color,stone[r<23?5:1],.56);
    }
    pixels[n]=mix(pixels[n],color,fade);
  };
  if(cart)region(1290,2045,169,108,paint);
  else region(975,1955,85,171,paint);
}

export function dressCourt(ctx,{cart,west}){
  surface(ctx,cart,true);
  surface(ctx,[west[0],...west.slice(7)],false);
}

// The returning walls continue the stepped stone courses past both ends
// of the market frontage. Keep each cap, its slope and its footprint together.
export function returnWall(ctx,tier,profile){
  const {W,mask,pixels,mix,noise,light,rock,summer,shade,rgb,dot,oval,hex}=ctx;
  const [left,right,mid,,,width]=tier;
  for(const side of [-1,1]){
    const edge=side<0?left:right;
    const start=side<0?1922:2009;
    const [cap,toe]=profile(edge,tier).map(round);
    for(let y=start;y<=toe;y++){
      const k=y-start;
      const span=round(22*smooth(k/16));
      if(!span)continue;
      for(let i=-15;i<=span+4;i++){
        const x=edge-side*i,n=y*W+x;
        const g=noise(x,y,4);
        if(i<0){
          pixels[n]=mix(pixels[n],shade,.52*(1+i/15)**2);
          continue;
        }
        if(i>span){
          if(y<=cap)pixels[n]=mix(pixels[n],summer[3],.72);
          continue;
        }
        if(y>cap+4&&i>y-cap)continue;
        const course=floor(i/6),joint=(k+9*course)%18;
        let color=i%6===0||joint<2?rock[0]:i%6===5?rock[4]:rock[2+course%2];
        if(i>=span-6)color=k%20<2?rock[1]:i===span-6?rock[0]:i===span-5?rock[5]:rock[4];
        if((k%44<9&&i<12)||k<7)color=i<2||k%44<2?rock[1]:i<5?rock[3]:rock[4];
        pixels[n]=light(color,.94+.16*g);
        mask[n]=rgb(0,0,0);
      }
    }
    // Bell ivy spills over the stone lip. Separate clumps leave the joints
    // and the width of the masonry legible at walking scale.
    for(let i=10;i<abs(mid-edge)-width-12;i+=7){
      const x=edge-side*i;
      const [high,low]=profile(x,tier);
      const density=noise(x,high,20)+.37*sin(i*.21);
      if(density<-.31)continue;
      const y=round(high)-3;
      const fall=round((low-high)*unit(.18+density*.84));
      for(let d=fall;d>=0;d-=3){
        const u=x+round(2.5*sin(d*.41+x)),v=y+d;
        oval(u,v,4,3,summer[1]);
        oval(u-1,v-2,3,2,summer[3+abs((d+x)%3)]);
        dot(u-1,v-3,summer[7]);
        if((d+x)%9===0)oval(u+1,v,2,1,hex("ffca74"));
      }
    }
  }
}
