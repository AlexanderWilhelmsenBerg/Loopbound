// Optical footprint only. The spring is a hole in the terrain pass, so
// neither the waterfall nor the pool can ever sample the painted water.
uniform sampler2D spring_mask : filter_nearest, repeat_disable;
uniform sampler2D stream_ink : filter_nearest, repeat_disable;

vec2 spring_uv(vec2 p) {
    return (p+.5-vec2(2900.,780.))/vec2(textureSize(spring_mask,0));
}

vec3 particle_water(vec2 p,bool pool) {
    vec3 color=texture(stream_ink,spring_uv(p)).rgb;
    if(!pool) return color;
    vec2 v=texture(flow_map,p/size_px).rg*2.-1.;
    vec2 offset=vec2(0.);
    float light=ring_light(p,v,offset);
    if(light!=0.) {
        vec2 uv=spring_uv(p+round(offset));
        if(texture(spring_mask,uv).r>0.) color=texture(stream_ink,uv).rgb;
    }
    color+=vec3(.48,.84,.86)*.61*max(0.,light);
    return reflected(color*(1.+.43*min(light,0.)),p);
}
