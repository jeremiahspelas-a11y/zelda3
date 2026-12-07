"""Show no overworld frame or editor controls ahead of the canonical opening."""
from pathlib import Path
HERE=Path(__file__).resolve().parent.parent

def apply(s):
    if 'function revealLinkOpening()' in s:return s
    policy=(HERE/'play/world-launch.js').read_text().strip()
    import re
    s,n=re.subn(r'// One startup decision shared by default, saved links, HUD, terrain and gameplay\.\nfunction romWorldLaunch\(query\)\{.*?\n\}',lambda _:policy,s,flags=re.S)
    assert n==2,n
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:100],s.count(a))
        s=s.replace(a,b,1)
    one("(()=>{if(!romWorldLaunch(new URLSearchParams(location.search)).whole)return;","""(()=>{const launch=romWorldLaunch(new URLSearchParams(location.search));
 if(!launch.whole)return;""")
    one(" html.dataset.romMain='1';html.dataset.romBoot='loading';",""" html.dataset.romMain='1';html.dataset.romBoot='loading';
 if(launch.start==='prologue')html.dataset.romOpening='1';""")
    one('<p class="retry">The Light World couldn’t load.',
        '<p class="story-wait">Opening Link’s house…</p><p class="retry">The game couldn’t load.')
    one("#rom-world-loading p{margin:.4rem} #rom-world-loading .retry{display:none}",
        """#rom-world-loading p{margin:.4rem} #rom-world-loading .retry,#rom-world-loading .story-wait{display:none}
html[data-rom-opening][data-rom-boot="loading"] #rom-world-loading .wait{display:none}
html[data-rom-opening][data-rom-boot="loading"] #rom-world-loading .story-wait{display:block}""")
    # The atlas previously lifted the cover as soon as any terrain rendered.
    # An opening run must instead reach an actual furnished in-house actor frame.
    for entry in ("if(allowed&&stitchedAtlas&&worldIsResident()&&cameraMode!=='map')",
                  "if(global&&ready&&stitchedAtlas&&worldIsResident()&&cameraMode!=='map')"):
        one(entry,entry[:-1]+"&&!document.documentElement.dataset.romOpening)")
    one("let homeOpening=null,openingPose=null,openingRoom=null","let openingFrameDrawn=false,openingRevealed=false;\n let homeOpening=null,openingPose=null,openingRoom=null")
    one("   const z=home.front+.648;set(null,{x:home.x,z,y:w.height(home.x,z)},0);\n   $('status').textContent='The prologue could not load; normal play is available';",
        """   window.romWorldFinish?.(false);
   $('status').textContent='The prologue could not load';""")
    one(" function renderOpeningQuilt(gl,attr,restore,room){",""" function revealLinkOpening(){
  if(openingRevealed||!openingFrameDrawn||!homeOpening?.active||!openingPose||shellInside()?.model.id!=='link-home')return;
  if(stitchedAtlas&&!worldIsResident())return;
  openingRevealed=true;window.romWorldFinish?.(true);
 }
 function renderOpeningQuilt(gl,attr,restore,room){""")
    one('  linkHomeDrawBuffer(gl,attr,openingBuffer,v.length/10);restore();','  linkHomeDrawBuffer(gl,attr,openingBuffer,v.length/10);restore();openingFrameDrawn=true;')
    one('openingUpdate:updateLinkOpening,openingMusic:','openingUpdate:updateLinkOpening,openingReveal:revealLinkOpening,openingMusic:')
    one("  ocarinaReadout.textContent=info.clip.replace('gPlayerAnim_link_','').replaceAll('_',' ');",
        "  if(pose)conn.openingReveal();\n  ocarinaReadout.textContent=info.clip.replace('gPlayerAnim_link_','').replaceAll('_',' ');")
    # Do not hang behind the cover if the required rig import fails.
    one("b.disabled=false;console.error(e);});\n };",
        "b.disabled=false;if(document.documentElement.dataset.romOpening)window.romWorldFinish?.(false);console.error(e);});\n };")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
