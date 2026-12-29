// Lift the two field connections through the palisade. Draw the side
// posts outside the boot lane and carry the east deck over the water.
vec3 passage(sampler2D plate,vec2 p,vec3 color) {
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
        vec3 lumber=texture(plate,board/vec2(1536.,1024.)).rgb;
        float rail=1.-smoothstep(9.,11.,depth);
        color=mix(color,lumber,rail);
    } else {
        vec2 lane=vec2(1186.,610.)+mod(uv,vec2(20.,12.));
        vec3 cobble=texture(plate,lane/vec2(1536.,1024.)).rgb;
        float wear=(1.-smoothstep(5.,10.,depth+2.*rag))*smoothstep(0.,14.,east?p.x-1420.:min(p.x-10.,130.-p.x));
        color=mix(color,cobble,wear);
    }
    // Copy a pair of mortised post caps from the approved south deck.
    if(abs(x)<5. && depth>6. && depth<20.) {
        vec2 post=vec2(1190.+x,924.+depth-13.);
        color=texture(plate,post/vec2(1536.,1024.)).rgb;
    }
    return color;
}
