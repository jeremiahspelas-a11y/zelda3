"""Default to normal in-house play with no gameplay sprite mode."""
from pathlib import Path
import re

def apply(s):
    if 'const directHouse=launchPolicy.start' in s:
        return s
    def one(a,b):
        nonlocal s
        if s.count(a)!=1:
            raise ValueError((s.count(a),a[:120]))
        s=s.replace(a,b,1)
    s,n=re.subn(r"play==='world-atlas'\?'world-atlas':'prologue'", "play==='world-atlas'?'world-atlas':'home-play'",s)
    assert n==2
    s,n=re.subn(r"place==='world-atlas'\|\|place==='prologue'", "place==='world-atlas'||place==='prologue'||place==='home-play'",s)
    assert n==2
    one(" if(launch.start==='prologue')html.dataset.romOpening='1';",
        """ if(launch.start==='prologue')html.dataset.romOpening='1';
 if(launch.start==='home-play')html.dataset.romHouse='1';""")
    one('#rom-world-loading a{color:#ffdf88}', '''#rom-world-loading a{color:#ffdf88}
html[data-rom-house][data-rom-boot="loading"] #rom-world-loading .wait{display:none}
html[data-rom-house][data-rom-boot="loading"] #rom-world-loading .story-wait{display:block}
html[data-rom-house] #exitCamera{display:none!important}''')
    one(" const stitchedAtlas=romWorldLaunch(new URLSearchParams(location.search)).whole;",
        """ const launchPolicy=romWorldLaunch(new URLSearchParams(location.search));
 const directHouse=launchPolicy.start==='home-play';
 const stitchedAtlas=launchPolicy.whole&&!directHouse;""")
    one(" let atlasOn=overlayQuery==='1'||(overlayQuery===null&&stitchedAtlas), autoTerrain=overlayQuery!=='0'&&!atlasOn;",
        """ let atlasOn=!directHouse&&(overlayQuery==='1'||(overlayQuery===null&&stitchedAtlas)),
     autoTerrain=!directHouse&&overlayQuery!=='0'&&!atlasOn;""")
    one(" phoneButtons.append(travelToggle,miniToggle,tilesToggle,worldToggle);",
        """ if(directHouse)phoneButtons.append(travelToggle);
 else phoneButtons.append(travelToggle,miniToggle,tilesToggle,worldToggle);""")
    one(" const miniCtx=miniCanvas.getContext?.('2d');const miniImage=handset?new Image():null;",
        """ if(directHouse)mini.hidden=true;
 const miniCtx=miniCanvas.getContext?.('2d');const miniImage=handset&&!directHouse?new Image():null;""")
    one("   if(start==='prologue'){",
        """   if(start==='home-play'){
    const home=findLinkHome();
    const layout=home&&linkOpeningLayout(home,linkHomePlan(home));
    if(!layout||!set(null,layout.floor,Math.PI))throw Error('No clear floor by Link’s bed');
    warmLinkHome();return;
   }
   if(start==='prologue'){""")
    one("  drawWideLight(gl,program,attr,restore,frame,debugBaseline);\n  for(const s of areaScenes){",
        """  const localRoom=directHouse&&shellInside();
  if(!localRoom)drawWideLight(gl,program,attr,restore,frame,debugBaseline);
  for(const s of localRoom?[]:areaScenes){""")
    one("   renderOpeningQuilt(gl,attr,restore,home);",
        """   if(directHouse&&shellInside()?.model.id==='link-home')houseFrameDrawn=true;
   renderOpeningQuilt(gl,attr,restore,home);""")
    one(" let openingFrameDrawn=false,openingRevealed=false;",
        """ let houseFrameDrawn=false;
 function revealDirectHouse(){
  if(!directHouse||!houseFrameDrawn||document.documentElement.dataset.romBoot!=='loading')return;
  if(linkHomeStudio&&readyAtlases.has('link-home-floorboards.png'))window.romWorldFinish?.(true);
 }
 let openingFrameDrawn=false,openingRevealed=false;""")
    one('openingReveal:revealLinkOpening,','openingReveal:revealLinkOpening,houseReveal:revealDirectHouse,')
    one('  if(pose)conn.openingReveal();','  if(pose)conn.openingReveal();else conn.houseReveal();')
    s=s.replace("if(document.documentElement.dataset.romOpening)window.romWorldFinish?.(false)", "if(document.documentElement.dataset.romOpening||document.documentElement.dataset.romHouse)window.romWorldFinish?.(false)")
    one("}).catch(()=>{linkHomeLoadError=true;linkHomeLoad=null;dirty=true;refresh();});",
        """}).catch(()=>{linkHomeLoadError=true;linkHomeLoad=null;dirty=true;refresh();
   if(directHouse&&document.documentElement.dataset.romBoot==='loading')window.romWorldFinish?.(false);
  });""")
    # Never expose the source map as a mode in normal play, including its keyboard/control routes.
    one(" function changeAtlas(on,automatic=false){atlasOn=on;",
        " function changeAtlas(on,automatic=false){if(directHouse)return;atlasOn=on;")
    s,n=re.subn(r'( function (?:openAtlas|openFullAtlas)\([^\n]*?\)\{)',r'\1if(directHouse)return false;',s)
    assert n==2,n
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]); p.write_text(apply(p.read_text()))
