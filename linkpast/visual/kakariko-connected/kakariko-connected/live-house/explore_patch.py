from pathlib import Path
here=Path(__file__).resolve().parent/'play'

def explore(s):
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:110],s.count(a))
  s=s.replace(a,b,1)
 one(" const display=document.createElement('button');",(here/'explore.js').read_text()+'\n'+(here/'touch.js').read_text()+"\n const display=document.createElement('button');")
 one('<style>#inside,#secret','<style>'+(here/'explore.css').read_text()+(here/'touch.css').read_text()+'</style><style>#inside,#secret')
 one("if(cameraMode==='map'||!dt)return;const has=", "if(!dt)return;conn.syncExplore();if(conn.lookOnly())return;if(cameraMode==='map'||conn.referenceOpen())return;const has=")
 one("if(cameraMode==='map')return;const k=e.key.toLowerCase();","if(cameraMode==='map'||conn.referenceOpen())return;const k=e.key.toLowerCase();")
 one(" function guide(){"," function guide(){clearCameraInput();")
 one("return {render,renderOutdoor,","return {referenceOpen,syncExplore,readyExplore,rollStep,cancelPad,lookOnly:()=>looking,render,renderOutdoor,")
 one("const requestedTrail = new URLSearchParams(location.search).get('trail');","""const requestedPlay = new URLSearchParams(location.search).get('play');
if(requestedPlay!==null&&gl)requestAnimationFrame(()=>conn.readyExplore(requestedPlay));
const requestedTrail = new URLSearchParams(location.search).get('trail');""")
 one("  if(mapLinks){\n   for(const e of m.edges){","""  if(mapMode==='light'&&!indoors()&&!nativeHouse.inside(walker)){
   const p=cameraMode==='fly'?eye:walker,[x,y]=romPixel(p.x,p.z);
   if(x>=0&&y>=0&&x<=m.size&&y<=m.size)element('circle',{id:'world-you',cx:x,cy:y,r:36,fill:'#ffadcf',stroke:'#271d21','stroke-width':14});
  }
  if(mapLinks){
   for(const e of m.edges){""")
 one("  const mapNote=document.createElement('p');","""  if(handset)section('Start exploring',[['Village square',()=>readyExplore('village')],['Lake & Smithy trail',()=>readyExplore('lake')],['Pond to West Woods',()=>readyExplore('woods')],['3D overview',()=>setCameraMode('map')]]);
  const mapNote=document.createElement('p');""")
 one("function setCameraMode(mode){","function setCameraMode(mode,keepWalker=false){")
 one("else if(mode==='fps'){const q=", "else if(mode==='fps'&&!keepWalker){const q=")
 one("if(mode==='third'){pitch=-.31;updateGroundCamera();}", "if(mode==='third'||mode==='fps'&&keepWalker){pitch=mode==='third'?-.31:0;updateGroundCamera();}")
 one("const conn=(()=>{", "let touchActor=null;\nconst conn=(()=>{")
 one("function clearCameraInput(){joy=", "function clearCameraInput(){conn.cancelPad();joy=")
 one("if(x||z)nativeHouse.stopAssist();if(x||z)conn.stopTrail();const houseAssist=", "const rolling=conn.rollStep(now,dt);if(x||z||rolling){nativeHouse.stopAssist();conn.stopTrail();}const houseAssist=")
 one("if(!x&&!z&&!houseAssist&&!(up&&cameraMode==='fly'))", "if(!x&&!z&&!houseAssist&&!rolling&&!(up&&cameraMode==='fly'))")
 one("const m=houseAssist||cameraMotion(x,z,yaw,dt,speed);", "const m=rolling||houseAssist||cameraMotion(x,z,yaw,dt,speed);")
 one("const speed=cameraMode==='fly'?", "const press=document.body.classList.contains('oot-touch')?Math.hypot(joy.x,joy.z):0;const speed=cameraMode==='fly'?")
 one("(fastMode||has('shift')?4.4:2.6);const rolling", "(fastMode||has('shift')||press>.84?4.4:2.6);const rolling")
 return s
