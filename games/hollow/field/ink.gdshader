shader_type canvas_item;
render_mode unshaded;
// Selective one-pixel edge, dark on the underside and warm on the top.
void fragment(){
    vec4 base=texture(TEXTURE,UV);
    float a=texture(TEXTURE,UV+vec2(0.,TEXTURE_PIXEL_SIZE.y)).a;
    float b=texture(TEXTURE,UV-vec2(0.,TEXTURE_PIXEL_SIZE.y)).a;
    float c=texture(TEXTURE,UV+vec2(TEXTURE_PIXEL_SIZE.x,0.)).a;
    float d=texture(TEXTURE,UV-vec2(TEXTURE_PIXEL_SIZE.x,0.)).a;
    float edge=1.-min(a,min(c,d));
    base.rgb=mix(base.rgb,vec3(.095,.055,.104),.61*edge);
    base.rgb+=vec3(.09,.064,.038)*(1.-b)*(1.-edge);
    COLOR=base;
}
