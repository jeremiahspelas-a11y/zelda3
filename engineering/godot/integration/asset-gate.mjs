function parseGLB(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<20||d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.length)throw Error("Invalid GLB header");
 const n=d.getUint32(12,true);
 if(n%4||n>bytes.length-20||d.getUint32(16,true)!==0x4e4f534a)throw Error("Invalid JSON chunk");
 let s="";for(let i=20;i<20+n;i++)s+=String.fromCharCode(bytes[i]);
 // decode UTF-8 without external packages
 const json=JSON.parse(decodeURIComponent(Array.from(s,c=>"%"+c.charCodeAt(0).toString(16).padStart(2,"0")).join("")));
 if(json.asset?.version!=="2.0")throw Error("Not glTF 2");
 return json;
}

function inventory(j){
 const named=(a)=> (a||[]).map(x=>x.name||"").filter(Boolean).sort();
 let triangles=0, primitives=0;
 for(const m of j.meshes||[])for(const p of m.primitives||[]){
  if((p.mode??4)!==4)throw Error("Only TRIANGLES supported by this gate");
  const count=j.accessors?.[p.indices??p.attributes?.POSITION]?.count;
  if(!Number.isInteger(count)||count<0||count%3)throw Error("Invalid triangle count");
  triangles+=count/3;primitives++;
 }
 return {triangles,primitives,nodes:named(j.nodes),materials:named(j.materials),skins:j.skins?.length||0,clips:j.animations?.length||0,morphs:(j.meshes||[]).some(m=>m.primitives?.some(p=>p.targets?.length)),required:j.extensionsRequired||[]};
}

function gate(before,after){
 if(before.skins||before.clips||before.morphs||after.skins||after.clips||after.morphs)throw Error("Rigged/animated/morph assets require separate pose-fidelity audit");
 if(!before.triangles||!after.triangles||after.triangles>before.triangles)throw Error("Invalid triangle count");
 for(const k of ["nodes","materials"])if(JSON.stringify(before[k])!==JSON.stringify(after[k]))throw Error("Named "+k+" changed");
 if(after.required.some(x=>!before.required.includes(x)))throw Error("New required glTF extension");
 return {trianglesBefore:before.triangles,trianglesAfter:after.triangles,triangleReduction:1-after.triangles/before.triangles,structuralGate:"passed",visualGate:"pending"};
}

function tests(){
 let n=0;const assert=(x)=>{if(!x)throw Error("assertion failed");n++};
 const rejects=(f)=>{let threw=false;try{f()}catch{threw=true}assert(threw)};
 const j={asset:{version:"2.0"},nodes:[{name:"Gate"}],materials:[{name:"Stone"}],accessors:[{count:300}],meshes:[{primitives:[{attributes:{POSITION:0}}]}]};
 const make=(o)=>{let s=JSON.stringify(o);s+=" ".repeat((4-s.length%4)%4);let b=new Uint8Array(20+s.length),d=new DataView(b.buffer);[0x46546c67,2,b.length,s.length,0x4e4f534a].forEach((x,i)=>d.setUint32(i*4,x,true));for(let i=0;i<s.length;i++)b[20+i]=s.charCodeAt(i);return b};
 const a=inventory(parseGLB(make(j)));
 assert(a.triangles===100);
 assert(gate(a,{...a,triangles:75}).triangleReduction===0.25);
 rejects(()=>parseGLB(new Uint8Array(20)));
 rejects(()=>gate({...a,skins:1},a));
 rejects(()=>gate(a,{...a,nodes:[]}));
 rejects(()=>gate(a,{...a,materials:[]}));
 rejects(()=>gate(a,{...a,required:["EXT_meshopt_compression"]}));
 rejects(()=>gate(a,{...a,triangles:101}));
 rejects(()=>gate(a,{...a,clips:1}));
 rejects(()=>gate(a,{...a,morphs:true}));
 assert(inventory(parseGLB(make({...j,accessors:[{count:3}]}))).triangles===1);
 return n;
}
export {parseGLB,inventory,gate,tests};
