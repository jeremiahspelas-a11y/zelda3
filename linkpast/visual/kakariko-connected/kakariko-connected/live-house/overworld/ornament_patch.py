"""Place certified stone modules and show original-map fit markers."""
import json
from pathlib import Path

def apply(s):
    here=Path(__file__).resolve().parent
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:104],s.count(a))
        s=s.replace(a,b,1)
    one('const conn=(()=>{',(here/'registered-ornaments.js').read_text()+'\nconst conn=(()=>{')
    # Use the existing six pier render owners plus the newly discovered copies,
    # never drawing both the authored sample and its stamp match.
    one('     drawRuinPillars(extra.pillars,wideLight.height,put);','')
    one('    const groundCount=v.length/10;', '''    const groundCount=v.length/10;
    drawRegisteredOrnaments(WIDE_LIGHT.ornaments.records.filter(p=>p.screen===s.id),wideLight.height,put);''')
    marks=json.JSONDecoder().raw_decode(s.split('const WIDE_LIGHT=',1)[1])[0]['ornaments']['records']
    # Normal play: hide confidently redundant pixels only. The explicit
    # reference and the map viewer retain a byte-identical atlas.
    mask=[]
    for r in marks:
        if r['fill'] is None:continue
        x,z,w,h=r['rect'];color=','.join(f'{v/255:.6f}' for v in r['fill'])
        a,b=x/16-32,z/16-128
        mask.append(f' if(p.x>={a:.4f}&&p.x<{a+w/16:.4f}&&p.y>={b:.4f}&&p.y<{b+h/16:.4f})return vec3({color});')
    one(' if(worldBuildingGround<.5)return original;',' if(worldBuildingGround<.5)return original;\n'+'\n'.join(mask))
    one('mapCollision=false,mapToken=','mapCollision=false,mapFits=false,mapToken=')
    one("  const local=button(controls,","""  const fits=button(controls,'Asset fits',()=>{
   mapFits=!mapFits;makeMapMarks();
  },'Show sprite-aligned asset footprints');
  const local=button(controls,""")
    one('mapUI={light,dark,minus,fit,plus,gates,hydro,collision,local,',
        'mapUI={light,dark,minus,fit,plus,gates,hydro,collision,fits,local,')
    one('  if(mapLinks){\n   for(const e of m.edges){','''  mapUI.fits.hidden=mapMode!=='light';
  mapUI.fits.setAttribute('aria-pressed',String(mapFits&&mapMode==='light'));
  if(mapFits&&mapMode==='light'){
   const colors={pillar:'#fff593',mask:'#99ebff',arch:'#ffb4d2',grave:'#d9bdff'};
   for(const a of WIDE_LIGHT.ornaments.records)for(const [x,y] of a.feet){
    element('circle',{cx:x,cy:y,r:10,fill:colors[a.family],stroke:'#212823','stroke-width':4,'pointer-events':'none'});
   }
   for(const a of SPRITE_BUILDINGS){
    const p=spriteBuildingAnchor(a);
    element('rect',{x:(p.x+32)*16-9,y:(p.front+128)*16-9,width:18,height:18,fill:'#efa968',stroke:'#212823','stroke-width':4,'pointer-events':'none'});
   }
   mapUI.foot.textContent='Sprite footprints · gold: pillars · blue: carvings · pink: arches · lilac: headstones · orange: buildings';
  }else mapUI.foot.textContent='Tap a district to inspect it. Crossings are terrain openings, not unlocked gameplay routes.';
  if(mapLinks){
   for(const e of m.edges){''')
    return s
