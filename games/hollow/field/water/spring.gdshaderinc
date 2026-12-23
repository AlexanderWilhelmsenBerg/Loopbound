// The painted water supplies depth and local colour. Falling streaks and
// bubble clusters sit in the water, below the moving film and sky reflection.
uniform sampler2D spring_mask : filter_nearest, repeat_disable;
uniform sampler2D stream_ink : filter_nearest, repeat_disable;
uniform vec4 stream_box;
uniform bool spring_active;

vec3 spring_channels(vec2 p) {
    return texture(spring_mask,(p+.5-vec2(2900.,780.))/vec2(360.,340.)).rgb;
}

vec3 bubbles(vec3 base,vec2 p) {
    vec2 uv=(p+.5-stream_box.xy)/stream_box.zw;
    if(any(lessThan(uv,vec2(0.))) || any(greaterThanEqual(uv,vec2(1.)))) return base;
    // Transparent subviewports store premultiplied colour.
    vec4 ink=texture(stream_ink,uv);
    return base*(1.-ink.a*.84)+ink.rgb*.84;
}

// Carry the painting's fine streaks down the sheet. Two offset strips
// overlap to keep a continuous flow where the sample wraps back to the lip.
vec3 fall_detail(float x,float phase) {
    float row=877.+68.*phase;
    float bend=4.*(1.-phase)*(1.-phase);
    return texture(terrain,(floor(vec2(clamp(x+bend,3127.,3159.),row))+.5)/size_px).rgb;
}

vec3 curtain(vec3 paint,vec2 p,bool shelf) {
    if(shelf && p.y>=842.) {
        // Water briefly runs along a rock shelf between the two drops.
        vec2 across=p+vec2(clock*39.,-clock*11.);
        float white=swell(across/vec2(7.,2.))+.21*swell(across/vec2(3.,1.));
        return mix(paint,vec3(.23,.62,.63)+vec3(.61,.39,.37)*smoothstep(.4,.88,white),.72);
    }
    // Inverse ballistic time stretches each ribbon as it accelerates.
    float depth=max(0.,p.y-(shelf ? 827. : 856.));
    float flight=(sqrt(57.*57.+1220.*depth)-57.)/610.;
    float x=shelf ? p.x-33.+.24*depth : p.x-7.*exp(-depth*.055);
    float t=flight-clock;
    float streak=swell(vec2(x*.36,t*11.));
    float strand=swell(vec2(x*.75,t*7.));
    float phase=fract(3.*t+.056*streak);
    float lane=x+1.72*(streak-.5)+.4*sin(t*13.+x*.15);
    vec3 detail=mix(fall_detail(lane,phase),fall_detail(lane,fract(phase+.5)),abs(2.*phase-1.));
    float crest=.55*streak+.45*strand;
    vec3 water=mix(vec3(.035,.20,.31),vec3(.45,.76,.82),smoothstep(.22,.67,crest));
    water=mix(water,detail,.67);
    water=bubbles(mix(water,paint,.09),p);
    float white=.57*smoothstep(.58,.87,crest)+.26*step(.74,strand);
    white+=.3*(1.-smoothstep(0.,9.,depth));
    return mix(water,vec3(.93,1.,1.),min(white,.94));
}

vec3 pool_surface(vec3 paint,vec2 p,vec2 v,vec2 slip,float froth,float foam) {
    vec2 d=(p-vec2(3141.,960.))*vec2(1.,1.72);
    float r=length(d);
    // Short, broken fronts spread from the plunge pool. Farther out,
    // moving caustics and a gentler lateral current take over.
    float t=clock;
    vec2 q=p-v*6.*sin(t);
    float chop=swell(vec2(q.x*.073-t*.37,q.y*.151+t*.24));
    float front=r+8.*chop+2.*sin(p.x*.12+t*.76);
    float surge=sin(front*.44-t*11.4);
    float wake=(1.-smoothstep(20.,153.,r))*smoothstep(0.,20.,r);
    vec2 normal=d/max(1.,r);
    vec2 refract_px=slip+normal*surge*wake*1.7;
    refract_px+=vec2(3.*(chop-.5),1.5*sin(p.x*.094+p.y*.11-t*1.84));
    vec2 from=p+round(refract_px);
    vec3 bed=texture(terrain,(from+.5)/size_px).rgb;
    bed=mix(paint,bed,smoothstep(.12,.87,spring_channels(from).r));
    // Remove the fixed reflection painted down the middle of the spring.
    float column=(1.-smoothstep(18.,65.,abs(d.x)))*(1.-smoothstep(48.,121.,r));
    vec3 deep=mix(vec3(.025,.215,.29),vec3(.02,.59,.54),smoothstep(980.,1034.,p.y));
    vec3 color=mix(bed,deep,column*.84);
    color=bubbles(color,p);
    float shallow=smoothstep(990.,1073.,p.y);
    float bands=chop+.14*sin(q.x*.22+t*1.11)+.1*sin(q.y*.47-t*2.14);
    float caustic=1.-smoothstep(.018,.075,abs(bands-.52));
    color*=.89+.19*chop+.08*surge*wake;
    color+=vec3(.39,.52,.28)*shallow*caustic*.49;
    float broken=swell(vec2(p.x*.127+.25*t,p.y*.34-2.65*t));
    float tips=smoothstep(.69,.99,surge)*smoothstep(.45,.73,broken+.4*(chop-.5));
    float fleck=smoothstep(.79,.92,bands)*smoothstep(.5,.74,froth);
    float breaker=.34*froth+.36*chop+.30*broken+.11*surge;
    float spray=1.-smoothstep(7.,49.,r);
    float lace=smoothstep(.52,.79,breaker+.20*spray)*spray;
    float turbulence=swell(vec2(p.x*.35+t*.76,(r-48.*t)*.21));
    float core=1.-smoothstep(0.,24.,length(d*vec2(.74,1.)));
    color=mix(color,vec3(.61,.86,.90),spray*(.34+.46*turbulence+.17*core));
    color=mix(color,vec3(.89,.98,1.),min(.95,foam*.67+.92*lace+.53*spray*step(.64,turbulence)));
    color+=vec3(.57,.82,.84)*(tips*wake*.55+fleck*.32+.14*broken*wake);
    return color;
}
