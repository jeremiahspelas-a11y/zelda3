else if(kind>32.5){
  float clumps=triNoise(world*9.0,N);
  float tips=filteredNoise(world.xz*32.0);
  col*=mix(vec3(.80,.84,.78),vec3(1.13,1.12,1.03),clumps);
  t=.91+.16*tips;
}
else if(kind>31.5){
  vec2 jitter=(vec2(noise(uv*1.93),noise(uv*2.07+vec2(7.,3.)))-.5)*.23;
  vec3 mask=texture2D(connSampler,(world.xz-connRect.xy+jitter)/connRect.zw).rgb;
  float dirt=smoothstep(.12,.74,mask.r),rock=smoothstep(.12,.58,mask.g)*(1.-dirt*.57);
  float patches=noise(uv*.64),grit=filteredNoise(uv*21.0),small=filteredNoise(uv*58.0);
  vec3 meadow=mix(vec3(.33,.48,.25),vec3(.48,.57,.33),patches);
  meadow=mix(meadow,vec3(.28,.39,.21),mask.b*.44);
  vec3 earth=mix(vec3(.54,.432,.295),vec3(.68,.563,.402),patches);
  float gate=(1.-smoothstep(0.,2.6,world.z-connRect.y))*(1.-smoothstep(.74,1.87,abs(world.x-connRect.x-2.75)));
  earth=mix(earth,vec3(.67,.52,.331),gate*.74);
  col=mix(mix(meadow,earth,dirt),vec3(.49,.423,.329),rock);
  float pebbles=smoothstep(.78,.94,filteredNoise(uv*37.));
  t=.87+.155*grit+.074*small+(.042+dirt*.10)*pebbles;
  // Match the contiguous village shelf's palette at the actual shared boundary,
  // fading into the detailed tread without putting a new step in the mesh.
  float seam=(1.-smoothstep(.03,1.,world.z-connRect.y))*(1.-smoothstep(1.05,3.05,abs(world.x-connRect.x-2.75)));
  col=mix(col*t,vec3(171.,132.,78.)/255.,seam);
  t=1.;
}
