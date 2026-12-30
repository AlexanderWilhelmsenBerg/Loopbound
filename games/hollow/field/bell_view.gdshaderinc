// Reverse the street camera for painted objects in front of a sill or actor.
// Start at the camera's datum and refine once against the local hillside.
uniform vec4 hill_lens; // sine, cosine, range and datum. Zero range means a plan view.
uniform sampler2D village_relief : filter_linear, repeat_disable;

vec2 plan_pixel(vec2 p, vec2 center) {
    if(hill_lens.z==0.) return p;
    vec2 d=p-center;
    float s=hill_lens.x, c=hill_lens.y, r=hill_lens.z;
    float divisor=r*c+d.y*s;
    float y=r*d.y/divisor;
    vec2 first=center+vec2(d.x*(r-s*y)/r,y);
    vec2 size_px=4.*vec2(textureSize(village_relief,0));
    float h=255.*texture(village_relief,first/size_px).r-hill_lens.w;
    y+=(r*s-d.y*c)*h/divisor;
    return center+vec2(d.x*(r-s*y-c*h)/r,y);
}
