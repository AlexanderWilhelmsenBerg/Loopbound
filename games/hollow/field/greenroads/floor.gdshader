shader_type canvas_item;
render_mode unshaded;

// The long side of a wood is fifteen thousand field pixels. The only
// per-region terrain texture on the GPU is a 640 x 480 survey.
uniform sampler2D tiles : source_color, filter_nearest, repeat_disable;
uniform sampler2D survey : filter_linear, repeat_disable;
uniform vec2 viewport;
uniform vec2 origin;
uniform float biome;
uniform float clock;
uniform vec2 sun;

vec3 plate(vec2 p, float slot) {
    return texture(tiles, (floor(mod(p,256.))+0.5+vec2(slot,biome)*256.)/vec2(1024.,1536.)).rgb;
}

void fragment(){
    vec2 p=floor(UV*viewport)+origin;
    vec2 st=(p+0.5)/(vec2(textureSize(survey,0))*24.);
    float wind=sin(clock*1.2+p.x*.029+p.y*.023);
    float ripples=sin(p.y*.45+sin(p.x*.091+clock)+clock*3.1);
    float noise=fract(dot(floor(p*.5),vec2(.4159,.769)));
    vec2 warp=vec2(sin(p.y*.064+p.x*.073),sin(p.y*.18-p.x*.04))*3.+(noise-.5)*6.;
    vec3 ratios=texture(survey,st+warp/(vec2(textureSize(survey,0))*24.)).rgb;
    float lane=smoothstep(.21,.64,ratios.r);
    vec3 grass=plate(p,0.);
    vec3 clay=plate(p,1.);
    vec3 ground=mix(grass,clay,lane);
    if (biome<4.5) {
        vec3 grain=plate(p+vec2(round(wind),0.),3.);
        ground=mix(ground,grain,smoothstep(.25,.56,ratios.b));
        float cover=sin(p.x*.018+sin(p.y*.019))+cos(p.y*.037+p.x*.012+wind*.12);
        ground*=.82+.17*smoothstep(-1.4,.7,cover)+.1*lane;
    } else {
        vec3 rock=plate(p,3.)*.55;
        ground=mix(rock,grass*.78+clay*.22,smoothstep(.36,.49,ratios.r));
    }
    if (ratios.g>.01) {
        vec3 stream=plate(p+vec2(ripples*2.,-floor(clock*13.)),2.);
        vec3 under=plate(p+vec2(wind*3.,-floor(clock*4.)),2.);
        stream=mix(stream,under,.48);
        float edge=ratios.g+.046*ripples;
        vec2 delta=(p-origin-sun)*vec2(.02,.013);
        stream+=vec3(.54,.49,.33)*max(0.,1.-length(delta))*(.8+.32*ripples);
        stream+=vec3(.41,.55,.5)*step(.96,ripples)*step(.62,noise);
        ground*=mix(1.,.63,smoothstep(.13,.35,edge));
        stream+=vec3(.24,.32,.27)*(1.-smoothstep(.3,.63,edge));
        ground=mix(ground,stream,smoothstep(.35,.48,edge));
    }
    COLOR=vec4(ground,1.);
}
