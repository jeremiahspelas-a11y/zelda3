// Native owner 27 sprite profiles (half-open pixels), relative to [64,-32].
// White runs are projected crown art. Cobalt mouths register the wall plane,
// not roof depth. All reconstruction behind those planes is existing fit.
const CASTLE_UPPER_NATIVE_PROFILES = [
 {id:3,crown:[216,408,16],mouth:[280,328,64]},
 {id:5,crown:[616,808,16],mouth:[696,744,64]},
 {id:36,crown:[424,600,16],mouth:[488,536,112]},
];
function fitCastleUpperSpriteRoof(plan,meta){
 const upper=makeCastleUpper(meta.terrace,meta.castleFootprints);
 const source=meta.castleFootprints?.upper;
 if(!upper||!source||!plan.some(p=>p.id==='rear-keep')||!plan.some(p=>p.id==='tower-crest'))return plan;
 const x=n=>64+n/16,z=n=>-32+n/16;
 const roof=CASTLE_UPPER_NATIVE_PROFILES.map(({id,mouth:[a,b,row],crown:[l,r]})=>{
  const door=upper.doors.find(d=>d.id===id), raw=source.find(d=>d.id===id);
  if(!door||!raw||raw.mouth?.join(',')!==[a,b,row].join(',')||door.x!==x((a+b)/2)||door.z!==z(row))return null;
  // Sprite extent clipped to the existing fitted roof bearing, never
  // enlarge the exterior footprint over walkable cobalt to match projection.
  const bearing=id===3?[80.5,85]:id===5?[106.5,111]:[93.5,98];
  const L=Math.max(x(l),bearing[0]),R=Math.min(x(r),bearing[1]);
  const N=-30,S=door.z;
  if(R-L<4||![[L+.06,N+.06],[R-.06,N+.06],[L+.06,S-.06],[R-.06,S-.06]].every(([u,v])=>upper.occupied(u,v)))return null;
  // Separate weathered courses, connected with the existing roof; the
  // furthest southern face stops at the same plane as the real arch.
  const A=id===36?.59:.47, B=id===36?.83:.69;
  return [
   {id:'native-crown-'+id,bounds:[L,R,N,S],base:upper.top,top:upper.top+A,kind:'gallery'},
   {id:'native-crown-cap-'+id,bounds:[L+.18,R-.18,N-.08,S-.28],base:upper.top+A-.04,top:upper.top+B,kind:'cap'}
  ];
 });
 // All three or none: allow no asymmetry or misplaced decorative openings.
 if(roof.some(r=>r===null))return plan;
 // Preserve the older rear wing and tower bearing; only the three new
 // volumes are added, without reaching through a portal or walkable floor.
 return [...plan,...roof.flat()];
}
