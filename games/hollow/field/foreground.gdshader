shader_type canvas_item;
render_mode unshaded;
#include "res://field/bell_view.gdshaderinc"
uniform sampler2D contacts : filter_nearest, repeat_disable;
uniform sampler2D surfaces : filter_nearest, repeat_disable;
uniform vec2 field_center;
uniform vec2 field_span;
uniform float heels;
uniform bool painted_props;
uniform bool controlled;
varying vec4 modulation;
void vertex() {
    modulation=COLOR;
}
void fragment() {
    vec4 sample_row=texture(contacts,SCREEN_UV);
    vec3 digits=round((sample_row.rgb*255.-32.)/6.);
    float row=sample_row.a>.5 ? dot(digits,vec3(1.,32.,1024.)) : 0.;
    if(painted_props) {
        vec2 at=field_center+(SCREEN_UV-.5)*field_span;
        vec2 tile=plan_pixel(at,field_center);
        float depth=round(texture(surfaces,tile/vec2(textureSize(surfaces,0))).g*255.);
        if(depth>0. && depth<178.) row=max(row,floor(tile.y)+depth);
    }
    // Mask each actor's own pixels. Never redraw the scene over a neighbour.
    if(row>=heels+2.) {
        if(!controlled || modulation.a<.95) discard;
        vec2 uv=UV;
        vec2 px=TEXTURE_PIXEL_SIZE;
        #define LEAD_PAGE TEXTURE
        #include "res://field/glimpse.gdshaderinc"
        COLOR=ghost;
    }
}
