// Next formations from the same uninterrupted Light World plate.
// East: crown and the attached western high spine (outer lower shelf is separate).
// Southwest: the isolated round-corner mound in the South Ruins.
const NEARBY_MESAS=[
 {id:'east-crown',x:96,z:54,rise:2.42,points:[
  [257,123],[291,86],[316,79],[590,79],[624,111],[639,128],[639,221],
  [616,254],[575,279],[545,307],[530,329],[528,452],[513,485],[500,500],
  [501,522],[503,552],[513,570],[512,705],[535,732],[566,770],[570,809],
  [550,840],[521,871],[518,909],[499,927],[489,921],[487,866],[477,852],
  [461,824],[451,781],[433,758],[412,738],[431,720],[449,698],
  [449,592],[410,550],[399,534],[402,493],[462,430],[462,329],
  [449,309],[416,274],[398,269],[380,287],[315,289],[279,263],[257,231],
 ]},
 {id:'southwest-knoll',x:54,z:110.5,rise:1.62,points:[
  [52,117],[76,90],[99,70],[197,70],[224,93],[255,117],[254,154],
  [224,183],[201,219],[191,230],[111,230],[92,216],[74,189],[53,158],
 ]},
];
function makeNearbyMesas(base){
 const models=[LINK_SOUTH_MESA,...NEARBY_MESAS].map(spec=>makeLinkSouthMesa(base,spec));
 // These are independent plates. A lower-level terrace nested under an
 // existing face needs its own authored elevations, not a stacked guess.
 return {
  grade:(x,z,y)=>models.reduce((h,m)=>Math.max(h,m.grade(x,z,y)),y),
  face:(i,j)=>models.some(m=>m.face(i,j)),
  emit:(i,j,put)=>models.some(m=>m.emit(i,j,put)),
  wall:(screen,put)=>{for(const m of models)if(m.intersects(screen))m.wall(screen,put);},
 };
}
