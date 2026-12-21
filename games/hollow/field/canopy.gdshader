shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;

// R is the shoe-level collision mask. G marks water, B marks live foliage.
uniform sampler2D surfaces : filter_nearest, repeat_disable;
#define NATIVE_MASK
#include "res://field/terrain.gdshaderinc"

float grain(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
void fragment(){
    vec2 xy=floor(UV*size_px);
    vec2 mask=texture(surfaces,UV).gb;
    vec3 col=texture(terrain,UV).rgb;
    float t=clock;
    if(mask.x>.7) {
        bool rapid=xy.x<1300.0 || (xy.x>3115.0 && xy.y<974.0);
        float rate=rapid?2.9:1.1;
        vec2 slip=vec2(sin(xy.y*.32+t*rate*2.1)+sin(xy.x*.15+t),cos(xy.x*.1+t*rate-xy.y*.1));
        vec2 drift=UV+round(slip*vec2(1.25,rapid?2.2:1.0))/size_px;
        if(texture(surfaces,drift).g>.6) col=texture(terrain,drift).rgb;
        float line=sin(.55*xy.y+sin(xy.x*.106+t)-t*rate*2.1);
        float w=sin(xy.x*.095+xy.y*.075+t*rate*1.4);
        if(line>.89 && w>.42) col+=vec3(.15,.19,.14);
        if(rapid && sin(xy.x*.152+sin(xy.y*.08-t*2.0)+t)>.66) {
            col+=vec3(.16,.22,.21)*step(.15,sin(xy.y*.31-t*10.0+xy.x*.06));
        }
    } else if (mask.y>.4) {
        vec2 clump=floor(xy/vec2(9.,7.));
        float phase=grain(clump)*6.283;
        float gust=sin(t*1.2+xy.x*.014+xy.y*.011);
        // Only sun-facing tips move, keeping stems, moss and dark gaps fixed.
        if(((col.g>col.r*1.12 && col.g>.34) || (mask.y>.76 && col.r>.54)) && sin(t*2.6+phase)+gust>.99){
            vec2 tip=UV+vec2(sign(sin(phase+gust)),step(.78,sin(phase+t)))/size_px;
            if(texture(surfaces,tip).b>.35) col=mix(col,texture(terrain,tip).rgb,.78);
        }
    }
    ALBEDO=mask.x>.7?reflected(col,xy):grade(col);
}
