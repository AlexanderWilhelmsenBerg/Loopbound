shader_type canvas_item;
render_mode unshaded;

uniform vec2 actor;
uniform float parallax;
uniform float clock;
varying vec2 local_position;

void vertex() {
    local_position = VERTEX;
}

void fragment() {
    // The pivot is the foot of the trunk. Only the high leaves move
    // relative to the camera, and only by whole source pixels.
    float crown = smoothstep(38.0, 133.0, -local_position.y);
    float shift = round(crown * parallax);
    vec2 cluster=floor(UV/TEXTURE_PIXEL_SIZE/vec2(9.,7.));
    float phase=sin(dot(cluster,vec2(5.27,13.3)))*3.14;
    float breeze=sin(clock*1.9+local_position.y*.024);
    vec4 leaf=texture(TEXTURE,UV);
    if(leaf.g>leaf.r && leaf.g>.26 && sin(clock*3.4+phase)+breeze>.95) shift+=sign(breeze);
    vec4 tree = texture(TEXTURE, UV - vec2(shift * TEXTURE_PIXEL_SIZE.x, 0.0));
    // Keep the roots and outer branches visible when passing behind foliage.
    vec2 from_head = (local_position - actor + vec2(0.0, 29.0)) / vec2(36.0, 49.0);
    float cutaway = smoothstep(0.55, 1.1, length(from_head));
    tree.a *= mix(0.31, 1.0, cutaway);
    COLOR = tree;
}
