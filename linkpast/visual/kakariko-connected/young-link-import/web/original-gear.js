// Original Nintendo 64 meshes and UVs; only the item-to-limb mounts are authored here.
export const GEAR_FILES=Object.freeze({
 sword:'oot-446601280b83acb7.glb',
 shield:'oot-f9c057360cab4ee3.glb',
});
export function mountOriginalGear(T,parts,bones,{sword,shield},region){
 const bone=key=>bones.find(b=>b.name.includes(key));
 const left=bone('LeftHand'),right=bone('RightHand'),back=bone('BackLimb');
 if(!left||!right||!back)throw Error('Young Link equipment bones missing');
 const backToRest=back.matrixWorld.clone().invert();
 const normalBack=new T.Matrix3().getNormalMatrix(backToRest);
 const diag=Math.SQRT1_2;
 const add=(asset,label,L,convert,backMount=false)=>{
  let count=0;
  asset.updateMatrixWorld(true);
  asset.traverse(m=>{
   if(!m.isMesh)return;
   const g=m.geometry,mt=m.material;
   const src=g.attributes.position,no=g.attributes.normal,uv=g.attributes.uv,index=g.index;
   if(!src||!no||!uv||!index||Array.isArray(mt)||!mt.map)throw Error('Missing original gear mesh, texture or index');
   const p=new Float32Array(src.count*3),n=new Float32Array(src.count*3);
   const tangent=new T.Matrix3().getNormalMatrix(m.matrixWorld);
   const v=new T.Vector3(),nn=new T.Vector3();
   for(let i=0;i<src.count;i++){
    v.fromBufferAttribute(src,i).applyMatrix4(m.matrixWorld);
    nn.fromBufferAttribute(no,i).applyMatrix3(tangent).normalize();
    convert(v,nn);
    if(backMount){v.applyMatrix4(backToRest);nn.applyMatrix3(normalBack).normalize();}
    v.toArray(p,i*3);nn.toArray(n,i*3);
   }
   parts.push({bone:L,gear:label,p:new T.BufferAttribute(p,3),n:new T.BufferAttribute(n,3),
    uv,index,color:mt.color?.toArray()??[1,1,1],count:index.count,map:region(mt.map),a:mt.alphaTest??0});
   count+=index.count/3;
  });
  return count;
 };
 const swing=add(sword,'sword-hand',left,(v,n)=>{
  const x=(v.x+v.y)*diag,y=(v.y-v.x)*diag;
  v.set((x+.238)*2.75,.235+y*2.75,-.025+v.z*2.75);
  n.set((n.x+n.y)*diag,(n.y-n.x)*diag,n.z);
 });
 const hand=add(shield,'shield-hand',right,(v,n)=>{
  // Front texture faces the threat when the right forearm raises; shield top is -Z in the source.
  v.set(-.11-v.z*.086,-.044+v.x*.086,-.075-v.y*.086);
  n.set(-n.z,n.x,-n.y);
 });
 const stowed=add(shield,'shield-back',back,(v,n)=>{
  // Dorsal mount computed in the rest pose then bound to the original BackLimb.
  v.set(-.04-v.x*.086,2.57-v.z*.086,-.64-v.y*.086);
  n.set(-n.x,-n.z,-n.y);
 },true);
 if(swing!==114||hand!==26||stowed!==26)throw Error('Unexpected source gear topology');
 return {swordTriangles:swing,shieldTriangles:hand};
}
export function showGear(gear,swordInHand,shieldInHand){
 if(gear==='sword-hand')return swordInHand;
 if(gear==='sword-hilt')return !swordInHand;
 if(gear==='shield-hand')return shieldInHand;
 if(gear==='shield-back')return !shieldInHand;
 return true;
}
