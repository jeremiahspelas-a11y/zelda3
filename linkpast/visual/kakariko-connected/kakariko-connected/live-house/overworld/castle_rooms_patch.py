"""Connect the exact Castle doors to the existing room renderer."""
from pathlib import Path
import json
from .castle_rooms import compile_castle_rooms

def apply(s,out):
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:120],s.count(a))
        s=s.replace(a,b,1)
    root=Path(__file__).resolve().parents[3]
    bundle=compile_castle_rooms(root,out.parent/'world')
    one("const conn=(()=>{","const CASTLE_ROOM_DATA="+json.dumps(bundle,separators=(',',':'))+";\nconst conn=(()=>{")
    one('ROM_PROP_MODE?ROM_PROP:null);mountainPassage=',
        """ROM_PROP_MODE?ROM_PROP:null,
      (()=>{const start=new URLSearchParams(location.search).get('start')??'';
        return start==='world-atlas'||start.startsWith('castle-footprints')?{...CASTLE_ROOM_DATA.vestibule,upper:true,footprint:true}:
          start.startsWith('castle-upper')?{...CASTLE_ROOM_DATA.vestibule,upper:true}:
          start==='castle-vestibule'?CASTLE_ROOM_DATA.vestibule:null;
      })());mountainPassage=""")
    one("if(WIDE_LIGHT.terrace.screens.includes(s.id))castleTerraceFace",
        "if(!wideLight.castleUpper&&WIDE_LIGHT.terrace.screens.includes(s.id))castleTerraceFace")
    one("const base=type==='room'?world.rooms[id]:world.areas[id];",
        "const base=type==='room'?(world.rooms[id]??(typeof CASTLE_ROOM_DATA!=='undefined'?CASTLE_ROOM_DATA.rooms[id]:null)):world.areas[id];")
    one("function exitsFor(s){\n  if(s?.type!=='room')return [];",
        "function exitsFor(s){\n  if(s?.type!=='room')return [];\n  if(s.portal.castleEntry)return [s.portal];")
    one("function doorOutside(p){", """function castleRoomReturn(p){
  if(!wideLight)return null;
  const samples=p.id===50?[[109,-18.40],[109,-17.05],[109,-16.75]]:
   [[96,-14.53],[96,-13.30],[96,-11.8]];
  for(const [x,z] of samples)if(wideLight.canStand(x,z,.18))return {x,z,y:wideLight.height(x,z)};
  return null;
 }
 function doorOutside(p){
  if(p.castleEntry)return castleRoomReturn(p);""")
    one("function leave(p){if(!p)return false;return set(p.area?getScene('area',p.area):null,doorOutside(p),Math.PI);}",
        "function leave(p){if(!p)return false;return set(p.area&&!p.castleEntry?getScene('area',p.area):null,doorOutside(p),Math.PI);}")
    one("  const candidates=[];", """  const candidates=[];
  if(wideLight?.isWide(walker.x,walker.z)&&typeof CASTLE_ROOM_DATA!=='undefined'){
   if(wideLight.cellarBushNear?.(walker.x,walker.z))candidates.push({d:.1,label:'Clear cellar bush',call:()=>{
    if(!wideLight.clearCellarBush(walker.x,walker.z))return false;
    const screen=WIDE_LIGHT.eastPocket.screen,old=wideBuffers.get(screen);
    if(old){if(gl)gl.deleteBuffer(old[0]);wideBuffers.delete(screen);}
    dirty=true;refresh();return true;
   }});
   for(const p of CASTLE_ROOM_DATA.portals){
    const at=p.id===50?wideLight.eastPocketEntrance?.(walker.x,walker.z):
     wideLight.castleFrontEntrance?.(walker.x,walker.z);
    if(at&&!(p.id===4&&wideLight.castleVestibule))candidates.push({d:0,label:'Enter '+p.pretty,call:()=>enter(p),p});
   }
  }""")
    return s
