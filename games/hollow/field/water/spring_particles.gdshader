shader_type canvas_item;
render_mode unshaded;

// Each quad carries a stable birthplace and two random values. Animate the
// instances from the field clock, including when time is held or rewound.
uniform sampler2D boundary : filter_nearest, repeat_disable;
uniform sampler2D currents : filter_linear, repeat_disable;
// RG stores local velocity, B is signed wave height, A marks wet cells.
uniform vec4 grid;
uniform float clock;
uniform int kind;
varying vec2 point;
varying vec2 local;
varying vec4 pigment;

vec3 flow_at(vec2 p) {
    vec4 f=textureLod(currents,(p-grid.xy)/grid.zw,0.);
    return (f.rgb-vec3(.5))*vec3(2.08333,2.08333,3.0303)*f.a;
}

// Trace short glints along the current. Long-lived foam is integrated
// on the simulation ticks so it keeps drifting as the jet changes.
vec2 stream(vec2 start, float distance_px) {
    vec2 pos=start;
    for(int j=0;j<7;j++) {
        vec2 v=flow_at(pos).xy;
        pos+=v*vec2(1.,.67)*(distance_px/7.);
    }
    return pos;
}

void vertex() {
    vec4 seed=INSTANCE_CUSTOM;
    vec2 p=seed.xy*vec2(360.,340.);
    vec2 corner=VERTEX;
    local=corner;
    float a=seed.z;
    float b=seed.w;
    float t=clock;
    float phase=6.28318*a;
    vec2 axis=vec2(1.,0.);
    vec2 radius=vec2(1.);
    vec3 color=vec3(1.);
    float opacity=1.;
    if(kind==0) {
        // Packed, overlapping parcels circulate on the local current.
        vec3 fluid=flow_at(p);
        vec2 v=fluid.xy;
        float wave=fluid.z;
        float shoal=smoothstep(196.,313.,p.y);
        float sun=sin(phase+t*(1.6+b));
        p+=vec2(1.6*sun,1.0*cos(phase+t*1.8));
        p+=clamp(v*vec2(5.,2.5),vec2(-3.,-1.4),vec2(3.,1.4));
        p.y-=clamp(2.6*wave,-1.35,1.35);
        radius=vec2(8.+2.2*b,4.6+.7*a);
        color=mix(vec3(.012,.127,.216),vec3(.007,.68,.61),smoothstep(172.,245.,p.y));
        color=mix(color,vec3(.015,.71,.54),smoothstep(218.,278.,p.y));
        color=mix(color,vec3(.93,.81,.43),smoothstep(261.,316.,p.y));
        float shade=.78+.22*b+.068*sun+.18*wave
                  +.105*sin(p.x*.091+p.y*.033)+.055*sin(p.x*.268+p.y*.42+t*.8);
        color*=shade;
        color+=vec3(.05,.12,.16)*smoothstep(.81,1.,a)*(.58+.42*sun);
        color+=vec3(.16,.2,.015)*shoal*b*b;
        axis=normalize(vec2(1.,.17*sin(phase+t*.72)+.55*v.x*v.y));
        color+=vec3(.08,.23,.24)*smoothstep(.16,.79,length(v));
    } else if(kind==1 || kind==2) {
        // Evenly stagger births in every lane. Let each particle travel
        // beyond the plunge line before recycling it at the top.
        bool upper=kind==2;
        float period=upper?.358:.66;
        float age=fract(seed.y+t/period)*period;
        float fall=57.*age+305.*age*age;
        float speed=57.+610.*age;
        float bend=upper ? 3. : 7.;
        p.x+=bend*exp(-fall*.051)+.6*sin(phase+age*9.);
        p.y=(upper?39.:68.)+fall;
        float lane=.5+.5*sin(seed.x*360.*.68+.34*sin(phase+age*8.));
        float current=.56*lane+.27*a+.17*b;
        radius=vec2(1.45+b*.47,speed*(upper?.047:.035)+1.3);
        axis=normalize(vec2(1.,.051*bend*exp(-fall*.051)));
        color=mix(vec3(.085,.32,.43),vec3(.47,.78,.86),smoothstep(.19,.68,current));
        color=mix(color,vec3(.94,1.,.96),.88*smoothstep(.63,.92,current));
        color+=vec3(.32,.32,.26)*(1.-smoothstep(3.,24.,fall));
        color+=vec3(.32,.37,.35)*step(.91,b);
    } else if(kind==3) {
        // The ledge turns the current across the screen between the drops.
        float u=fract(seed.x+t*.89);
        p=vec2(290.-64.*u,54.+24.*seed.y+8.*u);
        radius=vec2(8.+a*3.,4.5);
        color=mix(vec3(.015,.31,.4),vec3(.76,.99,.94),.3*a+.58*b);
    } else if(kind==4) {
        // Foam combs separate into the left and right return currents.
        float u=fract(seed.y+t/(1.35+.87*a));
        vec2 source=vec2(190.+86.*seed.x,182.+26.*b);
        p=stream(source,118.*u);
        vec2 motion=flow_at(p).xy*vec2(1.,.67);
        axis=a<.54 ? normalize(motion+vec2(.002,0.)) : normalize(vec2(1.,-motion.x*.54));
        radius=vec2(1.+b*1.6+2.6*length(motion),.6+.86*a);
        color=mix(vec3(.18,.72,.81),vec3(.86,1.,1.),a);
        opacity=(.18+.43*b)*(1.-smoothstep(.26,1.,u))*smoothstep(0.,.08,u);
    } else if(kind==5) {
        // Aerated water and short-lived bubbles at the impact.
        float u=fract(seed.y+t/(.42+.52*a));
        float angle=seed.x*6.28318;
        float r=3.+24.*u;
        p=vec2(241.,180.)+vec2(cos(angle)*1.58,sin(angle)*.66)*r;
        p.y-=7.*sin(3.14159*u)*a;
        radius=vec2(2.+5.*b,1.4+2.*a);
        color=mix(vec3(.25,.69,.8),vec3(.97,1.,1.),a);
        opacity=(1.-smoothstep(.44,1.,u))*.83;
    } else if(kind==6) {
        // Flecks of light travel with the outer current and fade away.
        float u=fract(seed.y+t/(1.7+a));
        p=stream(vec2(34.+290.*seed.x,170.+141.*b),126.*u);
        vec3 water=flow_at(p);
        vec2 motion=water.xy*vec2(1.,.67);
        axis=normalize(vec2(.22,0.)+motion*.54);
        radius=vec2(1.+a*2.8+1.7*length(motion),.55+.72*b);
        color=mix(vec3(.17,.57,.69),vec3(.95,1.,.87),a);
        opacity=(.22+.6*a*a)*sin(u*3.14159)*(.76+.55*smoothstep(.03,.32,length(motion)));
    }
    vec2 shift=radius*corner;
    point=p+axis*shift.x+vec2(-axis.y,axis.x)*shift.y;
    VERTEX=point;
    pigment=vec4(color,opacity);
    if(kind==7) {
        // Hand-drawn foam lines and ballistic highlights use this same mask.
        point+=vec2(241.,180.);
        local=vec2(0.);
        pigment=COLOR;
    }
}

void fragment() {
    vec3 mask=texture(boundary,(floor(point)+.5)/vec2(360.,340.)).rgb;
    float d=dot(local,local);
    if(d>=1.) discard;
    vec4 col=pigment;
    if(kind==0) {
        if(mask.r<=0.) discard;
        float shallow=smoothstep(212.,307.,point.y);
        float bend=sin(point.x*.46+point.y*.35+clock*1.5)+sin(point.y*.84-clock*.95);
        float rim=1.-smoothstep(.02,.14,abs(d+.12*bend-.56));
        float glint=.54+.46*sin(4.*local.x+point.y*.52-clock*1.5);
        float bank=smoothstep(280.,310.,point.y);
        col.rgb*=mix(.62+.38*mask.r,1.03,bank);
        col.rgb+=vec3(.58,.68,.35)*rim*(.13+.48*shallow)*glint;
        float vein=sin(point.x*.37+point.y*.27+bend*1.12+clock*.48)+sin(point.y*.93-clock*1.42+sin(point.x*.53));
        col.rgb+=vec3(.49,.58,.39)*(.19+.5*shallow)*smoothstep(1.21,1.95,vein);
        col.rgb+=vec3(.11,.22,.18)*step(.73,bend)*(.18+shallow*.2);
        col.a=1.-smoothstep(.45,1.,d);
    } else if(kind<=3) {
        if(kind==1 && mask.g<=0.) discard;
        if(kind==2 && (mask.b<=0. || point.y>61.)) discard;
        if(kind==3 && (mask.b<=0. || point.y<61.)) discard;
        float light=sin(4.*local.y+local.x*2.)+.74*sin(8.*local.y);
        col.rgb*=.75+.25*max(mask.g,mask.b);
        col.rgb*=.96+.09*light;
        col.rgb+=vec3(.13,.19,.21)*step(1.12,light);
        if(kind==1) col.rgb+=vec3(.32,.42,.39)*smoothstep(151.,181.,point.y);
        col.rgb+=vec3(.15,.19,.18)*step(.65,local.x)*step(-.52,local.y);
        col.a=1.-smoothstep(.74,1.,d);
    } else if(kind==7) {
        if(mask.r+mask.g+mask.b<=0.) discard;
    } else {
        if(mask.r+mask.g<=0.) discard;
        col.a*=1.-smoothstep(.58,1.,d);
    }
    COLOR=col;
}
