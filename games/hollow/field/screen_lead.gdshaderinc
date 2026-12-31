// This surface remains opaque. Only tint the part of it covering
// the current player cel. The companion never enters this sampler.
uniform sampler2D lead_page : filter_nearest, repeat_disable;
uniform vec2 lead_cell;
uniform vec2 lead_origin;
uniform vec2 lead_span;
uniform bool reveal;

vec4 on_top(vec4 surface,vec2 screen) {
    vec2 p=floor(lead_origin+screen*lead_span);
    if(reveal && surface.a>0. && all(greaterThanEqual(p,vec2(1.))) && all(lessThan(p,vec2(63.)))) {
        vec2 px=1./vec2(textureSize(lead_page,0));
        vec2 uv=(lead_cell+p+.5)*px;
        #define LEAD_PAGE lead_page
        #include "res://field/glimpse.gdshaderinc"
        surface.rgb=mix(surface.rgb,ghost.rgb,ghost.a);
    }
    return surface;
}
