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
    return mix(base,reflected(color*(1.+.43*min(light,0.)),p,spring_center,slope,v,ring),smoothstep(6.,8.,spring_age));
}
