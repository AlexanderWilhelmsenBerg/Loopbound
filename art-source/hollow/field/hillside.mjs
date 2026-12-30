// Architectural details sit on the front of the occupied house. Use the
// household id, never the display name or today's moving conversation pin.
import {readFileSync} from "node:fs";
import {buildings,foundation} from "./joinery.mjs";
const schedules=JSON.parse(readFileSync(new URL("../../../games/hollow/field/residents/day.json",import.meta.url)));
const offsets={
  nell:52,tavi:-40,ada:-39,ivo:-60,rue:30,garran:-49,baker:-29,florist:34,
  urchin:-45,fisher:46,carter:-51,laundress:33,watchman:46,stablehand:-35,
  gleaner:42,student:30,brewer:-30,maren:72,poll:29,sema:-30,serah:-86,
  bess:-34,orren:-29,patient:-37,miller:-72,quarryman:28,watchkeeper:51,toren:-68
};
const {abs,round,max,min,sin,cos,hypot,floor}=Math;

export function hillside(ctx,heights){
  const {W,H,stage,mark,pixels,mask,region,noise,light,mix,hex,trunk,stone,summer,oval,dot}=ctx;
  for(const [id,{home:[u,v]}] of Object.entries(schedules)){
    const home=buildings.find(([,x,y])=>abs(x-u)<60&&v-y>=20&&v-y<=55);
    if(!home)throw Error("No sill for "+id);
    const [kind,x,y,size]=home;
    const dx=offsets[id], [left,right]=foundation(kind);
    if(!dx||abs(dx)<28||abs(dx)>(right-left)*size/2+1)throw Error("Check doorstep "+id);
    stage.push(["doorstep",x+dx,y+5,id]);
  }
  // The net is hung from two existing piles. The drying poles stand either
  // side of the landing, outside the open cart channel.
  stage.push(["net",278.5,3069],["fish-rail",498,3045],["reed-basket",606,3254]);
  mark(279,3067,37,5);
  mark(498,3045,33,5);
  mark(606,3254,14,8);
  for(const [x,y] of [[677,430],[1137,914],[601,763],[1355,1230]]){
    stage.push(["stook",x,y]);
    mark(x,y-3,13,9);
  }
  // Outside wall round the washing green. Pots grow up around the supports.
  for(const [x,y] of [[2444,2355],[2852,2355],[2448,2525],[2172,576],[1930,537]]){
    stage.push(["hollyhock",x,y]);
    mark(x,y-3,8,5);
  }
  // Packed clay and torn turf at the edge of the farm tracks.
  function wear(x,y,w,h,c){
    region(x,y,w,h,(u,v,n,dx,dy)=>{
      if((mask[n]>>8&255)>178)return;
      const d=hypot(dx/w,dy/h)+noise(u,v,6)*.14;
      if(d<1)pixels[n]=mix(pixels[n],light(c,1+noise(u,v,2)*.19),min(.72,2*(1-d)));
    });
  }
  for(const [x,y,w,h] of [[562,427,160,52],[1047,442,63,25],[673,460,65,40],
      [1313,947,40,23],[558,1210,70,40],[1320,1261,66,19]]){
    wear(x,y,w,h,hex("aa6731"));
    for(let i=0;i<w*2;i++){
      const a=x+round(w*sin(7+i*x*.29)*.94),b=y+round(h*sin(15*i+y+sin(i*3.76))*.76);
      const tone=i%3?hex("efbc59"):trunk[2];
      for(let k=0;k<5;k++)dot(a+k,b+round(k*cos(i)),mix(pixels[b*W+a],tone,.67));
    }
  }
  // Pedestrians have worn little paths and laid flat stepping stones to
  // keep mud from their homes. Follow the trough between the rows of houses.
  for(const {home:[x,y]} of Object.values(schedules)){
    if(y<600&&x<1300||x===1172||x===462)continue;
    for(let i=0;i<5;i++){
      const u=x+round(4*sin(i*2+x)),v=y-18+i*8;
      if(u>2499&&u<2775&&v>=2396&&v<=2434)continue;
      region(u,v,16,6,(a,b,n,dx,dy)=>{
        if((mask[n]>>8&255)>170)return;
        const t=(abs(dx)/(9+i%3*2))**3+(abs(dy)/3.7)**3+.35*noise(a,b,4);
        if(t>1.13)return;
        const col=stone[t>.72?(dy>0?1:5):i%2+3];
        pixels[n]=mix(pixels[n],light(col,1+.1*noise(a,b,2)),.75);
      });
    }
  }
  for(let x=2410;x<2850;x++){
    const y=2422+round(8*sin(x*.026)),bridge=[2481,2598,2754].some(a=>abs(x-a)<25);
    for(let j=-14;j<=14;j++){
      const n=(j+y)*W+x;
      const edge=abs(j);
      if(bridge){
        const k=x%9;
        pixels[n]=k===0||edge===13&&k===4?trunk[1]:k===1?trunk[5]:trunk[3+floor(x/9)%2];
      }else if(edge<7){
        pixels[n]=j< -4?hex("14252c"):sin(x*.16+j*2)>.81?hex("8fb5a2"):hex("356365");
      }else if(edge<11)pixels[n]=stone[x%15===0?1:edge===7?5:3];
      else pixels[n]=light(pixels[n],.72+(edge-11)*.08);
    }
    if(!bridge&&x%6===1){
      const b=y+(x%5>2?-12:13);
      oval(x,b,5,3,summer[2]);oval(x,b-1,4,2,summer[4]);dot(x,b-2,summer[7]);
      if(x%4===1)oval(x-2,b-3,2,1,hex("f6c0c9"));
    }
  }
  // Wide ambient shadows, sampled off-line from the very same height
  // field as the walking code. Both flanks of each ridge catch sky light.
  const stride=W/4;
  for(let y=48;y<H-48;y++)for(let x=48;x<W-48;x++){
    const n=y*W+x;
    if((mask[n]>>8&255)>178||x<661&&y>3035||y>1740&&y<2600&&x>935&&x<1520)continue;
    const i=floor(y/4)*stride+floor(x/4);
    const across=heights[i+10]+heights[i-10]-2*heights[i];
    const along=heights[i+stride*10]+heights[i-stride*10]-2*heights[i];
    const dark=min(.245,max(-.155,(along+across*.5)*.008));
    if(abs(dark)>.012)pixels[n]=light(pixels[n],1-dark);
  }
}
