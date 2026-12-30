shader_type canvas_item;
render_mode unshaded;
// Only the small sprite-sized patch in front of the actor is sampled.
// G is the distance to the painted foot of a prop. Water uses 255.
uniform sampler2D surfaces : filter_nearest, repeat_disable;
#include "res://field/bell_view.gdshaderinc"
uniform vec2 field_center;
uniform vec2 field_span;
uniform float heels;
uniform sampler2D buildings : filter_nearest, repeat_disable;
uniform bool behind_roof;
uniform bool painted_props;
uniform bool ambient_actor = false;
varying vec2 patch;
void vertex() { patch=VERTEX; }
void fragment() {
    vec2 uv=UV;
    if(hill_lens.z>0.) {
        vec2 p=field_center+(SCREEN_UV-.5)*field_span;
        uv=plan_pixel(p,field_center)*TEXTURE_PIXEL_SIZE;
    }
    float depth = round(255.*texture(surfaces,uv).g);
    float row = floor(uv.y/TEXTURE_PIXEL_SIZE.y);
    float near = step(1.,depth)*step(depth,177.)*step(heels+2.,row+depth);
    float rim=smoothstep(.38,.92,length((patch+vec2(0.,7.))/vec2(32.,43.)));
    float opacity=ambient_actor ? 1.0 : mix(.21,.55,rim);
    COLOR=vec4(texture(TEXTURE,uv).rgb,painted_props ? opacity*near : 0.);
    if (behind_roof) {
        vec4 roof=texture(buildings,SCREEN_UV);
        if (roof.a>.5) COLOR=vec4(roof.rgb,opacity);
    }
}
