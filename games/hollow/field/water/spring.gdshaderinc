// Optical footprint only. The spring is a hole in the terrain pass, so
// neither the waterfall nor the pool can ever sample the painted water.
uniform sampler2D spring_mask : filter_nearest, repeat_disable;
uniform sampler2D stream_ink : filter_nearest, repeat_disable;

uniform sampler2D spring_flow : filter_linear, repeat_disable;
uniform vec4 flow_rect;
uniform vec2 spring_center;
uniform float spring_age = 9.1;

vec2 spring_uv(vec2 p) {
    return (p+.5-vec2(2900.,780.))/vec2(textureSize(spring_mask,0));
}

vec3 spring_mirror(vec3 water,vec2 p,vec2 slope,vec2 velocity,float wake) {
    if(shine.w<=0.) return water;
    vec2 d=p-spring_center;
    float moon=shine.z;
    float row=floor(p.y);
    float band=sin(row*.78+clock*2.1+velocity.x*2.);
    float fleck=sin(row*2.16-clock*2.8+p.x*.078+velocity.y*3.);
    float curl=sin(p.x*.27+row*.55+1.6*clock+band);
    // Short, broken rows follow the simulated normal and flask impulse.
    // Keep the center legible while the reflected trail stretches out.
    vec2 bend=clamp(slope*24.,vec2(-3.),vec2(3.));
    bend.x+=band*.8+fleck*.6+curl*.36;
    bend.y+=.48*band+.53*curl+wake*2.;
    d+=bend;
    float radius=mix(10.,8.5,moon);
    float r=length(d*vec2(1.,1.14));
    float disc=1.-smoothstep(radius-.75,radius+.55,r);
    float halo=1.-smoothstep(radius*.46,48.,r);
    float path=abs(d.x+(fleck+band)*(.8+abs(d.y)*.11));
    float strip=(1.-smoothstep(1.,18.+abs(d.y)*.2,path))*(1.-smoothstep(0.,76.,abs(d.y-16.)));
    float glints=smoothstep(.37,.92,.43*band+.61*fleck+.35*curl)*strip;
    vec3 tint=mix(vec3(1.,.53,.09),vec3(.52,.84,1.),moon);
    vec3 core=mix(vec3(1.,.94,.65),vec3(.91,.99,1.),moon);
    vec3 sky=mix(water,tint,smoothstep(.22,.88,halo)*.24);
    sky+=tint*(mix(.42,.66,moon)*halo*halo+.16*strip)+core*glints*.94;
    sky=mix(sky,core,disc*(.93+.06*band));
    return mix(water,sky,shine.w);
}

vec3 particle_water(vec2 p,bool pool) {
    vec3 color=texture(stream_ink,spring_uv(p)).rgb;
    if(!pool || spring_age<6.) return color;
    vec3 base=color;
    // Read the same shallow-water grid as the drifting foam. The tilt
    // of each wave bends the particle image and catches a line of light.
    vec2 at=(p-vec2(2900.,780.)-flow_rect.xy)/flow_rect.zw;
    vec2 cell=1./vec2(textureSize(spring_flow,0));
    vec4 f=texture(spring_flow,at);
    vec2 v=(f.rg-.5)*2.08333;
    vec2 slope=(vec2(texture(spring_flow,at+vec2(cell.x,0.)).b,
                     texture(spring_flow,at+vec2(0.,cell.y)).b)-f.b)*3.03*f.a;
    vec2 slip=clamp(slope*8.,vec2(-3.),vec2(3.));
    // Keep the tiny contact rings at the flask. The outer wake travels
    // through the grid and reflects off the rocks.
    float ring=ring_light(p,v,slip,55.);
    vec2 uv=spring_uv(p+round(slip));
    if(texture(spring_mask,uv).r>0.) color=texture(stream_ink,uv).rgb;
    float tilt=dot(slope,vec2(.43,.91));
    float glitter=smoothstep(.019,.14,tilt);
    float light=ring+glitter*.52+.58*clamp(tilt,-.36,.3);
    color+=vec3(.48,.84,.86)*.61*max(0.,light);
    return mix(base,spring_mirror(color*(1.+.43*min(light,0.)),p,slope,v,ring),smoothstep(6.,8.,spring_age));
}
