uniform sampler2D terrain : source_color, filter_nearest, repeat_disable;
uniform vec2 size_px;
uniform bool bellhollow;
uniform bool inclined;
uniform bool sculpted;
uniform sampler2D relief : filter_linear, repeat_disable;
uniform float rise;
uniform bool hollow;
uniform float clock;
uniform vec3 direction;
uniform vec4 shine; // reflection x, y, moon fraction, visibility
varying vec3 ground;
varying vec2 shoulder;

float hill(vec2 p) {
    if(sculpted) return 255.*textureLod(relief,p/size_px,0.).r;
    float a=sin(p.x*.009+p.y*.005)*12.+cos(p.y*.012-p.x*.004)*11.;
    float ledge=smoothstep(-.25,.75,sin(p.y*.018+sin(p.x*.019)*.52));
    return rise*(a+12.*ledge-6.);
}

void vertex() {
    vec2 p=MODEL_MATRIX[3].xz+VERTEX.xz;
    float h=hill(p);
    #ifdef NATIVE_MASK
    // Hold the basin flat, then feather the bank over the next grid row.
    if(textureLod(surfaces,p/size_px,0.).g>.87) h=bellhollow ? 0. : ((sculpted ? 22. : 0.)-14.*rise);
    #endif
    // Use the full grade for light and a shallow perspective for heel registration.
    VERTEX.y=inclined ? h : (h-hill(CAMERA_POSITION_WORLD.xz))*(bellhollow ? .55 : 1.);
    ground=vec3(p.x,h,p.y);
    // Interpolate the broad grade across the terrain triangles. Avoid a
    // diagonal facet across each grid cell as the sun climbs.
    shoulder=vec2(0.);
    if(bellhollow) {
        vec2 u=vec2(10.,0.);
        shoulder=vec2(hill(p-u)-hill(p+u),hill(p-u.yx)-hill(p+u.yx))/20.;
    }
    UV=p/size_px;
}

vec3 grade(vec3 paint) {
    vec3 n=normalize(cross(dFdx(ground),dFdy(ground)));
    if(n.y<0.) n=-n;
    float sun=dot(n,direction)-direction.y;
    if(bellhollow) {
        // Shallow grass slopes need a fill from the sky even at midday.
        // Vertical retaining faces stay cool under the lip at high sun.
        n=normalize(vec3(shoulder.x,1.,shoulder.y));
        sun=dot(n,direction)-direction.y;
        float slope=1.-n.y;
        float shade=clamp(1.+.66*sun-.42*slope-.21*n.z,.54,1.26);
        return paint*shade+vec3(.014,.022,.042)*max(0.,1.-shade);
    }
    return paint*clamp(1.+.39*sun,.77,1.23);
}

float grain(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}

vec3 reflected(vec3 water,vec2 p,vec2 center,vec2 slope,vec2 velocity,float wake) {
    if(shine.w<=0.) return water;
    vec2 d=p-center;
    float moon=shine.z;
    float row=floor(p.y);
    float band=sin(row*.78+clock*2.1+velocity.x*2.);
    float fleck=sin(row*2.16-clock*2.8+p.x*.078+velocity.y*3.);
    float curl=sin(p.x*.27+row*.55+1.6*clock+band);
    // Short, broken rows follow the simulated normal and local wake.
    // Keep the center legible while the reflected trail stretches out.
    vec2 bend=clamp(slope*24.,vec2(-3.),vec2(3.));
    bend.x+=band*.8+fleck*.6+curl*.36;
    bend.y+=.48*band+.53*curl+wake*2.;
    d+=bend;
    float radius=mix(10.,8.5,moon);
    float r=length(d*vec2(1.,1.14));
    float disc=1.-smoothstep(radius-.75,radius+.55,r);
    float halo=1.-smoothstep(radius*.46,48.,r);
    float path=abs(d.x+(fleck+band)*(.8+abs(d.y)*.11));
    float strip=(1.-smoothstep(1.,18.+abs(d.y)*.2,path))*(1.-smoothstep(0.,76.,abs(d.y-16.)));
    float glints=smoothstep(.37,.92,.43*band+.61*fleck+.35*curl)*strip;
    vec3 tint=mix(vec3(1.,.53,.09),vec3(.52,.84,1.),moon);
    vec3 core=mix(vec3(1.,.94,.65),vec3(.91,.99,1.),moon);
    vec3 sky=mix(water,tint,smoothstep(.22,.88,halo)*.24);
    sky+=tint*(mix(.42,.66,moon)*halo*halo+.16*strip)+core*glints*.94;
    sky=mix(sky,core,disc*(.93+.06*band));
    return mix(water,sky,shine.w);
}
