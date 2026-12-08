"""Add clearly opt-in placement-only silhouettes at verified native actor anchors."""
from pathlib import Path
import json

def apply(s,inventory):
 if 'const CASTLE_ACTOR_PLAN=' in s:return s
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:130],s.count(a))
  s=s.replace(a,b,1)
 actors={rid:[{k:v for k,v in o.items() if k in {'name','floor','nativeLocalPx','nativeAddress','subtype'}} for o in r['sprites'] if o.get('name','').split('-')[0] in ('42','4B','73')]
         for rid,r in inventory['rooms'].items() if rid in ('85','96','97','98','81')}
 one('const conn=(()=>{', 'const CASTLE_ACTOR_PLAN='+json.dumps(actors,separators=(',',':'))+''';
function castleActorAnchors(scene,cellar,floorTest){
 const rooms=scene?.id===97?[96,97,98]:scene?.id===85?[85]:[];
 return rooms.flatMap(id=>{
  const wing=CASTLE_WING_PLAN.find(w=>w.id===id);
  return (CASTLE_ACTOR_PLAN[id]??[]).map(o=>{
   const [u,v]=o.nativeLocalPx,x=scene.ox+(u+(wing?.dx??0))/16,
    rawZ=scene.oz+v/16,z=id===85?cellar.projectZ(scene.oz,rawZ):rawZ;
   const y=id===85?cellar.floorAt(scene,x,z):0;
   // Lower-layer actors need authentic lower-plane geometry. Never nudge
   // a source anchor onto the nearest unrelated corridor to make it appear.
   return {...o,room:id,x,y,z,ready:o.floor==='upper'&&floorTest(scene,x,z,.16)};
  });
 });
}
const conn=(()=>{''')
 one(' function drawDungeonObjects(gl,attr,restore,now){',''' const castleActorReview=new URLSearchParams(location.search).get('placements')==='1';
 function drawCastleActorStudy(gl,attr,restore){
  if(!castleActorReview||!indoors()||![85,97].includes(scene.id))return;
  const anchors=castleActorAnchors(scene,castleCellar85,free);
  const result=anchors.map(({name,room,x,y,z,ready})=>({name,room,x,y,z,ready}));
  window.castlePlacementAudit=result;
  const v=[],put=(q,n,c,k)=>{for(const i of [0,1,2,0,2,3])v.push(...q[i],...c,k,...n);};
  const mesh=dungeonObjMesh(put);
  for(const a of anchors)if(a.ready){
   const {x,y,z}=a,green=a.name.startsWith('42-'),uncle=a.name.startsWith('73-');
   const c=uncle?[.58,.40,.74]:green?[.34,.70,.43]:[.45,.68,.84];
   // Bust-sized review silhouette with an actual, flat floor pad.
   mesh.box(x-.24,x+.24,z-.22,z+.22,y,.07,c);
   mesh.box(x-.17,x-.03,z-.12,z+.13,y+.07,.49,c);
   mesh.box(x+.03,x+.17,z-.12,z+.13,y+.07,.49,c);
   mesh.box(x-.25,x+.25,z-.14,z+.14,y+.52,.40,c);
   mesh.box(x-.165,x+.165,z-.145,z+.145,y+.92,.32,c);
  }
  if(!v.length)return;
  const buffer=castleStudyBuffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);
  linkHomeDrawBuffer(gl,attr,buffer,v.length/10);restore();
 }
 let castleStudyBuffer=null;
 function drawDungeonObjects(gl,attr,restore,now){
  drawCastleActorStudy(gl,attr,restore);''')
 return s
if __name__=='__main__':
 import sys
 p=Path(sys.argv[1]);p.write_text(apply(p.read_text(),json.loads(Path(sys.argv[2]).read_text())))
