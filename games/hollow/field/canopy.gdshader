shader_type canvas_item;
render_mode unshaded;

// R is the shoe-level collision mask. G marks water, B marks live foliage.
uniform sampler2D surfaces : filter_nearest, repeat_disable;
uniform vec2 size_px = vec2(3840.0,2304.0);
uniform float clock;
uniform bool still;
uniform vec2 focus;
uniform bool overview;

float grain(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float glow(vec2 p, vec2 center, float r) {
    vec2 d=(p-center)/r;
    float k=max(0.0,1.0-dot(d,d));
    return k*k;
}
void fragment(){
    vec2 xy=floor(UV*size_px);
    vec2 mask=texture(surfaces,UV).gb;
    vec3 col=texture(TEXTURE,UV).rgb;
    float t=still ? 0.0 : clock;
    if(mask.x>.7) {
        bool rapid=xy.x<1300.0 || (xy.x>3115.0 && xy.y<974.0);
        float rate=rapid?2.9:1.1;
        vec2 slip=vec2(sin(xy.y*.32+t*rate*2.1)+sin(xy.x*.15+t),cos(xy.x*.1+t*rate-xy.y*.1));
        vec2 drift=UV+round(slip*vec2(1.25,rapid?2.2:1.0))/size_px;
        if(texture(surfaces,drift).g>.6) col=texture(TEXTURE,drift).rgb;
        float line=sin(.55*xy.y+sin(xy.x*.106+t)-t*rate*2.1);
        float w=sin(xy.x*.095+xy.y*.075+t*rate*1.4);
        if(line>.89 && w>.42) col+=vec3(.15,.19,.14);
        if(rapid && sin(xy.x*.152+sin(xy.y*.08-t*2.0)+t)>.66) {
            col+=vec3(.16,.22,.21)*step(.15,sin(xy.y*.31-t*10.0+xy.x*.06));
        }
    } else if (!still && mask.y>.4) {
        vec2 clump=floor(xy/vec2(9.,7.));
        float phase=grain(clump)*6.283;
        float gust=sin(t*1.2+xy.x*.014+xy.y*.011);
        // Only sun-facing tips move, keeping stems, moss and dark gaps fixed.
        if(col.g>col.r*1.12 && col.g>.34 && sin(t*2.6+phase)+gust>.99){
            vec2 tip=UV+vec2(sign(sin(phase+gust)),step(.78,sin(phase+t)))/size_px;
            if(texture(surfaces,tip).b>.35) col=mix(col,texture(TEXTURE,tip).rgb,.78);
        }
    }
    float wind=2.0*sin(t*.43+xy.y*.026);
    float beam=xy.x+xy.y*.55+wind;
    float patch=max(0.,sin(beam*.017+sin(xy.y*.018)+t*.23)*.53+.48);
    float rays=pow(max(0.,sin(beam*.047+sin(beam*.022))*.5+.5),6.)*patch;
    float shadow=.085*(1.-patch)+.07*max(0.,sin(xy.x*.012-xy.y*.018));
    col=col*vec3(.91,.95,1.)*(1.-shadow)+vec3(.09,.077,.031)*rays+vec3(.067,.05,.018)*patch;
    col+=vec3(.33,.104,.01)*glow(xy,vec2(1850.,1710.),89.+6.*sin(t*7.));
    col+=vec3(.07,.25,.33)*glow(xy,vec2(1144.,290.),74.+4.*sin(t*3.));
    col+=vec3(.29,.095,.015)*(glow(xy,vec2(359.,916.),59.)+glow(xy,vec2(542.,916.),59.));
    float vignette=overview ? 0.0 : smoothstep(.67,1.41,length((xy-focus)/vec2(350.,220.)));
    COLOR=vec4(floor(col*(1.0-vignette*.24)*48.+.5)/48.,1.);
}
