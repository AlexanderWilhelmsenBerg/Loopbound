shader_type canvas_item;
render_mode unshaded;
uniform float clock;
uniform bool ford;
uniform bool woods;
void fragment() {
    vec2 world=floor(UV*vec2(1080.,720.));
    vec3 paint=texture(TEXTURE,UV).rgb;
    if(ford && paint.b>paint.r*1.18 && paint.g>paint.r*1.23) {
        float ripple=sin(.32*world.y+sin(world.x*.078+clock)*1.5+clock*2.7);
        paint=texture(TEXTURE,UV+round(vec2(ripple,cos(world.x*.14-clock)))*TEXTURE_PIXEL_SIZE).rgb;
        paint+=vec3(.08,.13,.16)*smoothstep(.88,.99,ripple)*smoothstep(.42,.98,sin(world.x*.145+clock));
    } else if(woods && paint.g>paint.b*1.55 && paint.g>.31) {
        vec2 b=floor(world/vec2(11.,8.));
        float n=fract(17.27*fract(dot(b,vec2(.187,.731))));
        float gust=sin(clock*1.4+world.x*.021+world.y*.017);
        if(n>.49 && gust+.4*sin(clock*3.+n*5.)>.8) {
            paint=mix(paint,texture(TEXTURE,UV+vec2(1.,0.)*TEXTURE_PIXEL_SIZE).rgb,.82);
        }
    }
    COLOR=vec4(floor(paint*39.+.5)/39.,1.);
}
