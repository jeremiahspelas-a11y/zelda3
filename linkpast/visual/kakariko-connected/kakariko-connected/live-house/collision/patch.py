"""Place the existing bush kit from ROM coordinates before runtime collision is built."""
from pathlib import Path
import json
import re
from scipy.optimize import linear_sum_assignment

from .compile import compile_collision
from .hedge_tips import build_hedge_tip_plan, fit_hedge_tips


def register_collision(s, out):
    here = Path(__file__).resolve().parent
    root = here.parents[2]
    roms = list(root.glob('.rom-verify.*/input/Zelda_Extracted_From_Upload.sfc'))
    assert len(roms) == 1, 'Require one locally supplied verified US ROM'
    targets = compile_collision(root/'kak-source', roms[0], out.parent/'world')
    def one(a,b):
        nonlocal s
        assert s.count(a)==1, (a[:125],s.count(a))
        s=s.replace(a,b,1)
    start=s.index('const data=')+len('const data=')
    data, length = json.JSONDecoder().raw_decode(s[start:])
    fit_hedge_tips(data['parts'],build_hedge_tip_plan(root,roms[0]))
    s=s[:start]+json.dumps(data,separators=(',',':'),ensure_ascii=False)+s[start+length:]
    parts = data['parts']
    old = [i for i,p in enumerate(parts) if re.fullmatch(r'cuttable bush \d+', p[0]) and p[2]]
    centers = []
    for i in old:
        v=parts[i][1]
        centers.append([(min(p[j] for p in v)+max(p[j] for p in v))/2 for j in (0,2)])
    _,to = linear_sum_assignment([[(x-u)**2+(z-v)**2 for u,v in targets] for x,z in centers])
    original = {int(t):i for i,t in zip(old,to)}
    def mesh(k,target):
        x,z=target
        return original[k] if k in original else min(old,key=lambda i:(centers[old.index(i)][0]-x)**2+(centers[old.index(i)][1]-z)**2)
    plans = [[mesh(k,t),*t,k not in original] for k,t in enumerate(targets)]
    one("const brush=data.parts.map", "let brush=[];const listBrush=()=>data.parts.map")
    one('function buildWalkWorld(parts,removed){',
        (here/'placement.js').read_text()+'\nfunction buildWalkWorld(parts,removed){')
    one('const walkWorld=buildWalkWorld(gl?',
        'const walkWorld=(()=>{const preliminary=buildWalkWorld(gl?data.parts.map((p,i)=>terrainOmit.has(i)?[p[0],p[1],[],p[3]]:p):data.parts,removed);'
        +'treeArtStatus=fitAtlasForest(data.parts,NATIVE_FOREST,preliminary.height,atlasForestDimensions);liveVillageTrees=villageTreeParts(data.parts);'
        +'window.nativeBushAudit=alignNativeBushes(data.parts,'
        +json.dumps(plans,separators=(',',':'))+',preliminary.height);brush=listBrush();return buildWalkWorld(gl?')
    one('):data.parts,removed);let walkMode','):data.parts,removed);})();let walkMode')
    one("if(!faces.length||n.startsWith('Interior '))continue;", """if(parts[i][7]==='native-forest-collision'){
   for(const b of parts[i][8])blocks.push({i,n:'tree',b,mesh:null});
   continue;
  }if(!faces.length||n.startsWith('Interior '))continue;""")
    one('if(solid.test(n)){const mesh=', '''if(solid.test(n)){
    if(parts[i][7]==='native-forest-render')continue;
    if(parts[i][7]==='us-rom-bush'){
     const [x,y,z]=parts[i][6];
     blocks.push({i,n,b:[[x-.5,y,z-.5],[x+.5,y+.55,z+.5]],mesh:null});continue;
    }const mesh=''')
    one('function hard(k,room){return k<0||blocked.has(k)||','function hard(k,room){return k<0||blocked.has(k)||(!room&&k===0x27)||')
    panel = (here/'atlas-collision.js').read_text()
    one('  const head=H(spriteAtlas,',panel+'\n  const head=H(spriteAtlas,')
    one("  const scroller=H(spriteAtlas,'div','atlas-scroll')",'''  const toggle=H(controls,'button','','Collision: off','atlas-collision');toggle.type='button';toggle.setAttribute('aria-pressed','false');
  const collisionStatus=H(spriteAtlas,'small','collision-readout','');collisionStatus.hidden=true;collisionStatus.setAttribute('aria-live','polite');
  const scroller=H(spriteAtlas,'div','atlas-scroll')''')
    key = "  const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 '+ATLAS_PX.join(' '))"
    one(key, "  installNativeCollision(frame,controls,toggle,collisionStatus);\n"+key)
    one('function draw(){requestAnimationFrame(draw);const now=', 'function draw(){requestAnimationFrame(draw);if(spriteAtlasOpen())return;const now=')
    one('function buildWalkWorld(parts,removed){', "function spriteAtlasOpen(){return document.getElementById('combined-sprite-map')?.open===true;}\nfunction buildWalkWorld(parts,removed){")
    one('<style>#inside,#secret','<style>'+(here/'collision.css').read_text()+'</style><style>#inside,#secret')
    one("  const widths={long:18,normal:25};", (here/'forest-atlas.js').read_text()+"\n  const widths={long:18,normal:25};")

    one("  spriteAtlas.querySelector('#atlas-close').onclick=", "  spriteAtlas.addEventListener('close',()=>{dirty=true;});\n  spriteAtlas.querySelector('#atlas-close').onclick=")
    one("if(atlasHint==='1')requestAnimationFrame(()=>conn.openAtlas());","""if(atlasHint==='1'||atlasHint==='collision'||atlasHint==='trees')requestAnimationFrame(()=>{
 conn.openAtlas();if(atlasHint==='collision')document.querySelector('#atlas-collision').click();
 if(atlasHint==='trees')document.querySelector('#atlas-forest').click();
});""")
    return s
