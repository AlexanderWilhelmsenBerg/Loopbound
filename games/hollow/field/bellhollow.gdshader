shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;
#include "res://field/terrain.gdshaderinc"
#include "res://field/water/bell_brook.gdshaderinc"

#include "res://field/village_gate.gdshaderinc"

void fragment(){
    vec2 p=(UV*size_px-vec2(0.,40.))/6.25;
    vec3 base=texture(terrain,p/BELL_PLATE).rgb;
    if(p.x<203. && p.y<545. && base.r>.74 && base.g>.43 && base.b<.31){
        vec2 shift=vec2(1.58*sin(clock*2.1-p.x*.088+p.y*.067),.34*sin(p.x*.18-clock));
        vec3 ear=texture(terrain,(p+shift)/BELL_PLATE).rgb;
        if(ear.r>.63 && ear.g>.39 && ear.b<.35) base=ear;
    }
    float wet;
    vec3 color=bell_brook(p,base,wet);
    ALBEDO=passage(terrain,p,mix(grade(color),color,wet));
}
