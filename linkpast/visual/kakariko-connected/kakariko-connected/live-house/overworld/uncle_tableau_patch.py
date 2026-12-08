"""Place both animated characters without starting the opening sequence."""
from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'const uncleRoom104=' in s:return s
    def one(a,b):
        nonlocal s
        if s.count(a)!=1:raise ValueError((s.count(a),a[:130]))
        s=s.replace(a,b,1)
    def both(a,b):
        nonlocal s
        if s.count(a)!=2:raise ValueError((s.count(a),a))
        s=s.replace(a,b)
    both("||place==='home-play');","||place==='home-play'||place==='home-stage');")
    one(" if(launch.start==='home-play')html.dataset.romHouse='1';",
        " if(launch.start==='home-play'||launch.start==='home-stage')html.dataset.romHouse='1';")
    one(" const directHouse=launchPolicy.start==='home-play';",
        """ const tableauRoute=launchPolicy.start==='home-stage';
 const directHouse=tableauRoute||launchPolicy.start==='home-play';""")
    one("const conn=(()=>{",(HERE/'uncle_tableau.js').read_text().strip()+"\n\nconst conn=(()=>{")
    one("html[data-rom-house] #exitCamera{display:none!important}", """html[data-rom-house] #exitCamera{display:none!important}
#uncle-tableau{position:fixed;z-index:42;bottom:max(16px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(94vw,500px);padding:.65rem;border:1px solid #96855f;border-radius:12px;background:#1d2a23ee;color:#fff1ce;text-align:center;font:14px system-ui}
#uncle-tableau[hidden]{display:none}
#uncle-tableau p{margin:.14rem 0 .42rem}
#uncle-tableau button{min-height:44px;margin:.13rem;padding:.25rem .75rem}
html[data-rom-boot="loading"] #uncle-tableau,html[data-rom-boot="failed"] #uncle-tableau{display:none!important}""")
    one(" let houseFrameDrawn=false;", """ let tableau=null,tableauCard=null,uncleActor=null,unclePending=null,uncleSpot=null,uncleDrawn=false;
 function loadHouseUncle(room,gl,program,attr,restore){
  if(uncleActor||unclePending)return;
  uncleSpot=linkHomeUncleSpot(room,linkHomePlan(room));
  if(!uncleSpot){if(tableau)window.romWorldFinish?.(false);return;}
  unclePending=import('./uncle-equipment/uncle_actor.js?stage=1')
   .then(m=>m.importUncle(gl,program,attr,restore))
   .then(a=>{uncleActor=a;dirty=true;})
   .catch(e=>{console.error('Uncle could not load',e);if(tableau)window.romWorldFinish?.(false);});
 }
 function setupTableau(room,layout){
  openingRoom=room;openingLayout=layout;tableau={view:'wide'};openingPose=sleepingLinkPose(layout,0);
  document.body.classList.add('link-opening-active');
  const panel=document.createElement('section');panel.id='uncle-tableau';panel.setAttribute('aria-label','Link’s house opening setup');
  const p=document.createElement('p');p.textContent='Link’s house · before the story begins';panel.append(p);
  for(const [mode,name] of [['wide','Room'],['link','Sleeping Link'],['uncle','Uncle'],['play','Start playing']]){
   const b=document.createElement('button');b.type='button';b.textContent=name;
   b.onclick=()=>{
    if(mode!=='play'){tableau.view=mode;dirty=true;return;}
    tableau=null;openingPose=null;panel.hidden=true;document.body.classList.remove('link-opening-active');
    updateGroundCamera();clearCameraInput();dirty=true;refresh();
   };
   panel.append(b);
  }
  document.body.append(panel);tableauCard=panel;
 }
 function tableauTick(t){
  if(!tableau)return false;
  const plan=linkHomePlan(openingRoom),spot=uncleSpot??linkHomeUncleSpot(openingRoom,plan);
  openingPose=sleepingLinkPose(openingLayout,t);
  const look=linkTableauCamera(openingLayout,plan,spot,tableau.view);
  eye=look.eye;const [x,y,z]=look.target,dx=eye.x-x,dz=eye.z-z;
  yaw=Math.atan2(dx,dz);pitch=Math.atan2(y-eye.y,Math.hypot(dx,dz));roofPitch=null;
  return true;
 }
 let houseFrameDrawn=false;""")
    one("  if(linkHomeStudio&&readyAtlases.has('link-home-floorboards.png'))window.romWorldFinish?.(true);",
        """  if(tableau&&(!openingFrameDrawn||!uncleDrawn))return;
  if(linkHomeStudio&&readyAtlases.has('link-home-floorboards.png'))window.romWorldFinish?.(true);""")
    one(" function updateLinkOpening(t){"," function updateLinkOpening(t){\n  if(tableauTick(t))return true;")
    one("   if(start==='home-play'){","   if(start==='home-play'||start==='home-stage'){")
    one("    warmLinkHome();return;\n   }\n   if(start==='prologue')",
        """    warmLinkHome();if(tableauRoute)setupTableau(home,layout);return;
   }
   if(start==='prologue')""")
    one("   if(directHouse&&shellInside()?.model.id==='link-home')houseFrameDrawn=true;",
        """   if(directHouse&&shellInside()?.model.id==='link-home'){
    houseFrameDrawn=true;
    loadHouseUncle(home,gl,program,attr,restore);
    if(uncleActor){uncleActor.draw(now*.001,uncleSpot);uncleDrawn=true;}
   }""")
    one("lookOnly:()=>looking||!!homeOpening?.active,openingActive:()=>!!homeOpening?.active,",
        "lookOnly:()=>looking||!!tableau||!!homeOpening?.active,openingActive:()=>!!tableau||!!homeOpening?.active,tableau:()=>tableau?.view??null,")
    one("roofDrawPitch:p=>cameraMode==='third'?(roofPitch??p):p","roofDrawPitch:p=>cameraMode==='third'&&!tableau?(roofPitch??p):p")
    one("  if(pose)conn.openingReveal();else conn.houseReveal();", "  if(pose&&!conn.tableau())conn.openingReveal();else conn.houseReveal();")
    one("f=1/Math.tan(Math.PI/6);uni('right',b.right);",
        "f=1/Math.tan(conn.tableau()==='wide'?Math.PI/4.2:Math.PI/6);uni('right',b.right);")
    one("  const trunk=.272+.035*pose.prop+.015*Math.sin(Math.PI*V)+pose.breath;",
        "  const trunk=(pose.sleepEyes?.238:.272)+.035*pose.prop+.015*Math.sin(Math.PI*V)+pose.breath;")
    one("young/actor.js?motion=3","young/actor.js?motion=4")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))

def apply_actor(s):
    if 'closedStoryEyes' in s:return s
    def one(a,b):
        nonlocal s
        if s.count(a)!=1:raise ValueError((s.count(a),a))
        s=s.replace(a,b,1)
    one(' let total=0, tri=0, min=Infinity,max=-Infinity;',
        """ // Source Ocarina closed-eye frame, only selected by the sleeping scene.
 const blinkNumber=source.parser.json.textures.findIndex(t=>t.name?.includes('gLinkChildEyesClosedTex'));
 const closedStoryEyes=blinkNumber>=0?region(await source.parser.getDependency('texture',blinkNumber)):null;
 let total=0, tri=0, min=Infinity,max=-Infinity;""")
    one("count,start,gear:/^f3dlite_material",
        "count,start,storyEye:/^f3dlite_material[._]02[03]$/.test(m.name),gear:/^f3dlite_material")
    one('gl.bindTexture(gl.TEXTURE_2D,a.map);gl.uniform1f(use,a.map?1:0);gl.uniform1f(cut,a.a);',
        'const show=storyPose?.sleepEyes&&a.storyEye&&closedStoryEyes?closedStoryEyes:a.map;\n    gl.bindTexture(gl.TEXTURE_2D,show);gl.uniform1f(use,show?1:0);gl.uniform1f(cut,a.a);')
    return s
