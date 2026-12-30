shader_type canvas_item;
render_mode unshaded, blend_disabled;

// A single pass over the completed world keeps the same light on the floor,
// every character, roofs of leaves and both decks. The HUD is drawn later.
uniform sampler2D world : hint_screen_texture, filter_nearest, repeat_disable;
uniform vec2 origin;
uniform float world_step = 1.;
uniform float clock;
uniform vec4 sources[4]; // ground x, y, radius, intensity
uniform vec3 sky; // night, twilight, horizontal projection
uniform vec4 street[8];
uniform bool overview;
uniform bool spring;
uniform bool hillside;
#include "res://field/bell_view.gdshaderinc"
uniform vec2 spring_center;
uniform vec2 water_center;
uniform float mist = 1.0;
uniform vec2 traveller;
uniform vec2 partner;
uniform vec2 marker;
uniform bool exterior;
uniform float focus_strength = .9;
uniform sampler2D canopy : filter_linear, repeat_disable; // crown, water, terrain height
uniform float shafts = 1.;
uniform bool spray_active;
uniform vec4 spray_bounds;
uniform sampler2D spray_density : filter_linear, repeat_disable;

float hash(vec2 p) {
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p) {
    vec2 k=floor(p);
    vec2 f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(k),hash(k+vec2(1.,0.)),f.x),
               mix(hash(k+vec2(0.,1.)),hash(k+1.),f.x),f.y);
}

// Airborne water scatters the same moving light as the ground fog. The
// direction stays fixed to the sky as the wind carries mist across each ray.
vec3 spring_light(vec3 color,vec2 p,float t,float gap,float vapor,float power,vec3 tint,float clear) {
    vec2 sample_at=(p-spray_bounds.xy)/spray_bounds.zw;
    if(any(lessThan(sample_at,vec2(0.))) || any(greaterThan(sample_at,vec2(1.)))) return color;
    vec2 local=(sample_at-.5)*spray_bounds.zw;
    float haze=texture(spray_density,sample_at).a;
    float fade=(1.-smoothstep(95.,142.,abs(local.y)))*(1.-smoothstep(146.,219.,abs(local.x)));
    float u=(local.x-sky.z*1.84*local.y)/(1.+.00145*local.y);
    u+=3.4*sin(t*.71)+1.4*sin(t*1.47);
    float broad=1.-smoothstep(1.,22.,abs(u+50.));
    float narrow=1.-smoothstep(1.,8.,abs(u+78.));
    float right=1.-smoothstep(2.,16.,abs(u-29.));
    float edge=1.-smoothstep(0.,4.,abs(u-47.));
    float veil=1.-smoothstep(1.,13.,abs(u+104.));
    float strands=noise2(vec2(u*.19+t*.11,local.y*.0014));
    float streak=(broad+.72*narrow+.87*right+.46*edge+.49*veil)*(.77+.39*strands);
    float air=.29+.12*vapor+.59*haze;
    float lit=streak*(.68+.32*gap);
    vec3 fog=mix(vec3(.76,.92,.97),vec3(.39,.59,.82),sky.x);
    color=mix(color,fog,clear*fade*haze*(.37-.05*sky.x));
    // Allow the rock face to show through even at the heart of a gust.
    vec3 headroom=max(vec3(0.),1.-color*.9);
    vec3 ray_color=mix(vec3(1.,.88,.52),tint,sky.x);
    color+=headroom*ray_color*power*fade*lit*air;
    return color;
}

void fragment() {
    vec2 p=floor(origin+SCREEN_UV/SCREEN_PIXEL_SIZE*world_step);
    vec3 paint=texture(world,SCREEN_UV).rgb;
    // Narrow, one-texel depth transition at the two extremes of the
    // field lens. Protect both actors and the destination at a map edge.
    float actors=min(distance(p,traveller),distance(p,partner));
    bool field=exterior && !overview && world_step>.99;
    float blur=field ? focus_strength*smoothstep(.43,.99,abs(SCREEN_UV.y*2.-1.)) : 0.;
    blur*=smoothstep(42.,86.,min(actors,distance(p,marker)));
    if(blur>.002) {
        vec2 dx=vec2(SCREEN_PIXEL_SIZE.x,0.);
        vec2 dy=vec2(0.,SCREEN_PIXEL_SIZE.y);
        vec3 edges=texture(world,SCREEN_UV-dx).rgb+texture(world,SCREEN_UV+dx).rgb
                  +texture(world,SCREEN_UV-dy).rgb+texture(world,SCREEN_UV+dy).rgb;
        paint=mix(paint,.25*edges,.69*blur);
    }
    float t=clock;
    // Canopy gaps break up the cloud shadow. All samples use field coordinates
    // so the light stays on the landscape when the camera pans.
    vec2 breeze=vec2(5.5*t+4.*sin(t*.93),1.7*t+2.*sin(t*.6));
    float cloud=noise2((p+vec2(t*15.,t*3.))/156.);
    float leaves=noise2((p+breeze)/43.);
    float detail=noise2((p+breeze*.6)/12.);
    float open=smoothstep(.26,.72,cloud*.46+leaves*.40+detail*.14);
    float sun=.5+.5*sin(t*.58+p.x*.0016+p.y*.0025);
    float direct=open*(.68+.32*sun);
    vec3 shade=mix(vec3(.56,.664,.794),vec3(.74,.796,.885),sun);
    vec3 col=paint*mix(shade,vec3(1.17,1.105,.984),direct);
    col+=vec3(.085,.065,.015)*direct*direct;

    // Sloping shafts through gaps between crowns. Long shafts drift more
    // slowly than the broken patches of light that land on the ground.
    float u=p.x-sky.z*p.y+sin(.39*t)*14.;
    float gaps=noise2(vec2(u*.024+t*.073,p.y*.0017));
    float slit=noise2(vec2(u*.092+t*.20,p.y*.003));
    float rays=smoothstep(.52,.93,.76*gaps+.24*slit)*(.26+.74*open);
    if(!spring) col+=vec3(.174,.145,.064)*rays;
    // At the horizon the sun fades out before shadows reverse. Keep cool
    // reflected light in dark foliage and a silver rim on pale details.
    vec3 moon=paint*vec3(.38,.50,.79)+vec3(.016,.035,.081);
    moon+=vec3(.085,.13,.18)*open*open;
    moon+=vec3(.14,.19,.24)*smoothstep(.58,.91,paint.g)*open;
    col=mix(col,moon,sky.x);
    col=mix(col,col*vec3(1.04,.66,.61)+vec3(.083,.018,.04),sky.y*.87);
    for(int i=0;i<8;i++) {
        if(street[i].w<=0.) break;
        vec2 offset=p-street[i].xy;
        float d=length(offset*vec2(1.,.91));
        float glow=pow(max(0.,1.-d/street[i].z),2.);
        col+=vec3(1.,.54,.155)*street[i].w*(glow*(.35+.78*paint)+.38*exp(-d*.095));
    }
    for(int i=0;i<4;i++) {
        vec4 source=sources[i];
        vec2 d=(p-source.xy)/source.z;
        float r2=dot(d,d);
        if(r2<1.) {
            float falloff=1.-r2;
            float light=source.w*falloff*falloff/(1.+3.*r2);
            vec3 hue=i==3 ? vec3(.13,.73,1.) : vec3(1.,.46,.103);
            vec3 bounce=(.27+paint*.58)*hue;
            col+=bounce*light*(1.-.66*col);
        }
    }
    if (spring && field && mist>0.) {
        // Trace a few canopy samples towards the current light, in ground
        // coordinates. A nearby overhang blocks more sky than a distant one.
        vec2 uv=p/vec2(3840.,2304.);
        vec2 ray=vec2(sky.z,1.)/vec2(3840.,2304.);
        vec3 here=texture(canopy,uv).rgb;
        vec3 close_sample=texture(canopy,uv-38.*ray).rgb;
        vec3 mid=texture(canopy,uv-94.*ray).rgb;
        vec3 far_sample=texture(canopy,uv-162.*ray).rgb;
        float shade_cover=dot(vec4(here.r,close_sample.r,mid.r,far_sample.r),vec4(.17,.32,.29,.22));
        float wall=smoothstep(.03,.21,max(close_sample.b,mid.b)-here.b);
        float gap=(1.-smoothstep(.12,.85,shade_cover))*(1.-.62*wall);
        float wet=max(here.g,max(close_sample.g,mid.g*.7));
        vec2 drift=p-vec2(3.4,.35)*t;
        float bank=noise2(drift/vec2(176.,48.));
        float wisps=noise2((drift-vec2(1.6*t,0.))/vec2(81.,17.));
        float vapor=smoothstep(.29,.84,bank*.65+wisps*.35);
        float far_bank=smoothstep(18.,190.,traveller.y-p.y);
        float clear=mist*smoothstep(53.,154.,actors);
        float density=(.025+vapor*(.086+.107*wet+.068*far_bank))*(1.-.46*here.r);
        vec3 fog=mix(vec3(.67,.83,.81),vec3(.35,.51,.67),sky.x);
        fog=mix(fog,vec3(.85,.61,.51),sky.y*.55);
        col=mix(col,fog,density*clear*(1.-.35*sky.x));
        // A warm shaft has a broad halo and finer streaks. Suppress the
        // switch of direction at the horizon and leave silver light at night.
        float beam=smoothstep(.40,.89,gaps*.80+slit*.20)*(.56+.44*slit);
        float scatter=(.22+.78*gap)*beam*(.26+.40*vapor+.45*far_bank+.16*wet);
        vec3 tint=mix(vec3(1.,.88,.55),vec3(.38,.60,.90),sky.x);
        float power=clear*shafts*(1.-.95*sky.y)*(1.-.52*sky.x);
        col*=1.-.115*shade_cover*power;
        col+=tint*scatter*.41*power;
        if(spray_active) col=spring_light(col,p,t,gap,vapor,power,tint,clear);
    }
    // Canopy shade and night tint should not extinguish a specular
    // glint. Recover only highlights already present on the water.
    if(field) {
        float radius=length((p-water_center)*vec2(1.,.81));
        if(spring) radius=min(radius,length((p-spring_center)*vec2(1.,.81)));
        float halo=1.-smoothstep(12.,43.,radius);
        float reflected=smoothstep(.75,.95,min(paint.r,paint.g))*halo*(1.-sky.y);
        col=mix(col,max(col,paint*vec3(1.13,1.06,1.02)),reflected);
    }
    // See the cooler air over the lower shelf when standing on a ridge.
    // Keep the player's silhouette, nearby NPCs and quest markers crisp.
    if(hillside && field){
        vec2 extent=4.*vec2(textureSize(village_relief,0));
        float here=hill_lens.z>0. ? hill_lens.w/255. : texture(village_relief,(traveller+vec2(0.,22.))/extent).r;
        vec2 foot=plan_pixel(p,origin+.5/SCREEN_PIXEL_SIZE);
        float below=texture(village_relief,foot/extent).r;
        float depth=smoothstep(12.,86.,255.*(here-below));
        float away=smoothstep(54.,132.,min(actors,distance(p,marker)));
        vec3 air=mix(vec3(.49,.68,.79),vec3(.16,.24,.46),sky.x);
        col=mix(col,air,.31*depth*away);
    }
    float edge=overview ? 0. : smoothstep(.64,1.42,length(2.*SCREEN_UV-1.));
    // Retain highlight detail in the flowers and fire cores.
    col*=1.-.22*edge;
    vec3 excess=max(col-.83,vec3(0.));
    col=min(col,vec3(.83))+excess/(1.+excess*5.);
    COLOR=vec4(floor(col*63.+.5)/63.,1.);
}
