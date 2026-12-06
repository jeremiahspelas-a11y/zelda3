"""Install piece 02: the Annex and its physical boundaries with the village and Maze."""
from pathlib import Path
from environment.annex import compile_annex

def install_annex(s,out):
 here=Path(__file__).resolve().parent
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:150],s.count(a))
  s=s.replace(a,b,1)
 config=compile_annex(here.parent/'data',out.parent/'world')
 one('const MAZE_MODULE=', 'const ANNEX_MODULE='+config+';\nconst MAZE_MODULE=')
 one(' function areaHeight(s,x,z){',' function areaHeight(s,x,z){\n  if(s.id===41)return annexHeight(x,z);')
 one(' function outdoorStep(p,dx,dz){',(here/'environment/annex.js').read_text()+'\n function outdoorStep(p,dx,dz){')
 one("if(s.type==='area'&&s.id===40){","if(s.type==='area'&&(s.id===40||s.id===41)){")
 one('if(s.id===MAZE_MODULE.id)continue;','if(s.id===MAZE_MODULE.id||s.id===ANNEX_MODULE.id)continue;')
 one('const kit=s.id===MAZE_MODULE.id?environmentKit(s,MAZE_MODULE,v,put,box):null;','const author=s.id===40?MAZE_MODULE:s.id===41?ANNEX_MODULE:null;const kit=author?environmentKit(s,author,v,put,box):null;')
 one('MAZE_MODULE.terraces.forEach(kit.terrace);','author.terraces.forEach(kit.terrace);')
 one('for(const [l,t,r,b,style,doorX] of OUTDOOR_FORMS.houses[s.id]??[]){','annexArchitecture(s,v,put,box);\n   for(const [l,t,r,b,style,doorX] of (s.id===40||s.id===41?[]:OUTDOOR_FORMS.houses[s.id]??[])){')
 one("const mask=s.type==='area'&&s.id===MAZE_MODULE.id&&!MAZE_PIXELS;\n  const image=mask?'a40-material.png':s.base.image;","const mask=s.type==='area'&&(s.id===40||s.id===41)&&!MAZE_PIXELS;\n  const image=mask?'a'+s.id+'-material.png':s.base.image;")
 one("uniform float weather,cloudTime;","uniform float weather,cloudTime,connArea;")
 one("gl.uniform4f(rectLoc,s.ox,s.oz,32,32);","gl.uniform4f(rectLoc,s.ox,s.oz,32,32);gl.uniform1f(gl.getUniformLocation(program,'connArea'),s.type==='area'?s.id:0);")
 one("float gate=(1.-smoothstep", "float matchX=connArea>40.5?23.5:2.75;\n  float gate=(1.-smoothstep")
 one("abs(world.x-connRect.x-2.75)));\n  earth", "abs(world.x-connRect.x-matchX)));\n  earth")
 one("abs(world.x-connRect.x-2.75)));\n  col=mix(col*t,vec3(171.,132.,78.)/255.,seam);", """abs(world.x-connRect.x-matchX)));
  col*=t;
  if(connArea>40.5){
    // At the full north edge use the village's world-space turf, not a dirt stripe pasted on top.
    float meadow=noise(uv*.43),wear=noise(uv*1.8);
    vec3 turf=mix(vec3(.30,.40,.21),vec3(.39,.49,.25),meadow);
    turf*=.87+.23*wear+.12*filteredNoise(uv*9.)+.07*filteredNoise(uv*34.);
    turf=mix(turf,vec3(.36,.35,.22),.17*smoothstep(.54,.82,wear));
    col=mix(col,turf,1.-smoothstep(.02,1.93,world.z-connRect.y));
  }else col=mix(col,vec3(171.,132.,78.)/255.,seam);
  // One shared material at the traversable Maze–Annex edge. Work in world space
  // so the same color grain meets itself from both sides of x=0.
  float ramp=(1.-smoothstep(.025,1.5,abs(world.x)))*(1.-smoothstep(.95,2.22,abs(world.z-61.)));
  vec3 shared=mix(vec3(.53,.44,.31),vec3(.64,.55,.37),noise(uv*.74))*(.92+.19*filteredNoise(uv*22.));
  col=mix(col,shared,ramp);""")
 one("const north=p.id===67;const q=find", """const fitted=s&&(s.id===40||s.id===41)?[...ANNEX_MODULE.buildings,ANNEX_MODULE.mazeBuilding].find(b=>b.id===p.id):null;
  if(fitted){
   const [X,Z]=[s.ox+fitted.door[0],s.oz+fitted.door[1]];
   const q=find(s,X,Z+.42,1.64,v=>Math.abs(v.x-X)<.46&&v.z>Z+.12&&v.z<Z+1.85);
   if(q){doorCache.set('out'+p.id,q);return q;}
  }
  const north=p.id===67;const q=find""")
 one("  section('Navigation',[", "  const mapNote=document.createElement('p');mapNote.textContent='Map build: Village · Maze · South Annex refined. Smithy, Fortune Teller and Lost Woods remain earlier blockouts.';dialog.append(mapNote);\n  section('Navigation',[")
 return s
