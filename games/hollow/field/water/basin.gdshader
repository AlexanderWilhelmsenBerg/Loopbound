shader_type canvas_item;
render_mode unshaded;

// Each occupied map pixel has a unique slot in every 192x160 tile.
// Interpolate in time only. Sampling across the banks would wet the rocks.
uniform sampler2D basin_cells : filter_nearest, repeat_disable;
uniform sampler2D basin_depth : filter_nearest, repeat_disable;
uniform sampler2D basin_wash : filter_nearest, repeat_disable;
uniform float seconds;
uniform float wash_frame;

ivec2 address(ivec2 slot, int frame) {
    return ivec2(frame%10,frame/10)*ivec2(192,160)+slot;
}

float depth_at(ivec2 slot, int frame) {
    return texelFetch(basin_depth,address(slot,frame),0).r*4.;
}

vec4 rising(vec3 bed, ivec2 slot) {
    if(seconds>=9.1) return vec4(0.);
    float f=min(117.,min(seconds,2.)*24.+max(seconds-2.,0.)*10.);
    float d=mix(depth_at(slot,int(f)),depth_at(slot,min(117,int(f)+1)),fract(f));
    // The final two tiles preserve the actual 480 Hz arrival tick.
    float first=(depth_at(slot,118)+depth_at(slot,119)*256.)*(255./(4.*480.));
    float age=seconds-first;
    float contact=smoothstep(-.012,.056,age);
    float wet=contact*mix(.4,1.,smoothstep(.03,1.12,d));
    float front=contact*(1.-smoothstep(.04,.15,age));
    vec3 color=mix(bed,bed*vec3(.46,.73,.74),contact);
    color+=vec3(.41,.73,.68)*front;
    return vec4(color,(1.-wet)*(1.-smoothstep(8.1,9.1,seconds)));
}

float wave(ivec2 slot, int frame) {
    return (texelFetch(basin_wash,address(slot,frame%120),0).r*255.-128.)/124.;
}

vec4 swash(vec4 bed, ivec2 slot, vec2 uv) {
    // Follow incoming and reflected crests. The lightest foam rides
    // an advancing crest. Dark wet gravel shows through on the return.
    int f=int(wash_frame);
    float a=wave(slot,f);
    float b=wave(slot,f+1);
    float z=mix(a,b,fract(wash_frame));
    float surge=mix(a-wave(slot,f-1+120),b-a,fract(wash_frame));
    float shore=bed.a*255./26.;
    float grit=fract(dot(floor(uv*vec2(360.,340.)),vec2(.368,.763)));
    float sand=smoothstep(.61,.85,uv.y);
    vec2 p=floor(uv*vec2(360.,340.));
    float swirl=sin(p.x*.29+p.y*.23+2.4*z)+.6*cos(p.x*.54-p.y*.64-1.5*z);
    float edge=shore-(.64+.36*sand)*(3.5-3.7*z)+.56*(grit-.5)+.54*swirl;
    float exposed=1.-smoothstep(-1.2,1.28,edge);
    float rim=(1.-smoothstep(.22,1.25,abs(edge-.5)));
    float foam=clamp(.19+.86*surge+.27*grit+.24*swirl,.02,.91)*rim;
    // Smaller fragments trail behind the leading edge in broken arcs.
    foam+=.54*smoothstep(1.65,2.23,swirl+grit)*smoothstep(1.4,2.,edge)*(1.-smoothstep(2.,4.2,edge));
    vec3 wet=bed.rgb*vec3(.56,.72,.77)+vec3(.01,.044,.059);
    float opacity=exposed*.91+foam*(1.-exposed*.91);
    return vec4(mix(wet,vec3(.72,.97,.90),foam/max(opacity,.001)),opacity);
}

void fragment() {
    vec4 bed=texture(TEXTURE,UV);
    if(bed.a==0. || (seconds>=9.1 && bed.a>.99)) discard;
    ivec2 slot=ivec2(round(texture(basin_cells,UV).rg*255.));
    vec4 front=rising(bed.rgb,slot);
    if(bed.a<.99) {
        float settle=smoothstep(5.9,8.1,seconds);
        vec4 lap=swash(bed,slot,UV);
        float w=lap.a*settle;
        float alpha=front.a*(1.-w)+w;
        front=vec4(mix(front.rgb,lap.rgb,w/max(.001,alpha)),alpha);
    }
    COLOR=front;
}
