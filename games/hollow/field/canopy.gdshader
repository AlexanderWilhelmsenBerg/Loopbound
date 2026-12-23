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
uniform vec4 mere_box;
uniform vec4 cut_box;
uniform sampler2D mere_art : source_color, filter_nearest, repeat_disable;
uniform sampler2D mere_mask : filter_nearest, repeat_disable;
uniform sampler2D cut_art : source_color, filter_nearest, repeat_disable;
uniform sampler2D cut_mask : filter_nearest, repeat_disable;

bool covers(vec4 box,vec2 p){
    return all(greaterThanEqual(p,box.xy)) && all(lessThan(p,box.xy+box.zw));
}

vec3 read_floor(vec2 uv,out vec2 mask){
    vec2 p=uv*size_px;
    vec3 base=texture(terrain,uv).rgb;
    mask=texture(surfaces,uv).gb;
    if(!hollow) return base;
    vec4 ink;
    vec2 surface;
    if(covers(mere_box,p)){
        vec2 at=(p-mere_box.xy)/mere_box.zw;
        ink=texture(mere_art,at);
        surface=texture(mere_mask,at).gb;
    }else if(covers(cut_box,p)){
        vec2 at=(p-cut_box.xy)/cut_box.zw;
        ink=texture(cut_art,at);
        surface=texture(cut_mask,at).gb;
    }else return base;
    if(ink.a>.45) mask=surface;
    return mix(base,ink.rgb,ink.a);
}

#include "res://field/water/current.gdshaderinc"

void fragment(){
    vec2 xy=floor(UV*size_px);
    vec2 mask;
    vec3 col=read_floor(UV,mask);
    float t=clock;
    vec3 layers=vec3(0.);
    if(hollow && spring_active && covers(vec4(2900.,780.,360.,340.),xy)) {
        layers=spring_channels(xy);
        mask.x=step(.01,layers.r+layers.g+layers.b);
    }
    if(mask.x>.7) {
        col=water(col,xy,layers);
    } else if (mask.y>.4) {
        vec2 clump=floor(xy/vec2(9.,7.));
        float phase=grain(clump)*6.283;
        float gust=sin(t*1.2+xy.x*.014+xy.y*.011);
        // Only sun-facing tips move, keeping stems, moss and dark gaps fixed.
        if(((col.g>col.r*1.12 && col.g>.34) || (mask.y>.76 && col.r>.54)) && sin(t*2.6+phase)+gust>.99){
            vec2 tip=UV+vec2(sign(sin(phase+gust)),step(.78,sin(phase+t)))/size_px;
            vec2 other;
            vec3 displaced=read_floor(tip,other);
            if(other.y>.35) col=mix(col,displaced,.78);
        }
    }
    // A horizon reflection belongs on the pool, never across the falling sheet.
    if(layers.g+layers.b>0.) ALBEDO=col;
    else ALBEDO=mask.x>.7?reflected(col,xy):grade(col);
}
