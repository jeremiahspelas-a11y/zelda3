  // Narrow vertical Zora sheet: ripples flow down the real face, while
  // its upper apron and lower foam retain the regular surface-wave model.
  if(kind>6.34&&kind<6.42&&abs(normal.y)<.5){
    float ribbons=world.x*16.+sin(world.y*4.+sourceTime*2.2)*.66;
    float fall=world.y*13.+sourceTime*7.6;
    float streak=.52+.25*sin(ribbons)+.15*sin(ribbons*.58+fall);
    float speck=filteredNoise(vec2(world.x*30.,fall*.47));
    col=mix(vcolor*.83,vec3(.48,.69,.77),streak*.69);
    t=.96+.10*speck;
    N=normalize(normal+vec3(.04*cos(ribbons),0.,.02*sin(fall)));
  }
