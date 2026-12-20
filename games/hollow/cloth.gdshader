shader_type spatial;
render_mode unshaded, cull_back, shadows_disabled, fog_disabled;

uniform int part_id = 0;
uniform vec2 snap_offset = vec2(0.0);

void vertex() {
    VERTEX += (inverse(MODELVIEW_MATRIX) * vec4(snap_offset, 0.0, 0.0)).xyz;
}

// Four lit planes per pigment. Keep the warm light and violet shadows
// distinct when the character is only a few dozen pixels high.
void fragment() {
    float sun = dot(normalize(NORMAL), normalize(vec3(-0.45, 0.83, 0.41)));
    vec3 pigment = pow(COLOR.rgb, vec3(1.0 / 2.2));
    vec3 rgb = pigment;
    if (sun < -0.22) {
        rgb = pigment * vec3(0.43, 0.38, 0.57) + vec3(0.02, 0.0, 0.032);
    } else if (sun < 0.24) {
        rgb = pigment * vec3(0.74, 0.64, 0.78) + vec3(0.02, 0.0, 0.032);
    } else if (sun > 0.81) {
        rgb = pigment * vec3(1.16, 1.14, 1.08) + vec3(0.12, 0.09, 0.047);
    }
    if (pigment.r > 0.84 && pigment.g > 0.57) {
        rgb = sun > 0.58 ? pigment * vec3(1.1, 1.11, 1.08) : sun > -0.13 ? pigment :
            pigment * vec3(0.90, 0.75, 0.75);
    }
    if (pigment.r > 0.88 && pigment.b > 0.73) {
        rgb = pigment;
    }
    rgb = floor(clamp(rgb, 0.0, 1.0) * 31.0 + 0.5) / 31.0;
    // The compatibility viewport stores sRGB bytes. Reserve the high
    // bits of blue for a surface ID and leave headroom for GPU dithering.
    rgb.b = (float(part_id + 2) * 32.0 + 2.0 + round(rgb.b * 27.0)) / 255.0;
    ALBEDO = OUTPUT_IS_SRGB ? rgb : pow(rgb, vec3(2.2));
}
