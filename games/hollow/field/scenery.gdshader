shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;
uniform sampler2D cards : source_color, filter_nearest, repeat_disable;
uniform sampler2D surfaces : filter_nearest, repeat_disable;
uniform vec2 corner;
uniform vec2 field_size=vec2(1.);
uniform bool masked;
uniform float clock;
uniform vec2 cast;
uniform float night;
uniform bool cutout;
uniform bool wheat;
varying flat float heel;
varying float height;
varying vec2 field;
varying vec3 local;

void vertex() {
    heel=MODEL_MATRIX[3].z;
    field=MODEL_MATRIX[3].xz;
    height=VERTEX.y;
    local=VERTEX;
    if(wheat) {
        vec2 p=field+VERTEX.xz;
        float wave=sin(clock*2.5+p.x*.035+p.y*.018)+.33*sin(clock*4.+p.y*.094);
        VERTEX.x+=wave*height*height*.00235;
    }
    if(cutout) {
        // Preserve the foot row and depth order of adjacent foliage cards.
        // A shallow camera-facing tilt limits foreshortening on painted art.
        vec4 pos=MODEL_MATRIX*vec4(VERTEX,1.);
        height=heel-pos.z;
        pos.y+=clamp((heel-CAMERA_POSITION_WORLD.z)*.15,-50.,50.);
        vec4 clip=PROJECTION_MATRIX*VIEW_MATRIX*pos;
        vec4 root=PROJECTION_MATRIX*VIEW_MATRIX*vec4(field.x,pos.y,heel,1.);
        clip.xy*=root.w/660.;
        POSITION=clip;
    } else {
        POSITION=PROJECTION_MATRIX*MODELVIEW_MATRIX*vec4(VERTEX,1.);
    }
}
void fragment(){
    vec2 p=corner+SCREEN_UV*VIEWPORT_SIZE;
    float front=round(texture(surfaces,p/field_size).g*255.);
    if(masked && front>0. && front<178. && floor(p.y)+front>heel+2.) discard;
    vec3 pigment=COLOR.rgb;
    if(cutout) {
        vec2 uv=UV;
        if(UV2.x>.5 && height>10.) {
            vec2 group=floor(UV*vec2(302.,341.));
            float wave=sin(clock*2.3+field.x*.017+height*.054);
            float leaf=sin(dot(group,vec2(5.1,3.3))+clock*3.);
            uv.x+=step(.81,leaf+wave*.6)*sign(wave)/2048.;
        }
        vec4 paint=texture(cards,uv);
        if(paint.a<.48) discard;
        pigment=paint.rgb;
        // Fruit on the orchard trees, in local cel coordinates.
        if(UV2.x>1.5 && height>27.) {
            vec2 grid=UV*vec2(121.,135.);
            vec2 seed=floor(grid)+floor(field*.1);
            vec2 jitter=fract(sin(vec2(dot(seed,vec2(5.,71.)),dot(seed,vec2(17.,9.))))*521.);
            vec2 tip=fract(grid)-.5-(jitter-.5)*.53;
            if(dot(tip,tip)<.035 && jitter.x>.19 && pigment.g>.19) {
                pigment=tip.y>.085?vec3(.48,.083,.11):vec3(.89,.14,.11);
                if(distance(tip,vec2(-.064,-.082))<.062) pigment=vec3(1.,.81,.46);
            }
        }
    } else {
        vec3 n=normalize(cross(dFdx(VERTEX),dFdy(VERTEX)));
        float incidence=dot(n,normalize(vec3(-cast.x,cast.y,.7)));
        pigment*=.91+.18*incidence;
        if(wheat) pigment*=.72+.33*smoothstep(12.,36.,height);
        else {
            // Keep grain attached to the timber when a side comes into view.
            vec3 cell=floor(local);
            float streak=sin(cell.y*7.36+cell.z*.7+sin(cell.x*.21+cell.z)*.68);
            float fleck=fract(dot(cell,vec3(.38,.24,.51)));
            pigment*=.98+.055*streak+.065*(fleck-.5);
            pigment=floor(pigment*37.+.5)/37.;
        }
        if(pigment.r>.83 && pigment.g>.67) pigment+=vec3(.12,.08,.01)*night;
    }
    ALBEDO=pigment;
}
