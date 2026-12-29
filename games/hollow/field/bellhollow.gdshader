shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;
#include "res://field/terrain.gdshaderinc"
#include "res://field/water/bell_brook.gdshaderinc"

// Lift the two field connections through the palisade. Draw the side
// posts outside the boot lane and carry the east deck over the water.
vec3 passage(vec2 p,vec3 color) {
    bool east=p.x>1420.;
    if(!east && (p.x>130.||p.x<10.)) return color;
    float center=east ? 389.+max(0.,1470.-p.x)*.385 : 488.;
    float depth=abs(p.y-center);
    if(depth>23.) return color;
    float x=p.x-(east ? 1480. : 91.);
    vec2 uv=floor(p);
    float rag=grain(floor(p*.38));
    if(east && p.x>1462.) {
        // Quarter turn of the south span's boards and edge beams.
        vec2 board=vec2(1219.+(p.y-center)*1.74,937.+mod(p.x-1462.,13.));
        vec3 lumber=texture(terrain,board/BELL_PLATE).rgb;
        float rail=1.-smoothstep(9.,11.,depth);
        color=mix(color,lumber,rail);
    } else {
        vec2 lane=vec2(1201.,626.)+mod(uv,vec2(22.,14.));
        vec3 cobble=texture(terrain,lane/BELL_PLATE).rgb;
        float wear=(1.-smoothstep(5.,10.,depth+2.*rag))*smoothstep(0.,14.,east?p.x-1420.:min(p.x-10.,130.-p.x));
        color=mix(color,cobble,wear);
    }
    // Copy a pair of mortised post caps from the approved south deck.
    if(abs(x)<5. && depth>6. && depth<20.) {
        vec2 post=vec2(1190.+x,924.+depth-13.);
        color=texture(terrain,post/BELL_PLATE).rgb;
    }
    return color;
}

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
    ALBEDO=passage(p,mix(grade(color),color,wet));
}
