shader_type canvas_item;
render_mode unshaded;

// Paint a new footpath from patches of grass, loam and canopy in the
// Hollow's own ground atlas. Work at the field's native 640 by 360 grid.
uniform float bend;
uniform bool fork;
uniform float night;
uniform float light_time;

float grain(vec2 p) {
    vec3 v = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    v += dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
}

void fragment() {
    vec2 p = floor(UV*vec2(640.,360.));
    float g = grain(p);
    float patches = grain(floor(p/5.));
    float irregular = g*5.+patches*7.+sin(p.y*.14)*3.;
    float y = 214.-p.y;
    float x = p.x-320.+bend*sin(y*.023);
    float corridor = abs(x)-30.;
    if (y>0.) {
        corridor = min(abs(x)-25.,abs(abs(x)-y*1.67)*.55-24.);
    }
    float clearing = length((p-vec2(320.,210.))*vec2(.67,1.))-123.;
    float dirt = min(corridor,clearing+66.)+irregular-6.;
    float verge = min(fork ? corridor-49. : 999.,clearing)+irregular;
    vec2 root = vec2(27.,414.)+p;
    vec3 canopy = texture(TEXTURE,root*TEXTURE_PIXEL_SIZE).rgb;
    vec2 tile = floor(p+vec2(5.*sin(p.y*.08),6.*cos(p.x*.064)));
    vec2 cell = floor(tile/30.);
    vec2 offset = vec2(grain(cell),grain(cell+17.));
    vec3 grass = texture(TEXTURE,(vec2(1667.,1674.)+mod(tile,30.)+floor(offset*30.))*TEXTURE_PIXEL_SIZE).rgb;
    grass *= .76+.15*sin(p.y*.062+p.x*.034)+.18*patches;
    vec3 road = texture(TEXTURE,(vec2(1805.,1542.)+mod(tile,vec2(25.,25.)))*TEXTURE_PIXEL_SIZE).rgb;
    road = mix(road,vec3(.82,.57,.30),.5);
    vec3 ground = mix(grass,canopy*.7,smoothstep(-3.,8.,verge));
    if (fork) ground = mix(road,ground,smoothstep(-4.,4.,dirt));
    else ground = mix(road*.88,ground,smoothstep(-24.,30.,clearing+69.+irregular));
    float light = clamp(1.14-length((p-vec2(314.,206.))*vec2(.0018,.0029)),.41,1.);
    float shaft = pow(max(0.,sin((p.x+p.y*.46)*.047+sin(light_time*.5)*.18)),10.);
    ground *= mix(vec3(.43,.66,.72),vec3(1.09,1.04,.94),light);
    ground += vec3(.08,.08,.025)*shaft*light;
    ground *= mix(vec3(1.),vec3(.40,.56,.86),night);
    COLOR = vec4(ground*(.94+g*.09),1.);
}
