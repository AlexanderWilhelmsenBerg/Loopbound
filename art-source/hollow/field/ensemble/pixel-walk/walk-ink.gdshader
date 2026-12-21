shader_type spatial;
render_mode unshaded, cull_back, shadows_disabled, fog_disabled;

uniform int part_id;
uniform int fabric;
uniform bool wren;
uniform vec2 snap_offset;

void vertex() {
    VERTEX += (inverse(MODELVIEW_MATRIX) * vec4(snap_offset, 0., 0.)).xyz;
}

// Four or five steps per pigment. The ink pass consumes the same surface
// identifiers as the existing field renderer in res://resolve.gdshader.
vec3 ramp(float light, int deep, int low, int mid, int high, int glint) {
    int col = light < -.32 ? deep : light < .08 ? low :
              light < .67 ? mid : light < .93 ? high : glint;
    return vec3(float((col >> 16) & 255), float((col >> 8) & 255), float(col & 255)) / 255.;
}

void fragment() {
    vec3 c = pow(max(COLOR.rgb,vec3(0.)), vec3(1./2.2));
    vec3 n = normalize(NORMAL);
    float l = dot(n,normalize(vec3(-.41,.78,.52)));
    vec3 ink;
    if (fabric == 1) {
        // Broad, warm highlights follow the actual hair locks.
        float level = l * .79 + (c.r - (wren ? .62 : .52)) * 1.54;
        ink = wren ? ramp(level,0x311833,0x55243a,0x84312a,0xb14d2e,0xe47836)
                   : ramp(level,0x271429,0x451e31,0x73302e,0xa7452b,0xd86332);
    } else if (fabric == 2) {
        // A subpixel catchlight should not erase a one-pixel-wide pupil.
        ink = c.g > .95 ? vec3(.28,.10,.15) : c.g > .65 ? vec3(1.,.91,.72) : c.r > .8 ?
              vec3(.89,.45,.30) : vec3(.16,.073,.14);
    } else if (fabric == 3) {
        ink = ramp(l + (c.r-.9),0xab5140,0xd27852,0xf89d6a,0xffb679,0xffda99);
    } else if (fabric == 4) {
        ink = ramp(l + (c.r-.8)*.76,0x551737,0x8f1b36,0xd7292e,0xf04332,0xff8944);
    } else if (c.g > c.r*1.15) {
        ink = ramp(l+(c.g-.37)*1.6,0x122035,0x16364c,0x1d606c,0x238794,0x55b9ad);
    } else if (c.g > .64 && c.b < .38) {
        ink = ramp(l,0x81402b,0xbb6025,0xf2a134,0xffcd63,0xffedaa);
    } else if (c.g > .72) {
        ink = ramp(l,0x85504a,0xb87956,0xedb97b,0xffdfaa,0xfff5cd);
    } else if (c.r > .87 && c.g > .48) {
        ink = ramp(l,0xaf513c,0xc0654a,0xe48a5b,0xffb679,0xffda99);
    } else if (c.b > c.g && c.r < .35) {
        ink = ramp(l,0x1f142b,0x2a172d,0x40223c,0x562845,0x714057);
    } else {
        ink = ramp(l + (c.r-.55)*1.68,0x28152c,0x522134,0x80362c,0xb34f2e,0xe18b40);
    }
    ink.b = (float(part_id + 2)*32. + 2. + round(ink.b*27.))/255.;
    ALBEDO = OUTPUT_IS_SRGB ? ink : pow(ink,vec3(2.2));
}
