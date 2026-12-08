"""Join Castle wings on a shared x/z mesh. Draw vaulted roofs separately."""
from pathlib import Path
ROOT=Path(__file__).resolve().parent
ROOF_RENDER=""" let castleJoinedRoofBuffer=null;
 function drawCastleJoinedRoof(gl,attr,restore,s){
  if(castleJoinedRoofBuffer?.gl!==gl){
   const a=[],b=gl.createBuffer(),put=(q,n,c,k)=>{for(const i of [0,1,2,0,2,3])a.push(...q[i],...c,k,...n);};
   castleCeilingMesh(s,CENTRAL_FLOOR_RING,put);
   for(const w of CASTLE_WING_PLAN)castleCeilingMesh(s,w.ring,put,w.dx);
   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);
   castleJoinedRoofBuffer={gl,b,count:a.length/10};
  }
  const r=castleJoinedRoofBuffer;linkHomeDrawBuffer(gl,attr,r.b,r.count);restore();
 }
 function viewCastleCeiling(){
  if(castleRoofMode==='cut')return false;
  if(castleRoofMode==='full')return true;
  if(cameraMode==='fps')return true;
  return scene.id===85?castleCellar85.showCeiling(scene,eye):eye.y<2.65&&pitch>-.60;
 }
"""
def apply(s):
    if 'const CASTLE_WING_PLAN=' in s:return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a,s.count(a))
        s=s.replace(a,b,1)
    one('const conn=(()=>{',(ROOT/'castle-joined-shell.js').read_text()+'\nconst conn=(()=>{')
    s=s.replace('segment(a,p);segment(u,b);upperArch(p,u,true);continue;',
        'segment(a,p);segment(u,b);upperArch(p,u,isNorth);continue;',1)
    one('  if(s.type===\'room\'&&s.id===97&&![[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([dx,dz])=>centralHallFloor(s,x+dx,z+dz)))return null;',
        """  if(s.type==='room'&&s.id===97)return castleJoinedFloor(s,x,z,(X,Z)=>castleCentralFixtureAt(s,X,Z),r)?{x,y:0,z}:null;""")
    one('emitCastleCentralHall(s,put);const result=new Float32Array(v);',
        'emitCastleCentralHall(s,put);emitCastleWings(s,put);const result=new Float32Array(v);')
    one(" function cam(x,z,y){if(scene?.type==='room'&&scene.id===47)",
        """ function cam(x,z,y){if(scene?.type==='room'&&scene.id===97)return y<2.61&&!castleJoinedFloor(scene,x,z,(X,Z)=>castleCentralFixtureAt(scene,X,Z),.075);
 if(scene?.type==='room'&&scene.id===47)""")
    one(" function render(gl,program,attr,restore){",ROOF_RENDER+" function render(gl,program,attr,restore){")
    one("  if(scene.id===85&&castleCellar85.showCeiling(scene,eye))drawCastleCellarCeiling(gl,attr,restore,scene);",
        """  if(scene.id===85&&viewCastleCeiling())drawCastleCellarCeiling(gl,attr,restore,scene);
  if(scene.id===97&&viewCastleCeiling())drawCastleJoinedRoof(gl,attr,restore,scene);""")
    one('#fpsControls #link-roof-view{', '#fpsControls #link-roof-view,#fpsControls #castle-roof-view{')
    one('#link-roof-view{position:absolute;', '#link-roof-view,#castle-roof-view{position:absolute;')
    one("  if(shellInside()?.model.id==='link-home')return true;\n  const home=findLinkHome();",
        """  if(shellInside()?.model.id==='link-home'||indoors()&&[85,97].includes(scene.id))return true;
  const home=findLinkHome();""")
    one(' let roofCutaway=false,roofPitch=null;',""" let roofCutaway=false,roofPitch=null,castleRoofMode='auto';
 const castleRoofButton=document.createElement('button');castleRoofButton.id='castle-roof-view';
 castleRoofButton.type='button';castleRoofButton.hidden=true;castleRoofButton.textContent='Roof: Auto';
 $('fpsControls').append(castleRoofButton);
 castleRoofButton.onclick=()=>{
  castleRoofMode=({auto:'cut',cut:'full',full:'auto'})[castleRoofMode];
  dirty=true;refreshLinkRoof();
 };""")
    one(" function refreshLinkRoof(){\n  syncLinkHomeWalkthrough();",
        """ function refreshLinkRoof(){
  syncLinkHomeWalkthrough();
  const inCastle=indoors()&&(scene.id===85||scene.id===97);
  castleRoofButton.hidden=!inCastle||cameraMode==='map';
  if(!inCastle)castleRoofMode='auto';
  castleRoofButton.textContent=({auto:'Roof: Auto',cut:'Roof: Cutaway',full:'Roof: Show'})[castleRoofMode];
  if(scene?.id===97){
   const wing=castleWingAt(scene,walker.x,walker.z);
   sceneBadge.textContent=wing?'Hyrule Castle · '+wing.name:'Hyrule Castle · Central Hall';
  }""")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
