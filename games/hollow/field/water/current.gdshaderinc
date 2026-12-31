// Same coordinates and reveal rules as read_floor. These are linear data maps.
uniform sampler2D waves : filter_linear, repeat_disable;
uniform vec4 wave_rect;
uniform vec4 rings[4]; // ground x/y, field time at impact, strength
#ifdef NATIVE_MASK
uniform sampler2D flow_map : filter_linear, repeat_disable;
uniform sampler2D mere_flow : filter_linear, repeat_disable;
uniform sampler2D cut_flow : filter_linear, repeat_disable;

vec3 current_at(vec2 p) {
    if(hollow && covers(mere_box,p)) {
        vec2 at=(p-mere_box.xy)/mere_box.zw;
        if(texture(mere_art,at).a>.45) return texture(mere_flow,at).rgb;
    } else if(hollow && covers(cut_box,p)) {
        vec2 at=(p-cut_box.xy)/cut_box.zw;
        if(texture(cut_art,at).a>.45) return texture(cut_flow,at).rgb;
    }
    return texture(flow_map,p/size_px).rgb;
}

#else
vec3 current_at(vec2 p) {
    vec3 data=texture(flow_map,(p+.5)/size_px).rgb;
    if(vale) {
        // Decode the survey bearing just as Waterways.stream does for the grid.
        float angle=data.b*TAU-PI;
        return vec3(.5+.43*vec2(cos(angle),sin(angle)),.32);
    }
    return data;
}
#endif

float swell(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(grain(i),grain(i+vec2(1.,0.)),f.x),
               mix(grain(i+vec2(0.,1.)),grain(i+1.),f.x),f.y);
}

// Crossfade two offsets half a cycle apart. The current bends around
// stones without stretching a patch of painted water indefinitely.
vec2 streaks(vec2 p,vec2 v,float phase) {
    vec2 q=p-v*(phase-.5)*56.;
    return vec2(swell(q/vec2(12.,5.)),swell(q/vec2(4.,2.5)));
}

float ring_light(vec2 p,vec2 v,inout vec2 slip,float reach) {
    float light=0.;
    for(int i=0;i<4;i++) {
        float age=clock-rings[i].z;
        if(rings[i].w<=0. || age<0. || age>=1.8) continue;
        vec2 d=(p-rings[i].xy-v*age*13.)*vec2(1.,1.55);
        float radius=length(d);
        float front=radius-47.*age;
        if(front>2. || front < -21.) continue;
        float strength=rings[i].w*(1.-smoothstep(.12,1.8,age))*smoothstep(-21.,0.,front);
        if(reach>0.) strength*=1.-smoothstep(reach*.5,reach,radius);
        float ripple=sin((front+2.)*.77)*strength;
        slip+=d/max(radius,1.)*ripple*3.;
        light+=ripple;
    }
    return light;
}

#ifdef NATIVE_MASK
#include "res://field/water/spring.gdshaderinc"
#endif

vec3 water(vec3 paint,vec2 p) {
    vec3 data=current_at(p);
    vec2 uv=(p+.5-wave_rect.xy)/wave_rect.zw;
    vec2 cell=1./vec2(textureSize(waves,0));
    vec4 f=texture(waves,uv);
    vec2 slope=(vec2(texture(waves,uv+vec2(cell.x,0.)).b,
                     texture(waves,uv+vec2(0.,cell.y)).b)-f.b)*3.03*f.a;
    vec2 v=data.rg*2.-1.+(f.rg-.5)*2.08*f.a;
    float speed=length(v);
    float phase=fract(clock*.64);
    vec2 froth=mix(streaks(p,v,phase),streaks(p,v,fract(phase+.5)),abs(2.*phase-1.));
    float crest=dot(froth,vec2(.63,.37));
    float wave=sin(.46*p.y+sin(p.x*.14+clock)-clock*2.3);
    vec2 slip=(froth-.5)*(2.8+4.*speed)+vec2(.72*wave,.35*sin(.2*p.x+clock));
    slip+=clamp(slope*12.,vec2(-3.),vec2(3.));
    float light=ring_light(p,v,slip,55.);
    float foam=smoothstep(.76,.96,crest+data.b*.42)*smoothstep(.04,.52,data.b);
    vec2 other;
    vec3 shifted=read_floor((p+.5+round(slip))/size_px,other);
    vec3 col=other.x>.7 ? shifted : paint;
    // Probe one and two pixels into the bank. Only wet pixels receive
    // the rolling foam. Never pull a stone or the edge of a dock along.
    vec2 across;
    vec2 shore;
    vec2 first=p+.5;
    float lift=clamp(5.*(f.b-.5)+.43*wave+.33*sin(dot(p,vec2(.21,.13))-clock*3.),-1.,1.);
    vec2 probe=vec2(1.+step(.18,lift),0.);
    read_floor((first+probe)/size_px,shore);
    across.x=shore.x;
    read_floor((first-probe)/size_px,shore);
    across.x=min(across.x,shore.x);
    read_floor((first+probe.yx)/size_px,shore);
    across.y=shore.x;
    read_floor((first-probe.yx)/size_px,shore);
    across.y=min(across.y,shore.x);
    float rim=1.-step(.7,min(across.x,across.y));
    foam+=rim*(.08+.27*smoothstep(-.4,.92,lift+.32*(crest-.5)));
    light+=clamp(dot(slope,vec2(.51,.86))*2.,-.26,.38);
    // Aerated, steep reaches carry bright streaks over each shelf.
    float chute=smoothstep(.5,.77,data.b)*smoothstep(.42,.79,v.y);
    if(chute>0.) {
        float sheet=swell((p-vec2(0.,clock*83.))/vec2(2.6,10.));
        col=mix(col,vec3(.26,.66,.75),chute*.26);
        foam+=chute*(smoothstep(.37,.89,sheet)*.51+.16*wave);
    }
    float sparkle=smoothstep(.73,.9,crest+.13*wave);
    col=mix(col,vec3(.85,.98,1.),clamp(foam*.87,0.,1.));
    col+=vec3(.48,.84,.86)*(.41*sparkle+.15*(crest-.5));
    col+=vec3(.48,.84,.86)*.61*max(0.,light);
    col*=1.+.43*min(light,0.);
    return reflected(col,p,shine.xy,slope,v,light);
}
