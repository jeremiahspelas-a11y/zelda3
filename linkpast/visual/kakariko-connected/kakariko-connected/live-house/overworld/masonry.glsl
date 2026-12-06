if(kind>44.5&&kind<45.5){
  // Same quarry blocks continue through a render seam and around a corner.
  bool capstone=N.y>.70;
  vec2 u=capstone?world.xz:vec2(abs(N.x)>abs(N.z)?world.z:world.x,world.y);
  vec2 block=u/vec2(.79,capstone?.53:.27);
  block.x+=.5*mod(floor(block.y),2.);
  vec2 f=fract(block),delta=min(f,1.-f);
  float line=smoothstep(.014,.051,min(delta.x,delta.y));
  float masonryNoise=noise(floor(block)*.67);
  float pitting=filteredNoise(u*39.);
  t=mix(.56,.87+.14*masonryNoise+.135*pitting,line);
  col*=mix(vec3(.92,.94,1.),vec3(1.08,1.01,.91),noise(world.xz*.3));
}
