// Small, alpha-weighted kernel so clear pixels do not bleed dark outlines
// onto the scenery. Keep the original silhouette diffuse and unobtrusive.
// Expand inside the fragment scope where Godot exposes TEXTURE.
vec4 ghost;
{
    vec4 accum=vec4(0.);
    for (int i=-1;i<=1;i++) {
        for (int j=-1;j<=1;j++) {
            vec4 c=texture(LEAD_PAGE,uv+vec2(float(i),float(j))*px);
            float w=(i==0?2.:1.)*(j==0?2.:1.)*c.a;
            accum+=vec4(c.rgb,1.)*w;
        }
    }
    vec3 tint=accum.rgb/max(accum.a,.001);
    float light=dot(tint,vec3(.3,.59,.11));
    ghost=vec4(mix(tint,vec3(light),.27)+vec3(.135,.16,.19),.34*accum.a/16.);
}
