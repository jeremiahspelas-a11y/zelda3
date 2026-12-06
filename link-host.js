/* Asset-free Kakariko V34 host adapter. No Nintendo assets included. */
function makeLinkHost(bridge,world,scale=1){
  if(bridge.version!==1)throw Error('Unsupported character bridge');
  const mats=bridge.materials(), count=mats.reduce((n,m)=>n+m.n,0);
  const uv=new Float32Array(count*2),colors=new Float32Array(count*3),ranges=[];
  let off=0;
  for(const m of mats){
    if(m.uv.length!==m.n*2||m.rgba.length!==m.width*m.height*4||m.n%3)throw Error('Material buffer mismatch');
    uv.set(m.uv,off*2);ranges.push({start:off,end:off+m.n,material:m});
    for(let i=0;i<m.n;i++){
      const u=Math.max(0,Math.min(m.width-1,Math.floor(m.uv[i*2]*m.width))),v=Math.max(0,Math.min(m.height-1,Math.floor(m.uv[i*2+1]*m.height)));
      for(let k=0;k<3;k++)colors[(off+i)*3+k]=m.rgba[(v*m.width+u)*4+k]/255;
    }off+=m.n;
  }
  let attached=false;
  function start(p){const s=bridge.attach(world,{scale,spawn:p});attached=true;return s}
  function tick(p,dt,dirs,run,az){if(!attached||Math.hypot(p.x-bridge.state().x,p.z-bridge.state().z)>1e-5)start(p);return bridge.tick(dt,{dirs:[...dirs],run,cameraYaw:-az})}
  function stop(){if(attached)bridge.detach();attached=false}
  function mesh(){let p=bridge.mesh();if(p.length!==count*3||!p.every(Number.isFinite))throw Error('Animated mesh mismatch');return p}
  function vertices(){const p=mesh(),a=new Float32Array(count*10);for(let i=0;i<count;i+=3){const j=i*3,u=[p[j+3]-p[j],p[j+4]-p[j+1],p[j+5]-p[j+2]],v=[p[j+6]-p[j],p[j+7]-p[j+1],p[j+8]-p[j+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;for(let k=0;k<3;k++){let q=(i+k)*3,o=(i+k)*10;a.set(p.subarray(q,q+3),o);a.set(colors.subarray(q,q+3),o+3);a[o+6]=0;a.set(n.map(t=>t/l),o+7)}}return a}
  function faces(){const a=vertices(),f=[];for(let i=0;i<a.length;i+=30){let vs=[0,10,20].map(k=>Array.from(a.subarray(i+k,i+k+3))),c=[0,1,2].map(k=>Math.round(255*(a[i+3+k]+a[i+13+k]+a[i+23+k])/3)),light=.68+.32*Math.max(0,a[i+7]*-.38+a[i+8]*.85+a[i+9]*.36);f.push({id:-1,mat:0,layer:3,vs,color:'rgb('+c.map(x=>Math.round(x*light)).join(',')+')',mid:vs[0].map((x,k)=>(x+vs[1][k]+vs[2][k])/3)})}return f}
  return {start,tick,stop,mesh,vertices,faces,scale,vertexCount:count,ranges};
}
function patchV34(source){
  const replace=(a,b)=>{if(source.split(a).length!==2)throw Error('V34 source anchor missing or repeated: '+a);source=source.replace(a,b)};
  replace('const walkWorld=buildWalkWorld','let linkHost=null,linkActive=false,linkFailed=false;\nconst walkWorld=buildWalkWorld');
  replace('if(!walkMode||interior||!held.size||!dt)return;',`if(!walkMode||interior||!dt||cameraMode!=='map'){if(linkActive){linkHost.stop();linkActive=false;dirty=true;}return;}if(!linkFailed&&parent.linkRuntimeBridge){try{if(!linkHost)linkHost=parent.makeLinkHost(parent.linkRuntimeBridge,walkWorld,1);walker=linkHost.tick(walker,dt,held,running,az);linkActive=true;followWalker();walkStatus(walker.reason?'Blocked: '+walker.reason:'Young Link');return;}catch(e){linkFailed=true;if(linkHost)linkHost.stop();linkActive=false;parent.linkIntegrationError=String(e);}}if(!held.size)return;`);
  replace('function markerVertices(){const arr=[];','function markerVertices(){if(linkActive)return linkHost.vertices();const arr=[];');
  replace('function fallbackWalker(w,h){const marker=$(\'walkerDot\');','function fallbackWalker(w,h){const marker=$(\'walkerDot\');if(linkActive){marker.style.display=\'none\';return;}');
  replace('faces.sort((a,b)=>a.layer-b.layer||depth(a.mid)-depth(b.mid));for(const f of faces){if(!visible(f.id))continue;', 'const drawFaces=linkActive&&walkMode&&!interior?faces.concat(linkHost.faces()):faces;drawFaces.sort((a,b)=>a.layer-b.layer||depth(a.mid)-depth(b.mid));for(const f of drawFaces){if(f.id>=0&&!visible(f.id))continue;');
  return source;
}
/* CP020: full UV draw path, using the existing V34 program, camera and depth buffer.
   Source runtime remains local; no material pixels are committed. */
const linkTextureCaches=new WeakMap();
function drawLinkUV(gl,program,buffer,attr,host){
  const ranges=host.ranges,vertices=host.vertices();
  for(const r of ranges){
    const m=r.material;
    if(!Number.isInteger(m.width)||!Number.isInteger(m.height)||m.width<1||m.height<1||
       m.width>gl.getParameter(gl.MAX_TEXTURE_SIZE)||m.height>gl.getParameter(gl.MAX_TEXTURE_SIZE)||
       !m.uv.every(Number.isFinite))throw Error('Invalid Link texture or UV buffer');
    for(let i=r.start;i<r.end;i++){
      const q=(i-r.start)*2,o=i*10;
      vertices[o+3]=m.uv[q];vertices[o+4]=m.uv[q+1];vertices[o+5]=0;
    }
  }
  let cache=linkTextureCaches.get(gl);
  if(!cache){cache=new WeakMap();linkTextureCaches.set(gl,cache);}
  const mode=gl.getUniformLocation(program,'linkTextureMode'),sampler=gl.getUniformLocation(program,'linkTexture');
  if(mode===null||sampler===null)throw Error('Link UV shader unavailable');
  const oldActive=gl.getParameter(gl.ACTIVE_TEXTURE);
  gl.activeTexture(gl.TEXTURE0+5);
  const oldTexture=gl.getParameter(gl.TEXTURE_BINDING_2D);
  const oldFlip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
  const oldPremultiply=gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
  try{
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);
    for(const [loc,off,size] of attr){if(loc<0)continue;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);}
    gl.uniform1i(sampler,5);gl.uniform1f(mode,1);
    for(const r of ranges){
      const m=r.material;
      let tex=cache.get(m);
      if(!tex){
        tex=gl.createTexture();if(!tex)throw Error('Link texture allocation failed');
        gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,m.width,m.height,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(m.rgba));
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        cache.set(m,tex);
      }else gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.drawArrays(gl.TRIANGLES,r.start,r.end-r.start);
    }
  }finally{
    gl.uniform1f(mode,0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,oldFlip);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,oldPremultiply);
    gl.bindTexture(gl.TEXTURE_2D,oldTexture);
    gl.activeTexture(oldActive);
  }
}
const patchV34Checkpoint019=patchV34;
patchV34=function(source){
  source=patchV34Checkpoint019(source);
  const swap=(a,b)=>{if(source.split(a).length!==2)throw Error('CP020 anchor missing or repeated: '+a);source=source.replace(a,b);};
  swap('uniform sampler2D shadowMap;uniform sampler2D terrainMask;', 'uniform sampler2D shadowMap;uniform sampler2D terrainMask;uniform sampler2D linkTexture;uniform float linkTextureMode;');
  swap('vec3 col=vcolor;float surfaceGloss=-1.;','vec3 col=vcolor;if(linkTextureMode>.5){vec4 texel=texture2D(linkTexture,vcolor.xy);if(texel.a<.5)discard;col=texel.rgb;}float surfaceGloss=-1.;');
  swap("if(cameraMode==='map'&&walkMode&&!interior){const verts=markerVertices();","if(cameraMode==='map'&&walkMode&&!interior){if(linkActive){try{parent.drawLinkUV(gl,p,walkerBuffer,attr,linkHost);window.linkTextureStatus='UV';}catch(e){window.linkTextureStatus='error';parent.linkIntegrationError=String(e);}finally{bindMain();}}else{const verts=markerVertices();");
  swap('gl.drawArrays(gl.TRIANGLES,0,verts.length/10);bindMain();}window.lightingStatus=', 'gl.drawArrays(gl.TRIANGLES,0,verts.length/10);bindMain();}}window.lightingStatus=');
  return source;
};

/* CP021: source-derived, closed-by-default doorway approach registry.
   Does not authorize movement through solid walls or invent interior rooms. */
function createLinkPortals(parts,world){
  const names=['north annex','west cottage','east cottage','SW cottage','middle cottage','east lower cottage','south hall','south shed','forest shed'];
  const bounds=vertices=>[0,1,2].map(k=>[Math.min(...vertices.map(v=>v[k])),Math.max(...vertices.map(v=>v[k]))]);
  const find=n=>{const ids=parts.flatMap((p,i)=>p[0]===n?[i]:[]);if(ids.length!==1)throw Error('Portal part missing or ambiguous: '+n);return ids[0];};
  const portals=names.map(name=>{
    const doorId=find(name+' door'),wallId=find(name+' walls');
    const d=bounds(parts[doorId][1]),w=bounds(parts[wallId][1]);
    const x=(d[0][0]+d[0][1])/2,z=w[2][1],base=d[1][0],height=d[1][1]-base,width=d[0][1]-d[0][0];
    if(d[2][1]<z-.25||d[2][0]>z+.35||x<w[0][0]||x>w[0][1])throw Error('Unexpected doorway orientation: '+name);
    return Object.freeze({id:name,doorId,wallId,x,z,base,height,width,dir:1,centerHalfWidth:Math.max(0,width/2-world.R),heightDeficit:Math.max(0,world.H-height),interiorReady:false});
  });
  function inspect(p){
    if(!p||![p.x,p.y,p.z].every(Number.isFinite))return null;
    for(const q of portals){
      const outside=(p.z-q.z)*q.dir;
      if(outside<world.R-.015||outside>.65||Math.abs(p.x-q.x)>q.centerHalfWidth||Math.abs(p.y-q.base)>world.STEP)continue;
      if(!world.at(p.x,p.z))continue;
      return {id:q.id,ready:q.interiorReady,reason:q.heightDeficit>0?'local headroom repair required':'interior not connected'};
    }return null;
  }
  function audit(){
    return portals.map(q=>{
      const start=world.at(q.x,q.z+1),near=world.at(q.x,q.z+world.R+.025);
      let stop=null,reason=null;
      if(start){stop=world.step(start,0,-1.5);reason=stop.reason;}
      return {id:q.id,doorId:q.doorId,wallId:q.wallId,headroom:q.height-world.H,width:q.width,centerHalfWidth:q.centerHalfWidth,start:!!start,near:!!near,approachBlock:near?null:world.hit(q.x,q.z+world.R+.025,world.height(q.x,q.z+world.R+.025)),wallStops:!!stop&&reason===q.id+' walls',detected:!!near&&inspect(near)?.id===q.id};
    });
  }
  return {portals,inspect,audit};
}
const patchV34Checkpoint020=patchV34;
patchV34=function(source){
  source=patchV34Checkpoint020(source);
  const swap=(a,b)=>{if(source.split(a).length!==2)throw Error('CP021 anchor missing or repeated: '+a);source=source.replace(a,b);};
  swap('function followWalker(){','const linkPortals=parent.createLinkPortals(data.parts,walkWorld);window.linkPortalAudit=()=>linkPortals.audit();\nfunction followWalker(){');
  swap("function walkStatus(msg){$('status').textContent=msg||('Explore · elevation '+walker.y.toFixed(2)+' map units');}","function walkStatus(msg){const portal=linkPortals.inspect(walker);$('status').textContent=portal?portal.id+' · '+portal.reason:(msg||('Explore · elevation '+walker.y.toFixed(2)+' map units'));}");
  return source;
};
