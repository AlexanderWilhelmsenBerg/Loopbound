shader_type canvas_item;
render_mode unshaded;

// Each output texel covers a 3 x 3 group. Vote on coverage, then pick
// a single ramp colour. The silhouette never has translucent edges.
void fragment() {
    ivec2 centre = ivec2(floor(UV / (TEXTURE_PIXEL_SIZE * 3.0))) * 3 + ivec2(1);
    vec3 sum = vec3(0.0);
    float hits = 0.0;
    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec4 sample_color = texelFetch(TEXTURE, centre + ivec2(x,y), 0);
            sum += sample_color.rgb * sample_color.a;
            hits += sample_color.a;
        }
    }
    if (hits < 4.0) {
        COLOR = vec4(0.0);
    } else {
        vec4 mid = texelFetch(TEXTURE, centre, 0);
        vec3 pigment = mix(sum / hits, mid.rgb, 0.58 * mid.a);
        vec3 contrast = vec3(0.0);
        float weight = 0.0;
        for (int i = 0; i < 4; i++) {
            ivec2 delta = i == 0 ? ivec2(-3,0) : i == 1 ? ivec2(3,0) : i == 2 ? ivec2(0,3) : ivec2(0,-3);
            vec4 other = texelFetch(TEXTURE, centre + delta, 0);
            contrast += other.a * (pigment - other.rgb);
            weight += other.a;
        }
        pigment += clamp(contrast / max(weight, 1.0) * 0.49, vec3(-0.10), vec3(0.08));
        pigment = clamp(pigment, vec3(0.066,0.033,0.065), vec3(1.0));
        // Coloured edge on the shadow side. No black sprite outline.
        if (hits < 7.0 && texelFetch(TEXTURE, centre + ivec2(0,2), 0).a < 0.5) {
            pigment *= vec3(0.78, 0.75, 0.84);
        }
        COLOR = vec4(floor(pigment * 31.0 + 0.5) / 31.0, 1.0);
    }
}
