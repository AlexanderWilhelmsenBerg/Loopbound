shader_type canvas_item;
render_mode unshaded;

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
    ivec2 last = textureSize(TEXTURE, 0) - ivec2(1);
    vec4 mid = texelFetch(TEXTURE, centre, 0);
    vec3 pigment = mid.rgb;
    float hits = 0.0;
    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec4 sample_color = texelFetch(TEXTURE, centre + ivec2(x, y), 0);
            hits += sample_color.a;
            if (mid.a < 0.5 && sample_color.a > 0.5) {
                pigment = sample_color.rgb;
            }
        }
    }
    vec4 above = texelFetch(TEXTURE, max(centre - ivec2(0, 3), ivec2(0)), 0);
    vec4 below = texelFetch(TEXTURE, min(centre + ivec2(0, 3), last), 0);
    vec4 right = texelFetch(TEXTURE, min(centre + ivec2(3, 0), last), 0);
    vec4 left = texelFetch(TEXTURE, max(centre - ivec2(3, 0), ivec2(0)), 0);
    if (hits < 4.0) {
        float edge = max(max(above.a, below.a), max(right.a, left.a));
        vec3 ink = above.a > 0.5 || left.a > 0.5 ? vec3(0.075, 0.035, 0.118) : vec3(0.16, 0.07, 0.13);
        COLOR = edge > 0.5 ? vec4(ink, 1.0) : vec4(0.0);
    } else {
        int id = part(pigment);
        pigment.b = clamp((round(pigment.b * 255.0) - float(id + 2) * 32.0 - 2.0) / 27.0, 0.0, 1.0);
        bool seam = covers(part(above.rgb), id) || covers(part(right.rgb), id)
            || covers(part(left.rgb), id);
        if (seam) {
            pigment = mix(pigment, vec3(0.075, 0.035, 0.118), 0.69);
        }
        COLOR = vec4(pigment, 1.0);
    }
}
