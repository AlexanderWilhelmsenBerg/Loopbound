shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;
#include "res://field/terrain.gdshaderinc"
uniform sampler2D flow_map : filter_nearest, repeat_disable;
uniform bool ford;

vec3 read_floor(vec2 uv,out vec2 mask) {
    vec2 flow=texture(flow_map,uv).rg;
    mask=vec2(step(.05,flow.x+flow.y),0.);
    return texture(terrain,uv).rgb;
}

#include "res://field/water/current.gdshaderinc"

uniform bool woods;
void fragment() {
    vec2 world=floor(UV*size_px);
    vec2 texel=1./vec2(textureSize(terrain,0));
    vec2 mask;
    vec3 paint=read_floor(UV,mask);
    bool wet=ford && mask.x>.7;
    if(wet) {
        paint=water(paint,world);
    } else if(woods && paint.g>paint.b*1.55 && paint.g>.31) {
        vec2 b=floor(world/vec2(11.,8.));
        float n=fract(17.27*fract(dot(b,vec2(.187,.731))));
        float gust=sin(clock*1.4+world.x*.021+world.y*.017);
        if(n>.49 && gust+.4*sin(clock*3.+n*5.)>.8) {
            paint=mix(paint,texture(terrain,UV+vec2(1.,0.)*texel).rgb,.82);
        }
    }
    ALBEDO=wet ? paint : grade(floor(paint*39.+.5)/39.);
}
