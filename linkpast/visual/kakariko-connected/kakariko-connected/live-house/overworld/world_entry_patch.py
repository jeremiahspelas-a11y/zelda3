"""Use the ROM playfield as the default entry point, not the village workbench."""
from pathlib import Path
here=Path(__file__).resolve().parent.parent

def apply(s,dist):
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:100],s.count(a))
        s=s.replace(a,b,1)
    policy=(here/'play/world-launch.js').read_text()
    one('const requestedPlay = new URLSearchParams(location.search).get(\'play\');',
        "const requestedPlay = romWorldLaunch(new URLSearchParams(location.search)).play;\n"+
        "if(!gl&&requestedPlay==='light-world')window.romWorldFinish?.(false);")
    one("const handset=new URLSearchParams(location.search).get('play')!==null||",
        "const handset=romWorldLaunch(new URLSearchParams(location.search)).whole||new URLSearchParams(location.search).get('play')!==null||")
    one("const query=new URLSearchParams(location.search),start=query.get('start');",
        "const query=new URLSearchParams(location.search),start=romWorldLaunch(query).start;")
    one("const stitchedAtlas=(new URLSearchParams(location.search).get('start')??'')==='world-atlas';",
        "const stitchedAtlas=romWorldLaunch(new URLSearchParams(location.search)).whole;")
    one("(()=>{const start=new URLSearchParams(location.search).get('start')??'';",
        "(()=>{const start=romWorldLaunch(new URLSearchParams(location.search)).start??'';")
    one("mapUI.visit.href='?play=light-world&screen='+pick.id+(atlasOn?",
        "mapUI.visit.href='?play=light-world&screen='+pick.id+(stitchedAtlas?'&start=world-atlas':'')+(atlasOn?")
    one("if(!on){gl.uniform1f(state,0);return;}",
        "if(!on){gl.uniform1f(state,0);if(wideLight&&stitchedAtlas&&cameraMode!=='map')window.romWorldFinish?.(true);return;}")
    one("gl.uniform1f(state,readyAtlases.has(image)?(atlasOn?1:2):0);",
        """const ready=readyAtlases.has(image);
  gl.uniform1f(state,ready?(atlasOn?1:2):0);
  if(global&&ready&&stitchedAtlas&&cameraMode!=='map')window.romWorldFinish?.(true);""")
    one("   if(start==='eastern-stone-bridge'){","   if(start==='world-atlas'&&!query.has('screen'))throw Error('Link’s House start is not walkable');\n   if(start==='eastern-stone-bridge'){")
    one(".catch(e=>{$('status').textContent='Could not load the Light World terrain';console.error(e);});",
        ".catch(e=>{$('status').textContent='Could not load the Light World terrain';window.romWorldFinish?.(false);console.error(e);});")
    one('<title>Connected village · Kakariko · Playable Link rig</title>',
        '<title>A Link to the Past · Light World</title>')
    # The early shell keeps the old map-mode camera offscreen until the ROM
    # texture and true player position have both been uploaded.
    one('</title>','</title><script>'+policy+"""
(()=>{if(!romWorldLaunch(new URLSearchParams(location.search)).whole)return;
 const html=document.documentElement;
 html.dataset.romMain='1';html.dataset.romBoot='loading';
 let timer=setTimeout(()=>window.romWorldFinish(false),20000);
 window.romWorldFinish=ok=>{clearTimeout(timer);html.dataset.romBoot=ok?'ready':'failed';};
})();
</script><style>
#rom-world-loading{display:none}
html[data-rom-main] #bar>button,html[data-rom-main] #bar>input{display:none!important}
html[data-rom-main] #explore-actions button[aria-label="Switch between walking and flying"],
html[data-rom-main] #explore-actions button[aria-label^="Cycle terrain"]{display:none!important}
html[data-rom-boot="loading"] #rom-world-loading,html[data-rom-boot="failed"] #rom-world-loading{
 position:fixed;inset:0;z-index:999;display:grid;place-content:center;text-align:center;padding:1rem;color:#f7e8c8;background:#17221d;
}
html[data-rom-boot="loading"] body>*:not(#rom-world-loading):not(script):not(style),
html[data-rom-boot="failed"] body>*:not(#rom-world-loading):not(script):not(style){visibility:hidden}
#rom-world-loading p{margin:.4rem} #rom-world-loading .retry{display:none}
html[data-rom-boot="failed"] .retry{display:block!important}
html[data-rom-boot="failed"] .wait{display:none}
#rom-world-loading a{color:#ffdf88}
</style>""")
    one('<div id="bar"><b>Kakariko · Link rig</b>',"""<div id="rom-world-loading" role="status"><p class="wait">Opening the original Light World…</p><p class="retry">The Light World couldn’t load. <a href="./">Try again</a></p></div><div id="bar"><b>Light World</b>""")
    # VM-based entry/route tests evaluate the main bundle without the early
    # page shell; this declaration is the same source in either context.
    one('const castleOakMode=',policy+'\n const castleOakMode=')
    launch=(here/'play/world-home.html').read_text()
    (dist/'index.html').write_text(launch)
    return s
