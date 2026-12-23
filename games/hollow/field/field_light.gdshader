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
uniform float mist = 1.0;
uniform vec2 traveller;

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

void fragment() {
    vec2 p=floor(origin+SCREEN_UV/SCREEN_PIXEL_SIZE*world_step);
    vec3 paint=texture(world,SCREEN_UV).rgb;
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
    col+=vec3(.174,.145,.064)*rays;
    vec2 pool=(p-vec2(3118.,1017.))/vec2(205.,150.);
    float reflection=max(0.,1.-dot(pool,pool));
    if(spring && reflection>0.) {
        float ripple=sin(.14*p.y+1.8*sin(.067*p.x+t)-t*2.4);
        col+=vec3(.034,.187,.177)*reflection*(.48+open*.5+smoothstep(.57,.98,ripple)*.4);
    }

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
    // Two bands of slow, ground-locked mist hang over the river valley
    // and the spring. Keep the traveller, close-ups and map overview clear.
    if (spring && !overview && mist>0. && world_step>.64) {
        float river=1.-smoothstep(72.,355.,abs(p.x-2480.+62.*sin(p.y*.005)));
        float wet=max(river,1.-smoothstep(.7,1.95,length(pool)));
        vec2 drift=p-vec2(3.4,.35)*t;
        float bank=noise2(drift/vec2(176.,48.));
        float wisps=noise2((drift-vec2(1.6*t,0.))/vec2(81.,17.));
        float vapor=smoothstep(.23,.86,bank*.69+wisps*.31);
        float far_bank=smoothstep(18.,190.,traveller.y-p.y);
        float clear=smoothstep(53.,168.,length((p-traveller)*vec2(.8,1.)));
        float veil=mist*clear*(.028+vapor*(.092+.082*wet+.074*far_bank));
        vec3 fog=mix(vec3(.75,.87,.83),vec3(.35,.51,.67),sky.x);
        fog=mix(fog,vec3(.85,.61,.51),sky.y*.55);
        col=mix(col,fog,veil*(1.-.38*sky.x));
    }
    float edge=overview ? 0. : smoothstep(.64,1.42,length(2.*SCREEN_UV-1.));
    // Retain highlight detail in the flowers and fire cores.
    col*=1.-.22*edge;
    vec3 excess=max(col-.83,vec3(0.));
    col=min(col,vec3(.83))+excess/(1.+excess*5.);
    COLOR=vec4(floor(col*63.+.5)/63.,1.);
}
