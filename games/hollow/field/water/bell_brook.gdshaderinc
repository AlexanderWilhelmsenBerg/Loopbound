// Coordinates in the approved Bellhollow plate. The shallow-water field,
// clock and sky reflection stay in the same world space as other maps.
uniform sampler2D waves : filter_linear, repeat_disable;
uniform vec4 wave_rect;
uniform vec4 rings[4]; // world position, time at impact, strength

const vec2 BELL_PLATE = vec2(1536.,1024.);

// Rotate about the waterline, with a longer surge than the vertical bob.
// Ease the inverse lookup into the surrounding water. It moves the original
// silhouettes and their contact shadows together, without a second hull.
vec2 bell_mooring(vec2 p,vec2 pivot,float beat,float phase,float edge) {
    float t=clock*beat+phase;
    float roll=.019*sin(1.31*t+.7);
    vec2 drift=vec2(1.5*sin(.62*t),1.55*sin(t)+.38*sin(1.8*t));
    vec2 d=p-pivot;
    return p-(drift+roll*vec2(-d.y,d.x))*(1.-smoothstep(0.,5.,edge));
}

vec2 bell_boats(vec2 p) {
    if(p.y>878. && p.y<945. && (abs(p.x-630.)<37. || abs(p.x-834.)<37.)) {
        bool west=p.x<750.;
        vec2 pivot=west ? vec2(630.,924.) : vec2(834.5,898.8);
        vec2 d=p-pivot;
        d.x*=west ? 1. : -1.;
        // The skiffs face opposite ways, with a high point at the bow.
        float stern=min(d.x-12.,0.);
        float rim=-12.6+.0076*stern*stern;
        float keel=13.6-.011*(d.x+6.)*(d.x+6.);
        float hull=max(max(rim-d.y,d.y-keel),max(-29.-d.x,d.x-25.));
        hull=min(hull,length(d-vec2(27.,-12.))-4.);
        if(!west) hull=max(hull,886.-p.y);
        return bell_mooring(p,pivot,west ? 1.43 : 1.69,west ? .5 : 3.,hull);
    }
    if(p.x>925. && p.x<1035. && p.y>816. && p.y<937.) {
        // Trace the hull, triangular sail and rig separately where the
        // original mast and lines cross the quay. Leave the piles fixed.
        float x=p.x-928.;
        float top=887.+.055*x;
        float bottom=min(893.+1.85*x,928.-.0037*(x-65.)*(x-65.));
        bottom=min(bottom,928.-2.1*clamp(x-80.,0.,7.));
        float hull=max(max(top-p.y,p.y-bottom),max(-x,x-101.));
        float canvas=max(max(854.-p.y,x-77.),852.+.79*(77.-x)-p.y);
        float h=p.y-828.;
        float mast=abs(x-36.6)-3.;
        float lines=min(abs(x-37.+.48*h),abs(x-37.+.23*h));
        lines=min(lines,min(abs(x-37.-.29*h),abs(x-37.-1.38*h)));
        float rig=max(max(-6.-h,h-69.),min(mast,lines-1.7));
        float edge=min(hull,min(canvas,rig));
        vec2 shifted=bell_mooring(p,vec2(974.,912.),1.12,1.8,edge);
        return mix(p,shifted,.4+.6*smoothstep(837.,880.,p.y));
    }
    return p;
}

vec3 bell_wheel(vec2 p,vec3 paint) {
    // Face-on view of the tread, not the hub. Project equal angular steps
    // onto the cylinder so the boards shorten as they turn over each rim.
    float h=(p.y-390.5)/40.;
    float x=p.x-247.8+min(h+.15,0.)*2.6;
    if(abs(x)>10. || abs(h)>.968) return paint;
    float angle=asin(h)*(11./PI)+clock*1.24;
    float slat=mod(floor(angle),3.);
    vec2 q=vec2(247.8+x,380.+slat*11.5+fract(angle)*11.5);
    vec3 wood=texture(terrain,q/BELL_PLATE).rgb;
    return wood*(1.-.24*h*h+.06*sin(angle*TAU));
}

// Channel corridor first, then a chroma key inside it. Both ends of a
// displaced lookup must be wet so the banks, planks and pilings stay put.
bool bell_surface(vec3 c) {
    return c.b>max(.11,c.r*1.14) && c.g>c.r*1.12 && c.g>.78*c.b && c.b>.84*c.g;
}

float bell_course(float y) {
    return 232.+135.*smoothstep(12.,115.,y)-158.*smoothstep(128.,378.,y)
        +65.*smoothstep(392.,454.,y)-34.*smoothstep(456.,514.,y)
        +20.*smoothstep(540.,618.,y)-47.*smoothstep(620.,720.,y)
        +101.*smoothstep(748.,851.,y);
}

// Feather wavelets between neighbouring points in the moving stream.
float bell_swell(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(grain(i),grain(i+vec2(1.,0.)),f.x),
               mix(grain(i+vec2(0.,1.)),grain(i+1.),f.x),f.y);
}

// Seed each fleck independently so chips curl and fade while drifting.
float bell_flecks(vec2 lane,float speed) {
    float strip=floor(lane.x/8.);
    float drift=grain(vec2(strip,73.));
    vec2 grid=(lane-vec2(0.,clock*speed*(.82+.36*drift)))/vec2(8.,15.);
    grid.y+=drift;
    vec2 id=floor(grid);
    float r=grain(id), s=grain(id+vec2(9.,31.));
    float cycle=clock*(1.2+s)+TAU*r;
    vec2 d=(fract(grid)-vec2(.22+.56*r,.31+.38*s))*vec2(8.,15.);
    d-=vec2(.64*sin(cycle),1.4*cos(cycle));
    float chip=length(d*vec2(1.65,.76));
    return (1.-smoothstep(.45,1.4,chip))*(.58+.42*sin(cycle+1.));
}

vec3 bell_brook(vec2 p,vec3 original,out float wet) {
    wet=0.;
    if(p.y<840. && p.x>397. && p.x<1320.) return original;
    if(p.x>234. && p.x<263. && p.y>=351. && p.y<429.) return bell_wheel(p,original);

    bool mill=p.y<864. && p.x<397.;
    bool east=p.y<835. && p.x>=1320.;
    float course=mill ? bell_course(p.y) : 0.;
    if(mill && abs(p.x-course)>(p.y>422. && p.y<466. ? 104. : 56.)) return original;
    if(east && (p.x<min(1510.,1322.+p.y) || p.x>1370.+p.y*1.19)) return original;
    if(!mill && !east && p.y<914.-64.*smoothstep(310.,867.,p.x)
        && abs(p.x-314.)>19. && p.x<1430.) return original;
    if(p.y>904.) {
        float bank=978.+10.*smoothstep(80.,330.,p.x)+38.*smoothstep(389.,564.,p.x)
            -32.*smoothstep(590.,900.,p.x)-21.*smoothstep(1050.,1280.,p.x)
            -75.*smoothstep(1250.,1515.,p.x);
        if(p.y>bank || (p.y>bank-10. && original.g<.35)) return original;
    }

    vec2 q=bell_boats(p);
    vec3 paint=q==p ? original : texture(terrain,q/BELL_PLATE).rgb;
    bool sluice=abs(p.x-314.)<17. && p.y>888. && p.y<935.;
    bool falls=abs(p.x-320.)<11. && p.y>184. && p.y<228.;
    bool spray=abs(p.x-250.)<16. && p.y>=429. && p.y<444.;
    bool chute=sluice || falls;
    if(!bell_surface(paint) && !((chute || spray) && paint.b>.78 && paint.g>.76)) return paint;
    wet=1.;

    // One continuous stream beneath the south bridge. The western creek
    // carries chips around its bends, through the wheel pool and sluice.
    vec2 lane=vec2(p.y+72.*smoothstep(1010.,1536.,p.x),p.x);
    vec2 current=vec2(.75,-.12);
    if(mill) {
        lane=vec2(p.x-course,p.y);
        current=vec2((bell_course(p.y+2.)-course)*.5,1.);
    } else if(east) {
        lane=vec2(p.x,-p.y);
        current=vec2(-.12,-.72);
    }
    if(chute) {
        lane=vec2(p.x,p.y);
        current=vec2(0.,1.8);
    }

    vec2 world=p*6.25+vec2(0.,40.);
    vec2 uv=(world-wave_rect.xy)/max(wave_rect.zw,vec2(1.));
    vec2 cell=1./vec2(textureSize(waves,0));
    vec4 field=texture(waves,uv);
    vec2 slope=(vec2(texture(waves,uv+vec2(cell.x,0.)).b,
                     texture(waves,uv+vec2(0.,cell.y)).b)-field.b)*3.03*field.a;
    current+=(field.rg-.5)*2.08*field.a;

    float swell=bell_swell((lane-vec2(0.,clock*8.))/vec2(2.7,7.));
    float roll=sin(lane.y*.29+sin(lane.x*.34+clock)-clock*2.6);
    float riffle=sin(lane.x*1.27+roll+sin(lane.y*.22-clock*1.86)+5.*swell);
    vec2 slip=vec2(.81*riffle,.62*roll)+current*(swell-.5)+clamp(slope*5.,vec2(-2.),vec2(2.));
    float wake=0.;
    for(int i=0;i<4;i++) {
        float age=clock-rings[i].z;
        if(rings[i].w<=0. || age<0. || age>1.8) continue;
        vec2 d=(world-rings[i].xy-current*age*13.)*vec2(1.,1.55);
        float front=length(d)-47.*age;
        float ripple=sin(front*.77)*(1.-smoothstep(0.,11.,abs(front)));
        ripple*=rings[i].w*(1.-smoothstep(.12,1.8,age));
        slip+=d/max(1.,length(d))*ripple;
        wake+=ripple;
    }
    vec3 moved=texture(terrain,(q+slip)/BELL_PLATE).rgb;
    if(bell_surface(moved)) paint=mix(paint,moved,.84);
    float crest=clamp(dot(slope,vec2(.63,.97))*1.6+.042*riffle+.12*(swell-.5)+.55*wake,-.23,.32);
    float chips=bell_flecks(lane,mill ? 13. : 8.);
    float foam=.58*chips+.19*smoothstep(.81,1.,swell+.12*riffle);
    if(chute || spray) {
        float y=sluice ? 922. : (falls ? 219. : 433.);
        float splash=1.-smoothstep(1.,11.,abs(p.y-y));
        float sheet=sin(p.x*2.+sin(p.y*.48-clock*14.));
        foam+=bell_flecks(lane*1.6,47.)*.75+splash*(.43+.24*sheet);
        if(chute) foam+=.25*(sheet+1.);
    }
    paint*=1.+crest;
    paint=mix(paint,vec3(.82,.98,1.),clamp(foam,0.,1.));
    return reflected(paint,floor(world),shine.xy,slope,current,crest);
}
