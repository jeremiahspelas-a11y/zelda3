  if(kind>6.15||connArea==34.&&world.y>-.7&&world.z>0.){
    // A Smithy riffle: longer currents than the lake, using the same reflected sky.
    // One continuous time phase keeps this from jumping every animation cell.
    float join=kind>6.15?1.:smoothstep(0.,2.,world.z),flow=sourceTime*.82;
    float u=dot(world.xz,vec2(3.7,1.25))-flow;
    float v=dot(world.xz,vec2(-1.8,4.55))+flow*.64;
    vec2 d=vec2(.040*cos(u)-.026*cos(v),.029*cos(u)+.045*cos(v));
    vec3 current=normalize(normal+vec3(d.x,0.,d.y));
    N=normalize(mix(N,current,join));
    float shoal=kind>6.15?smoothstep(.28,.44,vcolor.g):smoothstep(.350,.476,vcolor.g);
    float lace=pow(max(0.,sin(u+sin(v)*1.25)),10.);
    float softGlint=.055*lace+shoal*(.10+.12*lace);
    vec3 creek=mix(vcolor,vec3(.48,.65,.64),softGlint);
    float reflectance=pow(1.-clamp(dot(N,V),0.,1.),4.);
    creek=mix(creek,fogColor,.10+.43*reflectance);
    col=mix(col,creek,join);
    t=mix(t,.97+.045*sin(v+sin(u)),join);
  }
