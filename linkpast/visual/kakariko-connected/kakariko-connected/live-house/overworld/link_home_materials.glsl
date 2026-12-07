// Link's House material finish. Palette, structural seams and silhouettes come
// from the modeled parts; these surface treatments are not texture decals.
if(kind>56.5&&kind<57.5){
  // Long, slightly warped fibers with broad aged bands and a restrained sheen.
  vec2 board=vec2(uv.x*.94+uv.y*.27,uv.y-uv.x*.08);
  float curl=filteredNoise(board*vec2(1.7,3.5));
  vec2 grain=board*vec2(3.1,32.)+vec2(0.,curl*2.2+world.y*.43);
  float rings=filteredNoise(grain), fibers=filteredNoise(grain*2.45);
  float age=filteredNoise(board*vec2(1.7,4.2)+vec2(5.2,17.));
  float density=smoothstep(.20,.68,rings);
  col*=mix(vec3(.92,.89,.86),vec3(1.05,1.02,.97),age);
  // Fold modulation into col: the shared fallback deliberately resets t
  // for material IDs above 33.5 before applying scene lighting.
  col*=.87+.14*density+.10*fibers;
  t=1.;
  surfaceGloss=mix(.025,.073,age)*(.84+.16*density);
}
else if(kind>61.5&&kind<62.5){
  // Rose masonry: preserve its authored color and carved joints. Softer
  // smoke staining collects in broad patches, not a second brick pattern.
  vec2 face=uv+vec2(world.y*.34,world.y*.12);
  float body=filteredNoise(face*vec2(6.7,4.9));
  float pitField=filteredNoise(face*36.+vec2(6.2,13.4));
  float pits=1.-smoothstep(.13,.39,pitField);
  float minerals=filteredNoise(face*52.);
  float soot=smoothstep(.51,.87,filteredNoise(face*vec2(2.8,1.45)+vec2(7.3,2.)));
  col*=mix(vec3(1.03,1.00,.98),vec3(.78,.76,.74),soot);
  col*=.89+.16*body+.09*minerals-.16*pits;
  t=1.;
  surfaceGloss=mix(.010,.034,body)*(1.-soot*.47);
}
else if(kind>62.5&&kind<63.5){
  // Warp and weft have alternating over/under crossings. Fade the pattern
  // before subpixel scale; keep only broad dye variation from farther away.
  vec2 weave=uv*vec2(66.,61.);
  vec2 crossCell=floor(weave);
  vec2 thread=sin(weave*6.2831853);
  float over=mod(crossCell.x+crossCell.y,2.);
  float clothFade=1.-smoothstep(.10,.48,footprint(weave));
  float yarn=mix(thread.x*.74+thread.y*.26,thread.x*.26+thread.y*.74,over);
  float dye=filteredNoise(uv*vec2(6.2,5.9));
  col*=.965+.07*dye+.044*yarn*clothFade;
  t=1.;
  surfaceGloss=.016+.007*dye;
}
