/* Reusable visual kit. Inputs are source-aligned footprints; gameplay reads the unmodified grid. */
 function environmentKit(s,config,v,put,box,ground=null){
  const shade=(c,k)=>c.map(x=>x*k);
  const color=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
  const seed=(a,b)=>{const h=Math.sin(a*12.9898+b*78.233+40.41)*43758.5453;return h-Math.floor(h);};
  function N(a,b,c){const u=b.map((t,i)=>t-a[i]),w=c.map((t,i)=>t-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const k=Math.hypot(...n)||1;return n.map(x=>x/k);}
  function face(a,b,c,d,col,m=0,flip=false){
   const q=flip?[d,c,b,a]:[a,b,c,d];put(q,N(q[0],q[1],q[2]),col,m);
  }
  const tri=(a,b,c,col,mat=0)=>{
   const n=N(a,b,c);
   for(const p of [a,b,c])v.push(...p,...col,mat,...n);
  };
  const sample=(x,z)=>ground?ground(x,z):areaHeight(s,x,z);
  function local(u,w){return [s.ox+u,s.oz+w];}
  function lathe(x,z,y,rings,segments,colors,mat=0,key=0){
   const angular=i=>2*Math.PI*i/segments;
   const vtx=(j,i)=>{
    const a=angular(i),[h,r,dz=0,dx=0]=rings[j],jr=.90+.20*seed(i%segments,key),jv=(seed(i%segments,key+19)-.5)*.082;
    return [x+dx+Math.cos(a)*r*jr,y+h+jv*r,z+dz+Math.sin(a)*r*jr];
   };
   for(let j=1;j<rings.length;j++)for(let i=0;i<segments;i++){
    const a=vtx(j-1,i),b=vtx(j,i),c=vtx(j,i+1),d=vtx(j-1,i+1);
    if(mat===33){
     const nn=(j,i)=>{
      const lo=rings[Math.max(0,j-1)],hi=rings[Math.min(rings.length-1,j+1)],vy=(lo[1]-hi[1])/Math.max(.03,hi[0]-lo[0]),len=Math.hypot(vy,1);
      return [Math.cos(angular(i))/len,vy/len,Math.sin(angular(i))/len];
     };
     for(const [p,jj,ii] of [[a,j-1,i],[b,j,i],[c,j,i+1],[a,j-1,i],[c,j,i+1],[d,j-1,i+1]]){
      v.push(...p,...colors[Math.min(j-1,colors.length-1)],mat,...nn(jj,ii));
     }
    }else face(a,b,c,d,shade(colors[Math.min(j-1,colors.length-1)],.92+seed(i,j+key)*.16),mat);
   }
   const j=rings.length-1;
   for(let i=1;i<segments-1;i++)tri(vtx(j,0),vtx(j,i+1),vtx(j,i),colors.at(-1),mat);
  }
  function rail(a,b,y0,y1,width,depth,c){
   const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
   const ax=-dz/l*width,bz=dx/l*width;
   const p=(t,S,h)=>[a[0]+dx*t+S*ax,y0+(y1-y0)*t+h,a[1]+dz*t+S*bz];
   face(p(0,-1,0),p(0,-1,depth),p(1,-1,depth),p(1,-1,0),c,5);
   face(p(1,1,0),p(1,1,depth),p(0,1,depth),p(0,1,0),shade(c,.9),5);
   face(p(0,-1,depth),p(0,1,depth),p(1,1,depth),p(1,-1,depth),shade(c,1.13),5);
  }
  function fence(){
   const point=([x,z])=>local((x+4)/16,(z+13)/16),c=color('#967655');
   const stake=config.postStyle;
   const woods=stake?.palette?.map(rgb=>rgb.map(q=>q/255));
   for(const a of config.posts){
    const [x,z]=point(a),y=sample(x,z),h=.68+seed(...a)*.16;
    if(!stake){
     lathe(x,z,y,[[0,.09],[.038,.115],[h-.10,.095],[h,.064]],6,[shade(c,.68),c,shade(c,1.14)],5,a[0]+a[1]);
     continue;
    }
    // The approved studio stake profile, opt-in by source owner. Mount the
    // post at the surveyed footprint instead of moving the collar/rail toe.
    const r=stake.radius,n=24,tau=Math.PI*2;
    const rings=[[0,r*.917],[.052,r],[h-.043,r],[h,r*.84],[h+.003,r*.60],[h+.003,r*.30]];
    const pt=(j,t)=>[x+Math.cos(t)*rings[j][1],y+rings[j][0],z+Math.sin(t)*rings[j][1]];
    const normal=(t,d)=>{const k=Math.hypot(1,d);return [Math.cos(t)/k,d/k,Math.sin(t)/k];};
    const vertex=(p,n,k)=>v.push(...p,...woods[k],5,...n);
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
     const t=tau*i/n,T=tau*(i+1)/n,slope=(rings[j][1]-rings[j+1][1])/(rings[j+1][0]-rings[j][0]||1);
     const A=pt(j,t),B=pt(j+1,t),C=pt(j+1,T),D=pt(j,T);
     const N=j>=3?[0,1,0]:normal(t,slope),M=j>=3?[0,1,0]:normal(T,slope);
     const color=j===0?0:j===1?(i%7===2?0:1):j===2?2:j===3?2:1;
     for(const [p,n] of [[A,N],[B,N],[C,M],[A,N],[C,M],[D,M]])vertex(p,n,color);
    }
    for(const [j,sign,k] of [[0,-1,0],[rings.length-1,1,2]])for(let i=0;i<n;i++){
     const N=[0,sign,0];
     vertex([x,y+rings[j][0],z],N,k);
     vertex(pt(j,tau*(i+(sign===1?1:0))/n),N,k);
     vertex(pt(j,tau*(i+(sign===1?0:1))/n),N,k);
    }
   }
   for(const [a,b] of config.rails){
    const p=point(a),q=point(b),aY=sample(...p),bY=sample(...q);
    rail(p,q,aY+.44,bY+.43,.056,.096,woods?.[1]??c);
    rail(p,q,aY+.25,bY+.25,.045,.069,woods?.[0]??shade(c,.83));
   }
  }
  function terrace({toe,crest,exposure,moss,gaps=[]}){
   const sampleLine=(points,i,t)=>points[i].map((a,k)=>a+(points[i+1][k]-a)*t);
   for(let i=0;i<toe.length-1;i++){
    const count=Math.max(1,Math.ceil(Math.hypot(toe[i+1][0]-toe[i][0],toe[i+1][1]-toe[i][1])/.61));
    function ring(k){
     const t=k/count,a=sampleLine(toe,i,t),b=sampleLine(crest,i,t);
     const jitter=Math.sin((a[0]+a[1])*5.7)*.024, rock=exposure*(.88+.20*Math.sin((a[0]+a[1])*2.17)*.5),g=(A,B)=>sample(...local(A,B));
     return [[0,-.031],[.19,.17],[.51,.66],[.72,1.0],[.92,.72],[1,-.027]].map(([r,dy],j)=>{
      const x=a[0]+(b[0]-a[0])*r,z=a[1]+(b[1]-a[1])*r;
      const [X,Z]=local(x,z);return [X,g(x,z)+(dy>0?dy*rock+jitter:dy),Z];
     });
    }
    const rows=Array.from({length:count+1},(_,k)=>ring(k));
    const flip=N(rows[0][0],rows[1][0],rows[1][1])[1]<0;
    const norm=(r,j)=>{
     const a=rows[Math.max(0,r-1)][j],b=rows[Math.min(count,r+1)][j],p=rows[r][Math.max(0,j-1)],q=rows[r][Math.min(rows[0].length-1,j+1)];
     const tip=a.map((c,k)=>c+q[k]-p[k]),n=N(a,b,tip);return flip?n.map(x=>-x):n;
    };
    const palette=['#796d57','#8c7b62','#a19378','#8d8064','#817459'].map(color);
    for(let k=0;k<count;k++)for(let j=0;j<rows[k].length-1;j++){
     const points=[[k,j],[k+1,j],[k+1,j+1],[k,j+1]],mat=j>=3&&moss?1:11;
     const loc=points.map(([r,t])=>rows[r][t]),bx=loc.reduce((a,p)=>a+p[0],0)*.25-s.ox,bz=loc.reduce((a,p)=>a+p[2],0)*.25-s.oz;
     if(gaps.some(([x,z,u,w])=>bx>=x&&bx<=u&&bz>=z&&bz<=w))continue;
     const c=j>=3&&moss?color(j===3?'#78805b':'#6e7951'):palette[j];
     for(const i of (flip?[3,2,1,3,1,0]:[0,1,2,0,2,3])){
      const [r,t]=points[i],p=rows[r][t],varColor=1+.11*Math.sin(p[0]*2.88+p[2]*3.9)*Math.cos(p[2]*.82);
      v.push(...p,...shade(c,varColor),mat,...norm(r,t));
     }
    }
   }
  }
  function lowShrub(x,z){
   const y=sample(x,z),k=seed(x-s.ox,z-s.oz);
   if(typeof ROM_PROP_MODE!=='undefined'&&ROM_PROP_MODE){
    romPropDraw(ROM_PROP.models.bush,x,y,z,v,.53+.11*k);return;
   }
   const green=['#344a35','#496a43','#6b8851'].map(color);
   lathe(x,z,y,[[.02,.15],[.15,.26],[.28+k*.09,.24], [.47+k*.11,.08]],7,green,33,Math.floor(k*300));
  }
  function shrub(){for(const [i,j] of config.shrubs)lowShrub(...local(i,j));}
  function stump(){
   for(const [i,j] of config.stumps){
    const [x,z]=local(i,j),y=sample(x,z);
    lathe(x,z,y,[[0,.53],[.16,.39],[.34,.285],[.55,.27]],10,['#5d4c38','#7c6044','#a48962'].map(color),5,11*i);
    for(const [r,col]of [[.235,'#b49968'],[.204,'#876b46'],[.181,'#b89b66'],[.139,'#997750'],[.108,'#c3a774'],[.068,'#866740']]){
     const Y=y+.552+(.235-r)*.043;
     for(let i=0;i<12;i++){const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
      tri([x,Y,z],[x+r*Math.cos(b),Y,z+r*Math.sin(b)],[x+r*Math.cos(a),Y,z+r*Math.sin(a)],color(col),0);
     }
    }
   }
  }
  return {fence,terrace,shrub,stump,lowShrub};
 }
