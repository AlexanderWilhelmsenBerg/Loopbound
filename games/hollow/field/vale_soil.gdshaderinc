// Rebreak the terrain bake into two-pixel clumps. The sampling phase belongs
// to the soil. During a gust only the top of a blade changes its pixel.
float scatter(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}

vec3 verge_soil(sampler2D sheet,vec2 uv,vec2 world,float seconds) {
    vec2 p=floor(world*.5);
    float fleck=scatter(p);
    vec2 kernel=floor(p/vec2(3.,2.));
    float patchy=scatter(kernel);
    vec2 scatter_px=vec2(fleck-.5,scatter(p+81.)-.5)*4.+vec2(patchy-.5,scatter(kernel+32.)-.5)*4.;
    vec2 tap=uv+scatter_px/vec2(textureSize(sheet,0))/6.;
    vec3 paint=texture(sheet,tap).rgb;
    vec3 mid=texture(sheet,uv).rgb;
    paint=mix(mid,paint,.68);
    vec2 clump=floor(p/vec2(7.,5.));
    float seed=scatter(clump);
    vec2 xy=mod(p,vec2(7.,5.))-vec2(2.+floor(seed*3.),2.+floor(scatter(clump+8.)*2.));
    if(paint.g>paint.b*1.39 && paint.g>paint.r*.965) {
        paint*=vec3(.83,.94,1.);
        float front=sin(dot(clump,vec2(.24,-.16))-floor(seconds*7.)*.25);
        float tip=step(.59,front+seed*.29)*step(xy.y,-1.);
        float x=xy.x-tip;
        if(seed>.22){
            if(xy.y==1. && abs(x)<=1.) paint*=.66;
            if(xy.y==0. && abs(x)<=1.) paint*=vec3(1.25,1.18,1.);
            if(xy.y==-1. && (x==0. || x==-2. || (x==1. && seed>.6))) paint*=vec3(1.48,1.33,1.06);
            if(xy.y==-2. && x==0. && seed<.45) paint*=1.23;
        }
        if(seed>.91 && dot(xy,xy+vec2(0.,2.))<=0.) {
            paint=xy.y==-1. && xy.x==0. ? vec3(.98,.55,.12) : (seed>.966 ? vec3(1.,.83,.28) : vec3(1.,.94,.70));
        }
    }else if(paint.r>paint.g*1.13) {
        paint=mix(paint,vec3(.56,.34,.22),.21);
        if(seed>.8 && abs(xy.x)<1.5 && xy.y==1.) paint*=.76;
        if(seed>.8 && abs(xy.x+1.)<1.5 && xy.y==0.) paint*=1.17;
        if(seed<.12 && abs(xy.x)<2. && xy.y==1.) paint*=.88;
    }
    return paint*(.92+fleck*.1+patchy*.06);
}
