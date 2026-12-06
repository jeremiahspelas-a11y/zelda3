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