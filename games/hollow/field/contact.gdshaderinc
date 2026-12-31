// Both cameras see the same geometry, depth test, sway and alpha cutouts.
// Store three base-32 digits away from the dark end of the colour curve.
// The Compatibility renderer used by the field writes sRGB values directly.
vec3 contact_row(float row) {
    float y = max(0.,round(row));
    return (32.+6.*mod(floor(y/vec3(1.,32.,1024.)),32.))/255.;
}
