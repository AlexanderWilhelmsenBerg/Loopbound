shader_type canvas_item;
render_mode unshaded;
uniform vec2 span;
uniform vec4 lanes[3];
uniform bool inside;
uniform bool town;
#include "res://field/vale_soil.gdshaderinc"
uniform float seconds;
uniform sampler2D outside_ground : source_color, filter_nearest;
uniform vec4 atlas_rect;
float grain(vec2 p){
    return fract(52.982*fract(dot(p,vec2(.0671,.00584))));
}
void fragment(){
    vec2 p=floor((inside ? (UV-atlas_rect.xy)/atlas_rect.zw : UV)*span*.5)*2.;
    vec2 border=min(p,span-p);
    float rough=grain(floor(p*.18))*.35+grain(floor(p*.05))*.65;
    float inward=min(border.x,border.y);
    float fade=smoothstep(3.,95.,inward+42.*(rough-.7)+15.*sin((p.x+p.y)*.041));
    float track=0.;
    for(int i=0;i<3;i++){
        vec2 a=lanes[i].xy;
        vec2 d=lanes[i].zw-a;
        float l=dot(d,d);
        if(l>1.){
            float t=clamp(dot(p-a,d)/l,0.,1.);
            float dist=length(p-(a+t*d));
            track=max(track,smoothstep(0.,.24,t)*(1.-smoothstep(23.,39.,dist+12.*(rough-.5))));
        }
    }
    if(town && (p.x<685. || p.x>8880.) && inward>0.) track*=1.-smoothstep(0.,116.,inward);
    if(inside){
        vec3 lane=verge_soil(outside_ground,UV,UV*span/atlas_rect.zw,seconds);
        COLOR=vec4(lane,max(1.-fade,track));
    }else{
        COLOR=vec4(texture(TEXTURE,UV).rgb,fade*(1.-track));
    }
}
