"""Complete the visible Link's House shell with an underside and roof view."""
from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'function buildLinkHomeRoof(' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:110],s.count(a))
        s=s.replace(a,b,1)
    one('function emitSpriteBuilding(p,ground,put,cut=null){',
        (HERE/'link_home_roof.js').read_text()+'\nfunction emitSpriteBuilding(p,ground,put,cut=null){')
    one('  if(!linkHomeHollowShell||!cut){\n  block(x0+.024,x1-.024,roof-.105,roof+.041,back,front,trim,5);',
        '''  if(linkHomeHollowShell&&!cut)buildLinkHomeRoof({x0,x1,x,back,door:F,y:y+.045},front,roof,c,face,block);
  if(!linkHomeHollowShell){
  block(x0+.024,x1-.024,roof-.105,roof+.041,back,front,trim,5);''')
    one("   const cut=linkHomeCutaway(home,walker,eye,shellInside()?.model.id==='link-home',linkHomeDoor.state(now),cameraMode);",
        """   const cut=cameraMode==='fps'&&shellInside()?.model.id==='link-home'?null:
    linkHomeCutaway(home,walker,eye,shellInside()?.model.id==='link-home',linkHomeDoor.state(now),cameraMode);""")
    one(' const linkHomeDoor=makeLinkHomeDoor();',''' let roofView=null;
 const roofButton=document.createElement('button');roofButton.id='link-roof-view';
 roofButton.type='button';roofButton.hidden=true;roofButton.textContent='Roof view';
 $('fpsControls').append(roofButton);
 function leaveRoofView(){
  const saved=roofView;roofView=null;
  if(!saved||cameraMode!=='fps')return;
  setCameraMode(saved.mode,true);
  yaw=saved.yaw;pitch=saved.pitch;updateGroundCamera();dirty=true;
 }
 roofButton.onclick=()=>{
  if(shellInside()?.model.id!=='link-home')return;
  if(roofView)leaveRoofView();
  else{
   roofView={mode:cameraMode==='fps'?'third':cameraMode,yaw,pitch:cameraMode==='fps'?activeFollow().pitch:pitch};
   setCameraMode('fps',true);
   pitch=.83;updateGroundCamera();dirty=true;
  }
  refresh();
 };
 function refreshLinkRoof(){
  const visible=shellInside()?.model.id==='link-home';
  if(roofView&&(!visible||cameraMode!=='fps'))leaveRoofView();
  roofButton.hidden=!visible;
  const label=roofView?'Back to cutaway':'Roof view';
  if(roofButton.textContent!==label)roofButton.textContent=label;
  roofButton.setAttribute('aria-pressed',roofView?'true':'false');
 }
 const linkHomeDoor=makeLinkHomeDoor();''')
    one('if(kind>58.5&&kind<59.5){','''if(kind>59.5&&kind<60.5){
 // A little warm bounce for wood that never receives direct daylight.
 vec2 board=world.xz*vec2(5.,23.);
 float grain=filteredNoise(board+vec2(0.,world.y*1.9));
 float pores=filteredNoise(board*1.9);
 float seams=.045*smoothstep(.42,.49,abs(fract(world.z*7.5)-.5));
 vec3 bounce=vec3(.99,.87,.72);
 gl_FragColor=vec4(vcolor*bounce*(.73+.20*grain+.09*pores-seams),1.);return;
}
if(kind>58.5&&kind<59.5){''')
    one(' function refresh(){if(!worldReady)return;',' function refresh(){if(!worldReady)return;\n refreshLinkRoof();')
    one("     $('cameraHint').textContent='Walk back through the door to go outside';",
        """     $('cameraHint').textContent=roofView?'Drag to look around · Back to cutaway to return':
      shell.model.id==='link-home'?'Roof view looks up · walk through the door to leave':'Walk back through the door to go outside';""")
    one('</style><style>*{box-sizing:border-box}', '''#link-roof-view{position:absolute;z-index:18;pointer-events:auto;top:calc(100px + env(safe-area-inset-top));left:12px;padding:6px 12px;min-height:43px;background:#23392c;color:#fff2ce;border:1px solid #b3b983;border-radius:7px}#link-roof-view[hidden]{display:none!important}
</style><style>*{box-sizing:border-box}''')
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
