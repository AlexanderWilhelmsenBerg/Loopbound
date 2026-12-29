shader_type canvas_item;
render_mode unshaded;
// Fixed paper grain, uneven cut edges, pressure marks and a sewn leather case.
float hash2(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1523,.1782,.1136));
    q+=dot(q,q.yzx+19.31);
    return fract((q.x+q.y)*q.z);
}
float cloud(vec2 p){
    vec2 k=floor(p);
    vec2 f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash2(k),hash2(k+vec2(1,0)),f.x),
               mix(hash2(k+vec2(0,1)),hash2(k+vec2(1)),f.x),f.y);
}
void fragment(){
    vec2 p=floor(UV*vec2(600.,308.));
    vec2 edges=min(p,vec2(599.,307.)-p);
    float x=edges.x;
    float y=edges.y;
    float spine=299.5-x;
    float grain=hash2(p)-.5;
    float fiber=cloud(p/vec2(5.,2.))-.5;
    float broad=cloud(p/57.);
    float stain=cloud(p/19.)*.42+cloud(p/9.)*.25+cloud(p/37.)*.33;
    float curl=3.5*smoothstep(0.,145.,spine)+4.5*exp(-spine/11.);
    float edge=min(x-12.+1.1*cloud(p/3.0),y-10.-floor(curl)+floor(cloud(p/7.)*2.));
    float outer=min(min(x,y),x+y-5.);
    vec3 col=vec3(.255,.094,.069)+vec3(.11,.064,.051)*(grain+fiber+broad);
    if(outer<1.5)col=vec3(.118,.073,.076);
    if(outer>1.5 && outer<3.)col=vec3(.57,.31,.145);
    if(outer>4. && outer<6. && mod(p.x+p.y,6.)<4.)col=vec3(.85,.59,.31);
    if(spine<10.)col*=.76;
    if(edge>-4.)col=vec3(.31,.15,.083);
    if(edge>-3.)col=vec3(.86,.67,.375)*(.67+.26*mod(floor(edge),2.));
    if(edge>=0.){
        col=vec3(.986,.901,.683);
        col+=vec3(.055,.084,.102)*(grain*.62+fiber*.42+broad-.5);
        col-=vec3(.106,.149,.135)*smoothstep(.49,.95,stain);
        col-=vec3(.26,.32,.26)*exp(-max(edge,0.)/8.);
        col-=vec3(.34,.339,.22)*exp(-spine/9.);
        col+=vec3(.04,.052,.068)*exp(-abs(spine-23.)/13.);
        if(edge<1.1)col*=vec3(.69,.53,.45);
        if(abs(spine-.5)<.45)col*=vec3(.55,.45,.4);
        if(grain>.479 && stain>.47)col*=vec3(.90,.83,.79);
    }
    COLOR=vec4(col,outer<0.?0.:1.);
}
