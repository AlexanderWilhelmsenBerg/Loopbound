uniform sampler2D terrain : source_color, filter_nearest, repeat_disable;
uniform vec2 size_px;
uniform bool bellhollow;
uniform sampler2D relief : filter_linear, repeat_disable;
uniform float rise;
uniform bool hollow;
uniform float clock;
uniform vec3 direction;
uniform vec4 shine; // reflection x, y, moon fraction, visibility
varying vec3 ground;

float hill(vec2 p) {
    if(bellhollow) return 255.*textureLod(relief,p/size_px,0.).r;
    float a=sin(p.x*.009+p.y*.005)*12.+cos(p.y*.012-p.x*.004)*11.;
    float ledge=smoothstep(-.25,.75,sin(p.y*.018+sin(p.x*.019)*.52));
    if(hollow) {
        // Follow the terraces used by Route.elevation. The lower road
        // remains in the ravine beneath the independently drawn high deck.
        float bank=p.x<2250.?clamp((p.x-1990.)/235.,0.,1.):clamp((2950.-p.x)/220.,0.,1.);
        float ground_level=68.*bank*clamp(1.-(abs(p.y-1360.)-50.)/150.,0.,1.);
        if(p.x>=2250. && p.x<=2712.) ground_level=0.;
        if(p.x<656.) ground_level=64.*clamp((1112.-p.y)/96.,0.,1.);
        if(p.y<640.) ground_level=84.*clamp((480.-p.y)/119.,0.,1.);
        return ground_level+rise*(a*.41+6.*ledge-3.);
    }
    return rise*(a+12.*ledge-6.);
}

void vertex() {
    vec2 p=MODEL_MATRIX[3].xz+VERTEX.xz;
    float h=hill(p);
    #ifdef NATIVE_MASK
    // Hold the basin flat, then feather the bank over the next grid row.
    if(textureLod(surfaces,p/size_px,0.).g>.87) h=bellhollow ? 0. : -14.*rise;
    #endif
    // Use the full grade for light and a shallow perspective for heel registration.
    VERTEX.y=(h-hill(CAMERA_POSITION_WORLD.xz))*(bellhollow ? .32 : 1.);
    ground=vec3(p.x,h,p.y);
    UV=p/size_px;
}

vec3 grade(vec3 paint) {
    vec3 n=normalize(cross(dFdx(ground),dFdy(ground)));
    if(n.y<0.) n=-n;
    float sun=dot(n,direction)-direction.y;
    return paint*clamp(1.+.39*sun,.77,1.23);
}

vec3 reflected(vec3 paint,vec2 p) {
    vec2 d=p-shine.xy;
    float row=floor(p.y*.5);
    float crest=sin(row*.89+clock*2.4)+sin(row*2.21-clock*1.8);
    float ripple=sin(.14*p.x+.21*row+clock*2.2+sin(row*.38));
    d.x+=crest*(1.85+abs(d.y)*.072)+ripple*1.3;
    d.y+=sin(row+clock)*1.5;
    float disc=1.-smoothstep(11.,14.,length(d));
    float glow=max(0.,1.-length(d*vec2(1.1,.54))/82.);
    float trail=max(0.,1.-abs(d.x)/(21.+abs(d.y)*.17))*max(0.,1.-abs(d.y-30.)/140.);
    float glint=step(.7,crest*.53+ripple*.49)*trail;
    vec3 metal=mix(vec3(1.,.86,.49),vec3(.81,.95,1.),shine.z);
    vec3 color=paint+metal*shine.w*(glow*glow*.39+glint*.65);
    return mix(color,metal,shine.w*disc*(.79+.15*crest));
}
