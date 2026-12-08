"""3D room 97 on the original floor contacts; same native door ID."""
from pathlib import Path
def apply(s):
    if 'const CENTRAL_FLOOR_RING=' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a,s.count(a))
        s=s.replace(a,b,1)
    one('const conn=(()=>{',Path(__file__).with_name('castle-central-room.js').read_text()+'\nconst conn=(()=>{')
    one("  if(s.type==='room'&&s.id===47)return westWell.at(x,z,r);","""  if(s.type==='room'&&s.id===47)return westWell.at(x,z,r);
  if(s.type==='room'&&s.id===97&&![[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([dx,dz])=>centralHallFloor(s,x+dx,z+dz)))return null;""")
    one("  if(s.type==='room'&&s.id===47){\n   emitWesternWell", """  if(s.type==='room'&&s.id===97){
   emitCastleCentralHall(s,put);const result=new Float32Array(v);geometry.set(s.base.image,result);return result;
  }
  if(s.type==='room'&&s.id===47){
   emitWesternWell""")
    one("if(kind>44.5&&kind<45.5){", """if(kind>63.5&&kind<64.5){
 // Room 97 indigo diamond-set slate, modeled floor with fine grout.
 vec2 v=vec2(world.x+world.z,world.z-world.x)*1.33;
 vec2 f=fract(v),e=min(f,1.-f);
 float grout=smoothstep(.015,.053,min(e.x,e.y));
 float slab=noise(floor(v)*1.71),grain=filteredNoise(world.xz*33.);
 col*=mix(vec3(.87,.97,1.03),vec3(1.11,1.035,.95),slab);
 t=mix(.68,.90+.14*grain+.12*slab,grout);
}
else if(kind>44.5&&kind<45.5){""")
    one("   if(start==='castle-secret-approach'||start==='opening-guard-post'){","""   if(start==='castle-cellar-3d'||start==='castle-central-3d'){
    const p=start==='castle-cellar-3d'?PALACE_HOLE.portal:CASTLE_ROOM_DATA.portals.find(p=>p.id===4);
    if(p){const room=getScene('room',p.room,p);const landing=doorInside(room,p);
     if(landing&&set(room,landing,start==='castle-cellar-3d'?Math.PI/2:0))return;
    }
    throw Error('No safe landing in the requested castle room');
   }
   if(start==='castle-secret-approach'||start==='opening-guard-post'){""")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
