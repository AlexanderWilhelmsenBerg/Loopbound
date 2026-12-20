shader_type canvas_item;
render_mode unshaded;

vec4 texel(sampler2D source, ivec2 p) {
    return texelFetch(source, clamp(p, ivec2(0), textureSize(source, 0) - 1), 0);
}

int part(vec3 rgb) {
    return (int(round(rgb.b * 255.0)) >> 5) - 2;
}

// Only ink the recessed side of a seam. Keep hair and face together.
bool covers(int front, int back) {
    return (front == 1 && back != 1) ||
        (front == 2 && (back == 3 || back == 4)) ||
        (front == 5 && (back == 3 || back == 4)) ||
        (front == 3 && back == 4);
}

// Coverage decides the silhouette. Sample a single pigment to keep the
// colour ramps clean, including fine seams and eyes.
void fragment() {
    ivec2 centre = ivec2(floor(UV / (TEXTURE_PIXEL_SIZE * 3.0))) * 3 + ivec2(1);
    vec4 mid = texel(TEXTURE, centre);
    vec3 pigment = mid.rgb;
    float hits = 0.0;
    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec4 sample_color = texel(TEXTURE, centre + ivec2(x, y));
            hits += sample_color.a;
            if (mid.a < 0.5 && sample_color.a > 0.5) {
                pigment = sample_color.rgb;
            }
        }
    }
    if (hits < 4.0) {
        vec4 above = texel(TEXTURE, centre - ivec2(0, 3));
        vec4 below = texel(TEXTURE, centre + ivec2(0, 3));
        vec4 side_a = texel(TEXTURE, centre + ivec2(3, 0));
        vec4 side_b = texel(TEXTURE, centre - ivec2(3, 0));
        float edge = max(max(above.a, below.a), max(side_a.a, side_b.a));
        vec3 ink = above.a > 0.5 || side_b.a > 0.5 ? vec3(0.075, 0.035, 0.118) : vec3(0.16, 0.07, 0.13);
        COLOR = edge > 0.5 ? vec4(ink, 1.0) : vec4(0.0);
    } else {
        int id = part(pigment);
        pigment.b = clamp((round(pigment.b * 255.0) - float(id + 2) * 32.0 - 2.0) / 27.0, 0.0, 1.0);
        bool seam = covers(part(texel(TEXTURE, centre - ivec2(0, 3)).rgb), id)
            || covers(part(texel(TEXTURE, centre + ivec2(3, 0)).rgb), id)
            || covers(part(texel(TEXTURE, centre - ivec2(3, 0)).rgb), id);
        if (seam) {
            pigment = mix(pigment, vec3(0.075, 0.035, 0.118), 0.69);
        }
        COLOR = vec4(pigment, 1.0);
    }
}
