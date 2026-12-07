"""Install the existing modular cottage door and lit native room 260 floor."""
from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'function makeLinkHomeDoor(' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:100],s.count(a))
        s=s.replace(a,b,1)
    one('function makeCottageShells(buildings,native,ground){',
        (HERE/'link_house_door.js').read_text()+'\nfunction makeCottageShells(buildings,native,ground,homeDoor=null,now=()=>performance.now()){')
    one("   if(isInside){\n    if(x<p.x0",'''   if(p.model.id==='link-home'&&homeDoor){
    if(clearDoor&&(q.z-p.door)*(z-p.door)<=0&&!homeDoor.passable(now()))
     return {...q,reason:'Door closed'};
    if(isInside&&linkHomeFloorBlocked(p,x,z,radius))return {...q,reason:'Furniture'};
   }
   if(isInside){
    if(x<p.x0''')
    one("   block(x-hw,x+hw,y+1.58,y+body,B,F,skin,m);",
        "   block(x-hw,x+hw,y+(p.id==='link-home'?1.43:1.58),y+body,B,F,skin,m);")
    one("  jamb(F,y+.025,hw,1.46,trim,dark);\n  if(p.form==='plank'||p.form==='estate'){",'''  if(p.id!=='link-home')jamb(F,y+.025,hw,1.46,trim,dark);
  if(p.id!=='link-home'&&(p.form==='plank'||p.form==='estate')){''')
    one(' let cottageShells=null;',''' const linkHomeDoor=makeLinkHomeDoor();
 let cottageShells=null,linkHomeStudio=null,linkHomeLoad=null,linkHomeLoadError=false;
 function warmLinkHome(){
  if(linkHomeLoad)return;
  linkHomeLoad=Promise.all(['studio.json','door-geometry.json'].map(url=>
   fetch('./asset-studio/'+url).then(r=>{if(!r.ok)throw Error('Cottage door could not load');return r.json();})
  )).then(([catalog,geometry])=>{
   linkHomeStudio={h:catalog.door.hinge,m:geometry.trial};
   linkHomeLoadError=false;dirty=true;refresh();
  }).catch(()=>{linkHomeLoadError=true;linkHomeLoad=null;dirty=true;refresh();});
 }
 function findLinkHome(){return exteriorCottages()?.limits.find(p=>p.model.id==='link-home');}
 function linkHomeDoorAction(){
  if(scene||walker.drop||walker.tunnel)return null;
  const p=findLinkHome();if(!p)return null;
  const dx=walker.x-p.x,dz=walker.z-p.door;
  if(Math.abs(dx)>.8||dz<-.56||dz>1.39)return null;
  if(!linkHomeStudio)return {label:linkHomeLoadError?'Retry loading door':'Loading cottage door…',call:()=>{warmLinkHome();return false;}};
  if(linkHomeDoor.moving(performance.now()))return null;
  if(linkHomeDoor.target()&&Math.abs(dz)<.23)return null; // Never close through Link.
  return {label:linkHomeDoor.target()?'Close door':'Open door',call:()=>{
   linkHomeDoor.toggle(performance.now());dirty=true;refresh();return true;
  }};
 }''')
    one('makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,wideLight.height);',
        'makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,wideLight.height,linkHomeDoor);')
    one("  if(!scene&&nativeHouse.inside(walker)){\n   if(!nativeHouse.opened()",
        "  const cottageAction=linkHomeDoorAction();if(cottageAction)return cottageAction;\n  if(!scene&&nativeHouse.inside(walker)){\n   if(!nativeHouse.opened()")
    one(' const cottageBuffers=new Map();',''' let linkHomeGL=null,linkFloorGL=null;
 function linkHomeDrawBuffer(gl,attr,buffer,count){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [loc,off,size] of attr)if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);}
  gl.drawArrays(gl.TRIANGLES,0,count);
 }
 function drawLinkHomeDoor(gl,attr,restore,p){
  if(!linkHomeStudio)return;
  const {m,h}=linkHomeStudio;
  if(!linkHomeGL||linkHomeGL.gl!==gl){
   const a=gl.createBuffer(),b=gl.createBuffer(),fixed=new Float32Array(m.movingStart/3*10);
   linkHomeDoorMesh(p,m,h,0,fixed,0,m.movingStart);
   gl.bindBuffer(gl.ARRAY_BUFFER,a);gl.bufferData(gl.ARRAY_BUFFER,fixed,gl.STATIC_DRAW);
   linkHomeGL={gl,a,b,leaf:new Float32Array((m.p.length-m.movingStart)/3*10),angle:-1};
  }
  const t=performance.now(),angle=linkHomeDoor.state(t),q=linkHomeGL;
  if(angle!==q.angle){
   linkHomeDoorMesh(p,m,h,angle,q.leaf,m.movingStart,m.p.length);
   gl.bindBuffer(gl.ARRAY_BUFFER,q.b);gl.bufferData(gl.ARRAY_BUFFER,q.leaf,gl.DYNAMIC_DRAW);q.angle=angle;
   if(linkHomeDoor.moving(t))dirty=true;
   else refresh();
  }
  linkHomeDrawBuffer(gl,attr,q.a,m.movingStart/3);
  linkHomeDrawBuffer(gl,attr,q.b,q.leaf.length/10);restore();
 }
 function drawLinkHomeFloor(gl,program,attr,restore,p){
  if(!linkFloorGL||linkFloorGL.gl!==gl){
   const mesh=linkHomeFloor(p),buf=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,mesh.v,gl.STATIC_DRAW);
   linkFloorGL={gl,buf,...mesh};
  }
  const q=linkFloorGL,tex=ensureAreaTexture(gl,q.image,false,true);
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.uniform1i(gl.getUniformLocation(program,'connSampler'),5);
  gl.uniform4f(gl.getUniformLocation(program,'connRect'),...q.rect);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1f(gl.getUniformLocation(program,'shadowEnabled'),0);
  linkHomeDrawBuffer(gl,attr,q.buf,q.v.length/10);restore();
 }
 const cottageBuffers=new Map();''')
    one("  for(const a of mesh.slices)if(a.side!==skip)gl.drawArrays(gl.TRIANGLES,a.start,a.count);",
        "  for(const a of mesh.slices)if(a.side!==skip&&(key!=='link-home'||a.side!=='floor'))gl.drawArrays(gl.TRIANGLES,a.start,a.count);")
    one('  if(shell){drawCottageRoom(gl,attr,restore,shell);return true;}',
        '  if(shell){drawCottageRoom(gl,attr,restore,shell);if(shell.model.id===\'link-home\'){drawLinkHomeFloor(gl,program,attr,restore,shell);drawLinkHomeDoor(gl,attr,restore,shell);}return true;}')
    one('  const debugBaseline=cullMode===\'baseline\';\n  drawWideLight',
        '''  const home=findLinkHome();
  if(home&&Math.hypot(walker.x-home.x,walker.z-home.door)<22){
   if(!linkHomeLoad&&!linkHomeLoadError)warmLinkHome();
   ensureAreaTexture(gl,'r260-link-home.png',false,true);
  }
  const debugBaseline=cullMode==='baseline';
  drawWideLight''')
    one('  if(now-cullStatAt>=220){',
        '''  if(home&&worldBoxVisible([[home.x-1.2,home.y-.1,home.door-1.3],[home.x+1.2,home.y+2.3,home.door+.3]],view)){
   drawLinkHomeDoor(gl,attr,restore,home);
  }
  if(now-cullStatAt>=220){''')
    one('vec4 spriteTint=vec4(0.);','''// Link's House interior is the lit original room plate, without 3D shadows.
if(kind>57.5&&kind<58.5){
 gl_FragColor=vec4(texture2D(connSampler,(world.xz-connRect.xy)/connRect.zw).rgb,1.);return;
}
vec4 spriteTint=vec4(0.);''')
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);s=p.read_text();p.write_text(apply(s))
