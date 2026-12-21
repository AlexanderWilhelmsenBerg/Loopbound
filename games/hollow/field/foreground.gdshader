shader_type canvas_item;
render_mode unshaded;
// Only the small sprite-sized patch in front of the actor is sampled.
// G is the distance to the painted foot of a prop. Water uses 255.
uniform sampler2D surfaces : filter_nearest, repeat_disable;
uniform float heels;
void fragment() {
    float depth = round(255.*texture(surfaces,UV).g);
    float row = floor(UV.y/TEXTURE_PIXEL_SIZE.y);
    float near = step(1.,depth)*step(depth,177.)*step(heels+2.,row+depth);
    COLOR=vec4(texture(TEXTURE,UV).rgb,.55*near);
}
