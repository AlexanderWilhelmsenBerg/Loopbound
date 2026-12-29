shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;
uniform sampler2D atlas : source_color, filter_nearest, repeat_disable;
uniform vec2 cast;
uniform float night;
void fragment() {
    vec3 paint=texture(atlas,UV).rgb;
    vec3 n=FRONT_FACING ? NORMAL : -NORMAL;
    float side=clamp(dot(n.xy,vec2(-cast.x,cast.y)),-.72,.72);
    float amber=smoothstep(.36,.88,paint.r)*smoothstep(.19,.54,paint.g)*(1.-smoothstep(.36,.67,paint.b));
    ALBEDO=paint*(1.+.18*side)+vec3(.38,.20,.06)*amber*night;
}
