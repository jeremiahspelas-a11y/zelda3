"""Open automatically in a local overhead 3D cutaway."""
from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'function overheadOpeningFrame(' in s:return s
    def one(a,b):
        nonlocal s
        if s.count(a)!=1:raise ValueError((s.count(a),a[:140]))
        s=s.replace(a,b,1)

    one("function linkHomeFurniture(p){","function linkHomeFurniture(p,overhead=false){")
    one("   const courses=Math.ceil((ceilingFloor-sill)/.133);","   if(!overhead){\n   const courses=Math.ceil((ceilingFloor-sill)/.133);")
    one("   quad(A,D,C,B,shade(brick,.94),0);","   quad(A,D,C,B,shade(brick,.94),0);\n   }")
    one("   const startY=lintel+.032,stemL=","   if(!overhead){\n   const startY=lintel+.032,stemL=")
    one("stemFront-.080]])block(a,b,n,f,capY-.015,top,stone,0,.019);","stemFront-.080]])block(a,b,n,f,capY-.015,top,stone,0,.019);\n   }")
    one("   drawLinkHomeFurnishings(gl,attr,restore,home);","   drawLinkHomeFurnishings(gl,attr,restore,home,openingOverhead());")
    one("linkFurnitureGL=null,linkExteriorGL","linkFurnitureGL=new Map(),linkExteriorGL")
    one(""" function drawLinkHomeFurnishings(gl,attr,restore,p){
  if(!linkFurnitureGL||linkFurnitureGL.gl!==gl){
   const {v}=linkHomeFurniture(p),b=gl.createBuffer();""",
        """ function drawLinkHomeFurnishings(gl,attr,restore,p,overhead){
  if(linkFurnitureGL.get(overhead)?.gl!==gl){
   const {v}=linkHomeFurniture(p,overhead),b=gl.createBuffer();""")
    one("""   linkFurnitureGL={gl,b,count:v.length/10};
  }
  linkHomeDrawBuffer(gl,attr,linkFurnitureGL.b,linkFurnitureGL.count);restore();""",
        """   linkFurnitureGL.set(overhead,{gl,b,count:v.length/10});
  }
  const q=linkFurnitureGL.get(overhead);
  linkHomeDrawBuffer(gl,attr,q.b,q.count);restore();""")
    one("const conn=(()=>{",(HERE/'overhead-opening.js').read_text().strip()+"\n\nconst conn=(()=>{")
    one("   if(cut!=='south'){\n    for(const [a,b] of [[L,x-hw],[x+hw,R]]){",
        """   if(cut==='opening'){
    for(const [a,b] of [[L,x-hw],[x+hw,R]])block(a,b,bottom,y+.34,F-t,F+t,base,45);
   }else if(cut!=='south'){
    for(const [a,b] of [[L,x-hw],[x+hw,R]]){""")
    one("const h=linkHomeHearth(room),I=h.inner,wallLow=y+.19,roofBase=y+body;",
        "const h=linkHomeHearth(room),I=h.inner,wallLow=y+.19,roofBase=y+(cut==='opening'?.59:body);")
    one("    block(h.l,h.r,h.lintel,roofBase,B-t,I,skin,7);",
        "    if(cut!=='opening')block(h.l,h.r,h.lintel,roofBase,B-t,I,skin,7);")
    one("   const cut=linkHomeRoofCut(home,walker,eye,shellInside()?.model.id==='link-home',",
        "   const cut=openingOverhead()?'opening':linkHomeRoofCut(home,walker,eye,shellInside()?.model.id==='link-home',")
    one("   emitSpriteBuilding(p.model,wideLight.height,(q,n,c,k)=>{\n    for",
        """   emitSpriteBuilding(p.model,wideLight.height,(q,n,c,k)=>{
    if(k===61)return; // Remove the exposed rafter meshes, retain the roof shell and boards.
    for""")
    one("   if(action==='begin'){stormStart=now;stormCue('start');}",
        "   if(action==='begin')return; // Beginning is triggered by the first fully drawn room frame.")
    one("  openingRevealed=true;window.romWorldFinish?.(true);",
        """  openingRevealed=true;
  const now=performance.now();
  stormStart=now;
  homeOpening.advance(now);
  updateLinkOpening(now); // Populate the first Zelda frame before uncovering the canvas.
  window.romWorldFinish?.(true);""")
    one("  if(stage==='begin')label='Begin';","  if(stage==='begin')label='';")
    one(" function stormAudioState(){",
        """ function openingOverhead(){return !!(storyRoute&&openingRoom&&homeOpening?.active);}
 function stormAudioState(){""")
    one("    stormAudioState,storyWide:","    stormAudioState,openingOverhead:()=>openingOverhead()?openingRoom:null,storyWide:")
    one("const now=performance.now();if(conn.openingUpdate(now))dirty=true;const clock=now*.001,",
        "const now=performance.now();if(conn.openingUpdate(now))dirty=true;const openingRoomView=conn.openingOverhead(),clock=now*.001,")
    one("if(!cottageCutaway&&sm&&shadowsOn&&shadowKey!==key)","if(!openingRoomView&&!cottageCutaway&&sm&&shadowsOn&&shadowKey!==key)")
    one("if(cameraMode==='map'){cv.style.background='';gl.clearColor(.075,.115,.10,1);}",
        """if(openingRoomView){cv.style.background='';gl.clearColor(.018,.023,.034,1);}
else if(cameraMode==='map'){cv.style.background='';gl.clearColor(.075,.115,.10,1);}""")
    one("if(!conn.indoors()&&!cottageCutaway&&!walker.tunnel)drawSky",
        "if(openingRoomView){}else if(!conn.indoors()&&!cottageCutaway&&!walker.tunnel)drawSky")
    one(" let staticView;\n gl.uniform1f(gl.getUniformLocation(p,'perspective'),cameraMode==='map'?0:1);if(cameraMode==='map'){",
        """ let staticView,halfX=hx,halfY=hy;
 gl.uniform1f(gl.getUniformLocation(p,'perspective'),cameraMode==='map'||openingRoomView?0:1);
 if(openingRoomView){
  const o=overheadOpeningFrame(openingRoomView,Math.max(.3,aspect));
  halfX=o.halfX;halfY=o.halfY;
  uni('right',o.b.right);uni('up',o.b.up);uni('forward',o.b.back);uni('viewDir',o.b.back);uni('target',o.origin);
  staticView=worldView(o.origin,o.b,halfX,halfY,false,worldFar);
 }else if(cameraMode==='map'){""")
    one("gl.uniform2f(gl.getUniformLocation(p,'halfSize'),hx,hy);conn.bindAtlasOverlay(gl,p,!cottageCutaway",
        "gl.uniform2f(gl.getUniformLocation(p,'halfSize'),halfX,halfY);conn.bindAtlasOverlay(gl,p,!openingRoomView&&!cottageCutaway")
    one(" drawVisible(frame);if(!interior)conn.renderOutdoor",
        " if(!openingRoomView)drawVisible(frame);if(!interior)conn.renderOutdoor")
    # Exceptions from the gameplay bootstrap should surface a retry state
    # instead of holding an empty canvas until the watchdog expires.
    one(" window.romWorldFinish=ok=>{clearTimeout(timer);html.dataset.romBoot=ok?'ready':'failed';};",
        """ window.romWorldFinish=ok=>{clearTimeout(timer);html.dataset.romBoot=ok?'ready':'failed';};
 if(launch.start==='prologue')window.addEventListener('error',e=>{
  if(e.error&&html.dataset.romBoot==='loading')window.romWorldFinish(false);
 });""")
    one("if(!gl&&requestedPlay==='light-world')window.romWorldFinish?.(false);",
        """if(!gl&&requestedPlay==='light-world'){
 const failure=document.querySelector('#rom-world-loading .retry');
 if(failure?.firstChild)failure.firstChild.textContent='This browser couldn’t start 3D graphics. Open the game in Chrome and ';
 window.romWorldFinish?.(false);
}""")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
