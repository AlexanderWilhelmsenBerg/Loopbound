// Same coordinates and reveal rules as read_floor. These are linear data maps.
uniform sampler2D flow_map : filter_linear, repeat_disable;
uniform sampler2D mere_flow : filter_linear, repeat_disable;
uniform sampler2D cut_flow : filter_linear, repeat_disable;
uniform vec4 rings[4]; // ground x/y, field time at impact, strength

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

#include "res://field/water/spring.gdshaderinc"

vec3 water(vec3 paint,vec2 p,vec3 layers) {
    vec3 data=current_at(p);
    vec2 v=data.rg*2.-1.;
    float speed=length(v);
    float phase=fract(clock*.64);
    vec2 froth=mix(streaks(p,v,phase),streaks(p,v,fract(phase+.5)),abs(2.*phase-1.));
    float crest=dot(froth,vec2(.63,.37));
    float wave=sin(.46*p.y+sin(p.x*.14+clock)-clock*2.3);
    vec2 slip=(froth-.5)*(2.8+4.*speed)+vec2(.72*wave,.35*sin(.2*p.x+clock));
    float light=0.;
    for(int i=0;i<4;i++) {
        float age=clock-rings[i].z;
        if(rings[i].w<=0. || age<0. || age>=1.8) continue;
        vec2 d=(p-rings[i].xy-v*age*13.)*vec2(1.,1.55);
        float radius=length(d);
        float front=radius-47.*age;
        if(front>2. || front < -21.) continue;
        float strength=rings[i].w*(1.-smoothstep(.12,1.8,age))*smoothstep(-21.,0.,front);
        float ripple=sin((front+2.)*.77)*strength;
        slip+=d/max(radius,1.)*ripple*3.;
        light+=ripple;
    }
    float foam=smoothstep(.76,.96,crest+data.b*.42)*smoothstep(.04,.52,data.b);
    vec3 col;
    if(layers.g+layers.b>0.) {
        vec3 sheet=curtain(paint,p,layers.b>0.);
        if(p.y>944.) {
            float impact=smoothstep(944.,956.,p.y+5.*(crest-.5));
            sheet=mix(sheet,pool_surface(paint,p,v,slip,crest,foam),impact);
        }
        col=mix(paint,sheet,layers.g+layers.b);
    } else if(layers.r>0.) {
        col=mix(paint,pool_surface(paint,p,v,slip,crest,foam),layers.r);
    } else {
        vec2 other;
        vec3 shifted=read_floor((p+.5+round(slip))/size_px,other);
        col=other.x>.7 ? shifted : paint;
        float sparkle=smoothstep(.73,.9,crest+.13*wave);
        col=mix(col,vec3(.85,.98,1.),foam*.87);
        col+=vec3(.48,.84,.86)*(.41*sparkle+.15*(crest-.5));
    }
    col+=vec3(.48,.84,.86)*.61*max(0.,light);
    return col*(1.+.43*min(light,0.));
}
