"""Use a hollow starter-house shell and a genuinely recessed back-wall hearth."""
from pathlib import Path
HERE=Path(__file__).resolve().parent
if __package__:
    from .link_home_furnish_patch import apply as refresh_art
else:
    from link_home_furnish_patch import apply as refresh_art

def apply(s):
    s=refresh_art(s)
    if 'linkHomeEmber' not in s:
        old='''if(kind>58.5&&kind<59.5){
 gl_FragColor=vec4(vcolor,1.);return;
}'''
        new='''if(kind>58.5&&kind<59.5){
 float linkHomeEmber=.91+.07*sin(sourceTime*11.6+world.x*33.)+.035*sin(sourceTime*19.1+world.z*21.);
 gl_FragColor=vec4(vcolor*linkHomeEmber,1.);return;
}'''
        assert s.count(old)==1
        s=s.replace(old,new,1)
    if 'linkHomeHollowShell' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:110],s.count(a))
        s=s.replace(a,b,1)
    one('function emitSpriteBuilding(p,ground,put){','function emitSpriteBuilding(p,ground,put,cut=null){')
    a=s.index('  block(L,x-hw,bottom,y+.19,B,F,shade(stone,.92),45);')
    b=s.index('  if(p.id!==\'link-home\')jamb(',a)
    original=s[a:b]
    s=s[:a]+'''  const linkHomeHollowShell=p.id==='link-home';
  if(linkHomeHollowShell){
   const t=.065,skin=wall,base=shade(stone,.92),room={x0,x1,x,back,door:F,y:y+.045};
   const h=linkHomeHearth(room),I=h.inner,wallLow=y+.19,roofBase=y+body;
   if(cut!=='south'){
    for(const [a,b] of [[L,x-hw],[x+hw,R]]){
     block(a,b,bottom,wallLow,F-t,F+t,base,45);
     block(a,b,wallLow-.02,roofBase,F-t,F+t,skin,7);
    }
    block(x-hw,x+hw,bottom,y+.044,F-t,F+t,base,45);
    block(x-hw,x+hw,y+1.43,roofBase,F-t,F+t,skin,7);
   }
   if(cut!=='west'){
    block(L,L+t,bottom,wallLow,B,F,base,45);
    block(L,L+t,wallLow-.02,roofBase,B,F,skin,7);
   }
   if(cut!=='east'){
    block(R-t,R,bottom,wallLow,B,F,base,45);
    block(R-t,R,wallLow-.02,roofBase,B,F,skin,7);
   }
   if(cut!=='north'){
    for(const [a,b] of [[L,h.l],[h.r,R]]){
     block(a,b,bottom,wallLow,B-t,I,base,45);
     block(a,b,wallLow-.02,roofBase,B-t,I,skin,7);
    }
    block(h.l,h.r,h.lintel,roofBase,B-t,I,skin,7);
   }
  }else{
'''+original+'''  }
'''+s[b:]
    one("  if(p.form!=='coven'){\n   for(const a of [(L+x-hw)*.5,(R+x+hw)*.5])",
        "  if(p.form!=='coven'&&(!linkHomeHollowShell||!cut)){\n   for(const a of [(L+x-hw)*.5,(R+x+hw)*.5])")
    a=s.index('  block(x0+.024,x1-.024,roof-.105,roof+.041,back,front,trim,5);')
    b=s.index("  if(p.form==='coven'){",a)
    s=s[:a]+'  if(!linkHomeHollowShell||!cut){\n'+s[a:b]+'  }\n'+s[b:]
    one("  if(p.form==='estate'||p.form==='coven'){\n   const h=roof",
        "  if((p.form==='estate'||p.form==='coven')&&(!linkHomeHollowShell||!cut)){\n   const h=roof")
    one("   if(shellInside()?.model.id==='link-home')drawCottageRoom(gl,attr,restore,home);\n   else drawLinkHomeExterior(gl,attr,restore,home);",
        '''   const cut=linkHomeCutaway(home,walker,eye,shellInside()?.model.id==='link-home',linkHomeDoor.state(now),cameraMode);
   drawLinkHomeExterior(gl,attr,restore,home,cut);''')
    one('home.back-.3],[home.x1+.3,home.y+4','home.back-.66],[home.x1+.3,home.y+4.10')
    one('linkFurnitureGL=null,linkExteriorGL=null;', 'linkFurnitureGL=null,linkExteriorGL=new Map();')
    one(' function drawLinkHomeExterior(gl,attr,restore,p){\n  if(!linkExteriorGL||linkExteriorGL.gl!==gl){',
        ''' function drawLinkHomeExterior(gl,attr,restore,p,cut){
  const key=cut??'full';
  if(linkExteriorGL.get(key)?.gl!==gl){''')
    one('   });\n   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);\n   linkExteriorGL={gl,b,count:v.length/10};\n  }\n  linkHomeDrawBuffer(gl,attr,linkExteriorGL.b,linkExteriorGL.count);restore();',
        '''   },cut);
   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
   linkExteriorGL.set(key,{gl,b,count:v.length/10});
  }
  const shell=linkExteriorGL.get(key);
  linkHomeDrawBuffer(gl,attr,shell.b,shell.count);restore();''')
    one('z>p.back-.43&&z<p.front+.72;', "z>p.back-(p.model.id==='link-home'?.66:.43)&&z<p.front+.72;")
    one("   if(p.model.id==='link-home'&&homeDoor){",
        '''   if(p.model.id==='link-home'){
    const h=linkHomeHearth(p);
    if(z>=h.rear-radius&&z<p.back+.15&&x>h.l-radius&&x<h.r+radius)
     return {...q,reason:'Chimney'};
   }
   if(p.model.id==='link-home'&&homeDoor){''')
    return s

if __name__=='__main__':
    import sys
    path=Path(sys.argv[1]);s=path.read_text();path.write_text(apply(s))
