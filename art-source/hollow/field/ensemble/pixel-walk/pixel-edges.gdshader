shader_type canvas_item;
render_mode unshaded;

int part(vec3 rgb) {
    return (int(round(rgb.b * 255.0)) >> 5) - 2;
}

// A one-pixel ink line goes on the recessed side of overlapping parts.
// A negative ID protects the eye and floral inlays. Never ink over it.
bool covers(int front, int back) {
    if (front < 0 || back < 0 || front == back) return false;
    if (front == 0) return true;
    if (front == 1) return back > 1;
    if (front == 2 || front == 5) return back == 3 || back == 4;
    return front == 3 && back == 4;
}

// Artist swatches from the field inks. Return to these exact RGB values
// after unpacking the surface ID, including the shaded edges.
const int INKS[] = {
    0x190f23, 0x29132b, 0x3d2031, 0x411c32, 0x502238, 0x6c2e39, 0x903b33,
    0xad492f, 0xc75532, 0xed7340, 0x8b1f35, 0xd82f32, 0xff4d35, 0xffac43,
    0x391e2e, 0x6f372c, 0x7f332b, 0x994631, 0xa44e2c, 0xe2833d, 0xffc252,
    0x70424b, 0xb78b76, 0xebd8ad, 0xfff3ce, 0xbd6542, 0xdb7c54, 0xf69969,
    0xfcb684, 0xffe394, 0x271936, 0x20203b, 0x164256, 0x216378, 0x348492,
    0x16435a, 0x20757c, 0x45b4ab, 0x552137, 0x89302d, 0xb44529, 0xfec580,
    0xffca51, 0xc58b4e, 0xe7c299, 0xe9ad73, 0x965136, 0x391c32
};

vec3 swatch(vec3 c) {
    float best = 4.0;
    vec3 dye = c;
    for (int i=0; i<INKS.length(); i++) {
        int v = INKS[i];
        vec3 rgb = vec3(float(v >> 16), float((v >> 8) & 255), float(v & 255)) / 255.;
        vec3 diff = c-rgb;
        float dist = dot(diff,diff);
        if (dist < best) {
            best = dist;
            dye = rgb;
        }
    }
    return dye;
}

void fragment() {
    ivec2 centre = ivec2(floor(UV / (TEXTURE_PIXEL_SIZE * 3.0))) * 3 + ivec2(1);
    ivec2 last = textureSize(TEXTURE, 0) - ivec2(1);
    vec4 mid = texelFetch(TEXTURE, centre, 0);
    vec3 pigment = mid.rgb;
    float hits = 0.0;
    float eyelid = 0.0;
    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec4 s = texelFetch(TEXTURE, centre + ivec2(x,y), 0);
            hits += s.a;
            if (mid.a < .5 && s.a > .5) pigment = s.rgb;
            if (part(s.rgb) == -1 && s.g < .24) eyelid += 1.;
        }
    }
    vec4 up = texelFetch(TEXTURE, max(centre - ivec2(0, 3), ivec2(0)), 0);
    vec4 down = texelFetch(TEXTURE, min(centre + ivec2(0, 3), last), 0);
    vec4 right = texelFetch(TEXTURE, min(centre + ivec2(3, 0), last), 0);
    vec4 left = texelFetch(TEXTURE, max(centre - ivec2(3, 0), ivec2(0)), 0);
    vec3 plum = vec3(41.,19.,43.) / 255.;
    vec3 ink = vec3(25.,15.,35.) / 255.;
    if (hits < 4.0) {
        float edge = max(max(up.a, down.a), max(right.a, left.a));
        COLOR = edge > .5 ? vec4(up.a > .5 || left.a > .5 ? ink : plum, 1.) : vec4(0.);
    } else {
        int id = part(pigment);
        pigment.b = clamp((round(pigment.b * 255.) - float(id + 2) * 32. - 2.) / 27., 0., 1.);
        bool seam = covers(part(up.rgb), id) || covers(part(right.rgb), id)
            || covers(part(left.rgb), id);
        if (seam) pigment = mix(pigment, ink, id==1 ? .62 : .82);
        if (id == 0 && pigment.g < .18 && up.g > pigment.g+.12) pigment = plum;
        if (id == 4 && part(up.rgb)==4 && up.g>pigment.g+.22) pigment=mix(pigment,plum,.6);
        if ((id == 1 || id == -1) && eyelid >= 4.) pigment = plum;
        COLOR = vec4(swatch(pigment),1.);
    }
}
