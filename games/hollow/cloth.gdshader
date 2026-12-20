shader_type spatial;
render_mode unshaded, cull_back, shadows_disabled, fog_disabled;

// Flat bands preserve the authored material colours at field scale.
void fragment() {
    vec3 n = normalize(NORMAL);
    float sun = dot(n, normalize(vec3(-0.48, 0.80, 0.53)));
    vec3 pigment = pow(COLOR.rgb, vec3(1.0 / 2.2));
    vec3 shade = vec3(0.55, 0.52, 0.65);
    if (sun > -0.38) { shade = vec3(0.76, 0.73, 0.83); }
    if (sun >  0.08) { shade = vec3(0.94, 0.90, 0.94); }
    if (sun >  0.54) { shade = vec3(1.12, 1.09, 1.03); }
    vec3 rgb = pigment * shade + vec3(0.026, 0.016, 0.047);
    if (sun > 0.85) { rgb += vec3(0.10, 0.073, 0.034); }
    rgb = floor(clamp(rgb,0.0,1.0) * 31.0 + 0.5) / 31.0;
    ALBEDO = OUTPUT_IS_SRGB ? rgb : pow(rgb,vec3(2.2));
}
