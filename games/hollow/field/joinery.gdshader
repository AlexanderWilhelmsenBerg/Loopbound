shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;

uniform sampler2D atlas : source_color, filter_nearest, repeat_disable;
uniform sampler2D surfaces : filter_nearest, repeat_disable;
uniform vec2 corner;
uniform vec2 cast;
uniform float night;
uniform vec2 field_size;
#include "res://field/bell_view.gdshaderinc"
#include "res://field/contact.gdshaderinc"
uniform bool study = false;
varying flat float sill;
varying flat float east;

void vertex() {
    sill = MODEL_MATRIX[3].z;
    east = MODEL_MATRIX[3].x;
}

void fragment() {
    vec4 ink = texture(atlas, UV);
    if (ink.a < 0.52) discard;
    // A lamp, a tree or the table outside the inn can cross the sill.
    // Water (255) always stays under the mill wheel.
    if (!study) {
        vec2 p = plan_pixel(corner+SCREEN_UV*VIEWPORT_SIZE,corner+.5*VIEWPORT_SIZE);
        float front = round(texture(surfaces,p/field_size).g * 255.0);
        if (front > 0.0 && front < 178.0 && floor(p.y)+front > sill+1.0) discard;
    }
    if(CAMERA_VISIBLE_LAYERS==3u) {
        ALBEDO=contact_row(sill);
    } else {
        vec3 n=normalize(cross(dFdx(VERTEX),dFdy(VERTEX)));
        float side=dot(n,normalize(vec3(-cast.x,cast.y,.7)));
        vec3 paint=ink.rgb*COLOR.rgb*(.94+.15*side);
        // Reclaimed tile patches and sooty plaster on Swallow Lane.
        if(east>2310. && sill>2064. && sill<2564.) {
            vec2 course=floor(UV*vec2(111.,148.));
            float patch=fract(sin(dot(course,vec2(45.2,9.13)))*745.1);
            vec3 old=mix(vec3(dot(paint,vec3(.3,.52,.18))),paint,.65);
            paint=old*vec3(.95,.89,.82)*(.93+.13*patch);
            if(patch>.86) paint=mix(paint,vec3(.14,.093,.118),.24);
        }
        // Preserve the honey-coloured panes after sunset.
        float glass=step(.72,ink.r)*step(ink.b*1.85,ink.g)*step(.48,ink.g);
        ALBEDO=paint+night*glass*vec3(.4,.24,.06);
    }
}
