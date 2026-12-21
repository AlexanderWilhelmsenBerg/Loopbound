shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;

uniform sampler2D atlas : source_color, filter_nearest, repeat_disable;
uniform sampler2D surfaces : filter_nearest, repeat_disable;
uniform vec2 corner;
uniform vec2 field_size;
uniform bool study = false;
varying flat float sill;

void vertex() {
    sill = MODEL_MATRIX[3].z;
}

void fragment() {
    vec4 ink = texture(atlas, UV);
    if (ink.a < 0.52) discard;
    // A lamp, a tree or the table outside the inn can cross the sill.
    // Water (255) always stays under the mill wheel.
    if (!study) {
        vec2 p = corner + SCREEN_UV * VIEWPORT_SIZE;
        float front = round(texture(surfaces,p/field_size).g * 255.0);
        if (front > 0.0 && front < 178.0 && floor(p.y)+front > sill+1.0) discard;
    }
    ALBEDO = ink.rgb * COLOR.rgb;
}
