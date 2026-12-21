shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;
#include "res://field/terrain.gdshaderinc"
uniform bool ford;
uniform bool woods;
void fragment() {
    vec2 world=floor(UV*size_px);
    vec2 texel=1./vec2(textureSize(terrain,0));
    vec3 paint=texture(terrain,UV).rgb;
    if(ford && paint.b>paint.r*1.18 && paint.g>paint.r*1.23) {
        float ripple=sin(.32*world.y+sin(world.x*.078+clock)*1.5+clock*2.7);
        paint=texture(terrain,UV+round(vec2(ripple,cos(world.x*.14-clock)))*texel).rgb;
        paint+=vec3(.08,.13,.16)*smoothstep(.88,.99,ripple)*smoothstep(.42,.98,sin(world.x*.145+clock));
        paint=reflected(paint,world);
    } else if(woods && paint.g>paint.b*1.55 && paint.g>.31) {
        vec2 b=floor(world/vec2(11.,8.));
        float n=fract(17.27*fract(dot(b,vec2(.187,.731))));
        float gust=sin(clock*1.4+world.x*.021+world.y*.017);
        if(n>.49 && gust+.4*sin(clock*3.+n*5.)>.8) {
            paint=mix(paint,texture(terrain,UV+vec2(1.,0.)*texel).rgb,.82);
        }
    }
    ALBEDO=grade(floor(paint*39.+.5)/39.);
}
