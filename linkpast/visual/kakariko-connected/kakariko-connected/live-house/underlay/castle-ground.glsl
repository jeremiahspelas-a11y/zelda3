// Castle surface colors sampled from the native Light World atlas. These are
// materials, not atlas decals: a black sprite silhouette never reaches Auto.
if(!referenceMode&&N.y>.60){
  vec2 coord=world.xz;
  vec4 bounds=vec4(coord.x-64.,128.-coord.x,coord.y+32.,32.-coord.y);
  float castle=smoothstep(0.,2.15,min(min(bounds.x,bounds.y),min(bounds.z,bounds.w)));
  float bridge=smoothstep(0.,.45,min(min(coord.x-93.,99.-coord.x),min(coord.y-13.,25.-coord.y)));
  bool neutralGrass=kind<.5&&vcolor.g>vcolor.r+.065&&vcolor.g>vcolor.b+.095&&vcolor.g<.62;
  bool lawn=kind>.5&&kind<1.5||neutralGrass;
  bool paving=kind>1.5&&kind<2.5;
  bool mint=vcolor.g>vcolor.r+.058&&vcolor.g>vcolor.b+.052&&vcolor.b>.40;
  if(castle>.001&&lawn){
    // Sprite #4a9c4a, softened on the live lawn, with subdued meadow scale
    // variation and tufts that fall away before they can shimmer at distance.
    float drift=noise(coord*.46), tufts=filteredNoise(coord*7.7);
    float dry=smoothstep(.46,.84,noise(coord*1.36));
    vec3 lawnColor=mix(vec3(.232,.397,.231),vec3(.315,.497,.282),drift);
    lawnColor=mix(lawnColor,vec3(.405,.459,.265),dry*.18);
    lawnColor*=.91+.11*tufts+.069*filteredNoise(coord*28.);
    col=mix(col*t,lawnColor,castle);t=1.;
    surfaceGloss=mix(max(surfaceGloss,.012),.017,castle);
  } else if(castle>.001&&paving&&(mint||bridge>.001)){
    // Source mint families #528473 / #7bbd94 / #b5efbd (the dark
    // stamp, middle field and highlight). Use a tight, softly worn 3D stone grid.
    vec2 p=coord/vec2(.33,.27);
    float aa=footprint(p);
    p+=(vec2(noise(p*.44+vec2(6.,2.)),noise(p*.49+vec2(11.,4.)))-.5)*.105;
    p.x+=.5*mod(floor(p.y),2.);
    vec2 box=fract(p)-.5, q=abs(box)-vec2(.418,.407);
    float edge=length(max(q,vec2(0.)))+min(max(q.x,q.y),0.)-.058;
    float face=1.-smoothstep(-.012-aa*.16,.020+aa*.22,edge);
    float bevel=(1.-smoothstep(-.064-aa*.13,-.021+aa*.15,edge))*face;
    float r=hash(floor(p)), grit=filteredNoise(coord*42.);
    vec3 mintFace=mix(vec3(.401,.562,.465),vec3(.552,.707,.575),.25+.49*r+.13*grit);
    mintFace*=.94+.12*filteredNoise(coord*3.7);
    vec3 seam=vec3(.381,.485,.406);
    vec3 mintCourse=mix(seam,mintFace,.35+.65*face);
    mintCourse=mix(mintCourse,mintFace,smoothstep(.24,.69,aa));
    float blend=castle*(mint?1.:bridge);
    col=mix(col*t,mintCourse,blend);t=1.;
    float relief=blend*(face-bevel)*(1.-smoothstep(.12,.62,aa))*.075;
    N=normalize(N+vec3(box.x*relief,0.,box.y*relief));
    surfaceGloss=mix(max(surfaceGloss,.012),.046,blend);
  }
}
