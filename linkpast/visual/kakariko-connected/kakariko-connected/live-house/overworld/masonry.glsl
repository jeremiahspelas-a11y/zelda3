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
else if(kind>45.5&&kind<46.5){
  // Weathered limestone with softened mortar and fine, matte grain.
  vec2 u=N.y>.56?world.xz:vec2(abs(N.x)>abs(N.z)?world.z:world.x,world.y);
  vec2 blocks=u/vec2(.64,.23);
  blocks.x+=.5*mod(floor(blocks.y),2.);
  vec2 f=fract(blocks),d=min(f,1.-f);
  float joint=smoothstep(.021,.071+noise(u*5.)*.018,min(d.x,d.y));
  float pitting=filteredNoise(u*32.);
  float mottled=noise(u*vec2(2.9,3.4));
  t=mix(.72,.90+.10*pitting+.13*mottled,joint);
  col*=mix(vec3(.87,.92,.98),vec3(1.07,1.02,.94),noise(world.xz*.72));
}
else if(kind>46.5&&kind<47.5){
  // Cobalt paving is a fixed dry stone treatment, never the water shader.
  vec2 u=world.xz;
  vec2 blocks=u/vec2(.65,.43);
  blocks.x+=.5*mod(floor(blocks.y),2.);
  vec2 f=fract(blocks),d=min(f,1.-f);
  float joints=smoothstep(.022,.072,min(d.x,d.y));
  float tileTone=noise(floor(blocks)*.711);
  t=mix(.72,.89+.12*tileTone+.11*filteredNoise(u*28.),joints);
  col*=mix(vec3(.87,.95,1.04),vec3(1.04,1.02,.93),noise(u*.69));
}
else if(kind>47.5&&kind<48.5){
  // Dark worn iron, distinct from the stone courses and cobalt paving.
  float mill=filteredNoise(world.xz*38.+vec2(world.y*3.,world.y*21.));
  t=.84+.19*mill;
  col=mix(col,col*vec3(1.08,1.04,.98),.35*noise(world.xz*5.3));
}

else if(kind>48.5&&kind<49.5){
  // Diamond-set slate, palette sampled from the original vestibule.
  vec2 v=vec2(world.x+world.z,world.x-world.z)*2.65;
  vec2 f=fract(v),d=min(f,1.-f);
  float joints=smoothstep(.018,.078,min(d.x,d.y));
  t=mix(.61,.99+.12*hash(floor(v))+.11*filteredNoise(world.xz*22.),joints);
}
else if(kind>49.5&&kind<50.5){
  gl_FragColor=vec4(vcolor,1.);return;
}
