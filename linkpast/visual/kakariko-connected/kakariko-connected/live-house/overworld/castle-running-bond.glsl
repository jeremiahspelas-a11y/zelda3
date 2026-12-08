// Continuous opaque coursed ashlar. The joint lies below the bevel visually;
// the underlying continuous geometry is unchanged. No cutout or alpha mask.
if(kind>64.5&&kind<66.5){
 bool vault=kind>65.5;
 vec2 p=vault?world.xz:vec2(abs(N.x)>abs(N.z)?world.z:world.x,world.y);
 vec2 cell=p/vec2(vault?.69:.63,vault?.365:.252);
 float row=floor(cell.y);
 cell.x+=.5*mod(row,2.);
 float stoneId=hash(floor(cell));
 vec2 local=fract(cell);
 vec2 metric=min(local,1.-local)*vec2(vault?.69:.63,vault?.365:.252);
 // Millimetre-scale edge weathering, coherent along each joint and corner.
 float edge=min(metric.x,metric.y)+(noise(p*12.0+3.)-.5)*.014;
 float aa=clamp(footprint(p),.002,.048);
 float stone=smoothstep(.010-aa*.32,.020+aa*.58,edge);
 float shoulder=1.-smoothstep(.016,.049+aa*.40,edge);
 float grain=filteredNoise(p*47.);
 float pit=smoothstep(.62,.85,filteredNoise(p*31.0+vec2(3.5,8.5)));
 float broad=noise(p*vec2(6.8,11.4));
 float fleck=filteredNoise(p*vec2(19.,55.));
 float chip=smoothstep(.58,.82,noise(p*18.))*shoulder*.10;
 // Bright upper/left bevel, subdued bottom/right shadow. Broad mineral
 // mottling and individual block tint survive a distant phone-sized view.
 float slope=(metric.x<metric.y?(local.x<.5?.20:-.16):(local.y<.5?-.12:.30));
 slope*=1.-smoothstep(.008,.048+aa*.38,edge);
 float base=.82+.27*stoneId+.14*broad+.12*(grain-.5)+.09*(fleck-.5)-.15*pit-chip;
 vec3 mineral=mix(vec3(.89,.93,1.04),vec3(1.10,1.05,.93),stoneId);
 vec3 bedding=col*.61+vec3(.079,.076,.071);
 bedding*=.86+.24*grain+.07*broad;
 vec3 face=col*mineral*(base+slope*stone);
 if(!vault){
  float damp=(1.-smoothstep(.03,.70,world.y))*(.55+.4*noise(p*vec2(3.,1.6)));
  face=mix(face,face*vec3(.83,.92,.94),damp);
 }
 col=mix(bedding,face,stone);
 t=1.;
 surfaceGloss=mix(.012,.037,stone);
}
else
