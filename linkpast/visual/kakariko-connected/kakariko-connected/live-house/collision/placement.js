function alignNativeBushes(parts,plans,height){
 const bank=new Map(plans.map(([i])=>[i,parts[i]]));
 let next=1+Math.max(...parts.map(p=>Number(p[0].match(/^cuttable bush (\d+)$/)?.[1]??0)));
 const owners=[],unfitted=[];
 for(const [i,x,z,added] of plans){
   const old=bank.get(i),v=old[1],y=height(x,z);
   if(y===null){unfitted.push([x,z]);continue;}
   const a=[0,1,2].map(k=>Math.min(...v.map(p=>p[k]))),b=[0,1,2].map(k=>Math.max(...v.map(p=>p[k])));
   const u=(a[0]+b[0])/2,w=(a[2]+b[2])/2;
   const fit=Math.min(1,.94/(b[0]-a[0]),.94/(b[2]-a[2]));
   const model=typeof ROM_PROP_MODE!=='undefined'&&ROM_PROP_MODE?ROM_PROP.models.bush:null;
   const moved=[added?'cuttable bush '+next++:old[0],v.map(p=>[x+(p[0]-u)*fit,y+(p[1]-a[1])*fit,z+(p[2]-w)*fit]),old[2],old[3],old[4],old[5],[x,y,z],'us-rom-bush'];
   if(model){
    moved[1]=model.p.map(([u,v,w])=>[x+u,y+v,z+w]);moved[2]=model.f;
    moved[3]=[41,123,57];moved[4]=model.c;moved[5]=model.p.map(()=>model.mat);
   }
   if(added){owners.push(parts.length);parts.push(moved);}
   else{owners.push(i);parts[i]=moved;}
 }
 return {owners,unfitted};
}
