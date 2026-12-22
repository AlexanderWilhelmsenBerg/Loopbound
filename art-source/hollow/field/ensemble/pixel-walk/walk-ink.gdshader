shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, fog_disabled;

uniform int part_id;
uniform int fabric;
uniform bool wren;
uniform bool reverse_sash;
uniform float eye_plane = -100.;
uniform vec2 snap_offset;

void vertex() {
    // Follow the field silhouettes with the satchel on the visible hip.
    if (reverse_sash) {
        VERTEX.x = -VERTEX.x;
        NORMAL.x = -NORMAL.x;
    }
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
    if (fabric == 2 && VERTEX.z < eye_plane) discard;
    vec3 c = pow(max(COLOR.rgb,vec3(0.)), vec3(1./2.2));
    // Mirroring the field head reverses triangle winding. Restore the
    // outward normal so the light stays above both profiles.
    vec3 n = normalize(NORMAL) * (FRONT_FACING ? 1. : -1.);
    float l = dot(n,normalize(vec3(-.41,.78,.52)));
    vec3 ink;
    if (fabric == 1) {
        // Broad, warm highlights follow the actual hair locks.
        float level = l * .76 + (c.r - (wren ? .54 : .49)) * 1.55;
        ink = wren ? ramp(level,0x29132b,0x502238,0x87302d,0xad492f,0xc75532)
                   : ramp(level,0x29132b,0x411c32,0x502238,0x903b33,0xad492f);
    } else if (fabric == 2) {
        // Strong vertical ink with warm whites, a small lower reflection
        // and one separated, high brow on the near side.
        ink = c.g > .95 ? vec3(.18,.07,.15) : c.g > .65 ? vec3(.97,.82,.66) :
              c.r > .8 ? vec3(.93,.49,.32) : c.r > .36 ? vec3(.34,.13,.22) : vec3(.15,.066,.15);
    } else if (fabric == 3) {
        ink = ramp(l + (c.r-.70),0x994631,0xbd6542,0xdb7c54,0xf69969,0xfcb684);
    } else if (fabric == 4) {
        ink = ramp(l + (c.r-.8)*.76,0x541333,0x8b1f35,0xd82f32,0xff4d35,0xffac43);
    } else if (fabric == 5) {
        ink = c.g > .8 ? ramp(l,0x6c2e39,0xa66344,0xeab569,0xffdf91,0xfff2ce) : vec3(.85,.40,.12);
    } else if (c.g > c.r*1.15) {
        ink = wren ? ramp(l+(c.g-.34)*2.28,0x141329,0x20203b,0x16435a,0x20757c,0x45b4ab)
                   : ramp(l+(c.g-.32)*2.12,0x141329,0x20203b,0x164256,0x216378,0x348492);
    } else if (c.g > .60 && c.b < .4) {
        ink = ramp(l,0x63363b,0x995032,0xeab569,0xffbd5d,0xffdf91);
    } else if (c.g > .74) {
        ink = ramp(l,0x70424b,0xb78b76,0xebd8ad,0xfff3ce,0xfff2ce);
    } else if (c.r > .87 && c.g > .48) {
        ink = ramp(l,0xaf513c,0xc0654a,0xe48a5b,0xffb679,0xffda99);
    } else if (part_id == 4 && c.r > .25 && c.b < .32) {
        ink = ramp(l*.84 + (c.r-.43)*2.65,0x29132b,0x4a2034,0x733132,0xad492f,0xeab569);
    } else if (c.b > c.g && c.r < .35) {
        ink = ramp(l,0x1f142b,0x2a172d,0x40223c,0x562845,0x714057);
    } else {
        ink = ramp(l*.75 + (c.r-.58)*2.35,0x190e28,0x391730,0x733132,0xad562d,0xdb7c54);
    }
    ink.b = (float(part_id + 2)*32. + 2. + round(ink.b*27.))/255.;
    ALBEDO = OUTPUT_IS_SRGB ? ink : pow(ink,vec3(2.2));
}
