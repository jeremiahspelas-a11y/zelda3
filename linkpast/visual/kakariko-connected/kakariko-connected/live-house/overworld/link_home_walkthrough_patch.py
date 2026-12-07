"""Mobile-ready, actor-anchored inspection of the same playable cottage."""
from pathlib import Path

UI = """
 const houseWalkButton=document.createElement('button');
 houseWalkButton.id='link-home-walkthrough';houseWalkButton.type='button';houseWalkButton.hidden=true;
 houseWalkButton.textContent='First person';
 $('fpsControls').append(houseWalkButton);
 houseWalkButton.onclick=()=>{
  if(!canInspectLinkHome())return;
  setCameraMode(cameraMode==='fps'?'third':'fps',true);
  refresh();
 };
 function canInspectLinkHome(){
  if(cameraMode!=='third'&&cameraMode!=='fps')return false;
  if(shellInside()?.model.id==='link-home')return true;
  const home=findLinkHome();
  return !!home&&Math.abs(walker.x-home.x)<1.75&&walker.z>=home.door-.06&&walker.z<home.front+2.35;
 }
 function syncLinkHomeWalkthrough(){
  houseWalkButton.hidden=!canInspectLinkHome();
  const first=cameraMode==='fps',label=first?'Third person':'First person';
  if(houseWalkButton.textContent!==label)houseWalkButton.textContent=label;
  houseWalkButton.setAttribute('aria-pressed',String(first));
  houseWalkButton.setAttribute('aria-label',first?'Switch to third person without moving Link':'Switch to first person without moving Link');
 }
"""
CSS = """<style>
#link-home-walkthrough{position:absolute;z-index:18;pointer-events:auto;top:calc(100px + env(safe-area-inset-top));left:12px;padding:6px 12px;min-height:44px;background:#23392c;color:#fff2ce;border:1px solid #b3b983;border-radius:7px;touch-action:manipulation}
#link-home-walkthrough[hidden]{display:none!important}
#fpsControls #link-roof-view{top:calc(150px + env(safe-area-inset-top))}
</style>"""

def apply(s):
    if 'function canInspectLinkHome()' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:100],s.count(a))
        s=s.replace(a,b,1)
    one('</title>', '</title>'+CSS)
    one(' function refreshLinkRoof(){','\n'+UI+' function refreshLinkRoof(){\n  syncLinkHomeWalkthrough();')
    one('  roofButton.hidden=!visible;','  roofButton.hidden=!visible||cameraMode!==\'third\';')
    one(" const cut=linkHomeRoofCut(home,walker,eye,shellInside()?.model.id==='link-home',linkHomeDoor.state(now),cameraMode,roofCutaway);",
        " const cut=linkHomeRoofCut(home,walker,eye,shellInside()?.model.id==='link-home',linkHomeDoor.state(now),cameraMode,roofCutaway&&cameraMode==='third');")
    one("     if(w.canStand(c.x,z,.145)&&set(null,{x:c.x,z,y:w.height(c.x,z)},0))return;",
        """     if(w.canStand(c.x,z,.145)&&set(null,{x:c.x,z,y:w.height(c.x,z)},0)){
      if(c.model.id==='link-home'&&query.get('view')==='first-person'){
       setCameraMode('fps',true);
       refresh();
      }
      return;
     }""")
    return s

if __name__=='__main__':
    import sys
    path=Path(sys.argv[1])
    path.write_text(apply(path.read_text()))
