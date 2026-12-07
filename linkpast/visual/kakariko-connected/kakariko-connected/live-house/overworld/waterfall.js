function makeZoraDrop(survey,ox,oz){
 if(!survey)return null;
 const key=(i,j)=>j*512+i;
 const runs=r=>new Set(r.flatMap(([j,a,b])=>Array.from({length:b-a},(_,i)=>key(a+i,j))));
 const lower=runs(survey.lowerRuns), apron=runs(survey.projection);
 const {upperY:high,lowerY:low,toeY}=survey;
 const x=i=>ox+i*.5,z=j=>oz+j*.5;
 const [toe,l,r]=survey.sourceToe, crest=survey.sourceCrest[0];
 const topColor=[.23,.43,.54], sheet=[.26,.49,.61];
 function override(i,j){return lower.has(key(i,j))?low:null;}
 function replaceCell(i,j,put){
  if(!apron.has(key(i,j)))return false;
  const a=x(i),b=x(i+1),c=z(j),d=z(j+1);
  const q=[[a,high,c],[a,high,d],[b,high,d],[b,high,c]];
  put(q,[0,1,0],topColor,6.38);
  // Fill only exposed edges of the collapse projection; adjacent authored
  // banks and the upper source pool do not acquire an extra retaining seam.
  const ds=[[-1,0,0,1,[-1,0,0]],[1,0,2,3,[1,0,0]]];
  if(j>=crest)for(const [dx,dz,a,b,n] of ds){
    if(apron.has(key(i+dx,j+dz)))continue;
    const [u,v]=[q[a],q[b]], base=p=>[p[0],toeY-.27,p[2]];
    put([base(u),u,v,base(v)],n,[.39,.329,.25],11);
  }
  return true;
 }
 function render(id,put){
  if(id!==survey.screens[0])return;
  const L=x(l),R=x(r),e=z(toe),south=[0,0,1];
  const wall=(A,B,Y0,Y1,c,kind=11,dz=0)=>put([[A,Y0,e+dz],[B,Y0,e+dz],[B,Y1,e+dz],[A,Y1,e+dz]],south,c,kind);
  wall(L,R,toeY-.24,toeY,[.36,.299,.24]);
  wall(L,R,toeY,high,[.48,.393,.307]);
  // Stone remains continuous behind the flowing ribbons and the toe projects
  // slightly above the lower pool. Flat sheet: no skew across the bank seam.
  wall(L+.035,R-.035,low+.025,high-.012,sheet,6.38,.009);
  const foam=[.48,.66,.69],depth=.28;
  put([[L+.06,low+.009,e+.012],[L+.06,low+.009,e+depth],[R-.06,low+.009,e+depth],[R-.06,low+.009,e+.012]],[0,1,0],foam,6.38);
 }
 return {override,replaceCell,render};
}
