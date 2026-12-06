'use strict';
const $=s=>document.getElementById(s),c=$('scene'),ctx=c.getContext('2d');
let key='elder',yaw=-.33,planView=false,roof=false,trace=null,raf=0,down=null;
const colors={gold:'#f9cd76',green:'#a3d4a4',rose:'#ee9d92'};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const round=n=>Math.round(n*100)/100;
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const shade=(s,k)=>'rgb('+rgb(s).map(n=>Math.round(Math.min(255,n*k))).join(',')+')';
function scene(){return HOUSE_FIT[key]}
function roomWall(i,side){
 const b=scene(),r=b.rooms[i].rect,steps=[];
 const off=.34;
 for(const d of b.doors)if(d.room===i&&d.side===side)steps.push([d.at[0]-off,d.at[0]+off,'gold']);
 if(key==='elder'&&((i===0&&side==='E')||(i===1&&side==='W'))){const q=b.join;steps.push([q-off,q+off,'green']);}
 if(key==='sweeper'&&((i===0&&side==='E')||(i===1&&side==='W'))){const q=b.join;steps.push([q-off,q+off,'rose']);}
 return steps;
}
function draw(){
 const b=scene();let w=c.clientWidth,h=c.clientHeight,dpr=Math.min(devicePixelRatio||1,2);if(w<1||h<1)return;
 if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const x0=Math.min(...b.shells.map(s=>s.x0)),x1=Math.max(...b.shells.map(s=>s.x1)),z0=Math.min(...b.shells.map(s=>s.z0)),z1=Math.max(...b.shells.map(s=>s.z1)),mx=(x1+x0)/2,mz=(z1+z0)/2;
 const angle=planView?0:yaw,co=Math.cos(angle),si=Math.sin(angle),pitch=planView?1:.66,up=planView?0:.73;
 const spanX=Math.abs(co)*(x1-x0+2.5)+Math.abs(si)*(z1-z0+2.5),spanZ=Math.abs(si)*(x1-x0+1.3)+Math.abs(co)*(z1-z0+1.3);
 const sc=Math.min(w*.96/spanX,h*.83/(spanZ*pitch+(roof?3.3:1.6)*up));
 const shift=roof?.52:.48;
 function p(x,z,y=0){const dx=x-mx,dz=z-mz;return [w*.5+(dx*co-dz*si)*sc,h*shift+(dx*si+dz*co)*sc*pitch-y*sc*up];}
 function polygon(q,fill,stroke=null,width=1){if(!q.length)return;ctx.beginPath();for(let i=0;i<q.length;i++)i?ctx.lineTo(...q[i]):ctx.moveTo(...q[i]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
 function line(a,b,color,width=1){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
 function rect(r,y){const [x,z,u,v]=r;return [[x,z,y],[u,z,y],[u,v,y],[x,v,y]].map(q=>p(...q));}
 function text(s,x,y,style='#f7ead3',size=13){ctx.font='600 '+size+'px system-ui,sans-serif';ctx.textAlign='center';ctx.fillStyle=style;ctx.strokeStyle='#15251f';ctx.lineWidth=3;ctx.lineJoin='round';ctx.strokeText(s,x,y);ctx.fillText(s,x,y);}
 const faces=[];
 function face(v,col,base=0,stroke){const depth=v.reduce((n,[x,z,y])=>n+((x-mx)*si+(z-mz)*co)+y*.7,0)/v.length;faces.push({v,col,depth:base+depth,stroke});}
 function box(bounds,ya,yb,col){
  const [x,z,u,v]=bounds;
  if(!planView){
   if(co>.0)face([[x,v,ya],[u,v,ya],[u,v,yb],[x,v,yb]],shade(col,.69));
   else face([[x,z,ya],[u,z,ya],[u,z,yb],[x,z,yb]],shade(col,.72));
   if(si<0)face([[x,z,ya],[x,v,ya],[x,v,yb],[x,z,yb]],shade(col,.80));
   else face([[u,z,ya],[u,v,ya],[u,v,yb],[u,z,yb]],shade(col,.80));
  }
  face([[x,z,yb],[u,z,yb],[u,v,yb],[x,v,yb]],col,0,'#664e352a');
 }
 // Unchanged external shell outlines over a measured world grid.
 for(let x=Math.floor(x0-3);x<=Math.ceil(x1+3);x++)line(p(x,z0-2),p(x,z1+2),'#77978528');
 for(let z=Math.floor(z0-2);z<=Math.ceil(z1+2);z++)line(p(x0-3,z),p(x1+3,z),'#77978528');
 for(const s of b.shells)polygon(rect([s.x0,s.z0,s.x1,s.z1],-.02),'#14251e','#8fb09b',1.4);
 if(!roof){
  for(let i=0;i<b.rooms.length;i++){
   const r=b.rooms[i],[x,z,u,v]=r.rect;
   polygon(rect(r.rect,.02),r.color,'#e9cb9b55',1);
   for(let zz=z+.2,j=0;zz<v;zz+=.22,j++){line(p(x,zz,.025),p(u,zz,.025),'#4a30242c');for(let xx=x+(j%2)*.35+.4;xx<u;xx+=.64)line(p(xx,zz,.025),p(xx,Math.min(v,zz+.21),.025),'#50372724');}
   for(const o of r.items){box(o.rect,0,o.h,o.color);if(o.kind==='Bed'){const [l,t,q,g]=o.rect;box([l+.02,t+.03,q-.02,t+(g-t)*.23],o.h,o.h+.065,'#e3d6b1');}}
   for(const side of ['N','S','W','E']){
    const horiz=side==='N'||side==='S';const loc={N:z,S:v,W:x,E:u}[side];let beg=horiz?x:z,end=horiz?u:v;
    const wall=(a,bb)=>{if(bb<=a+.02)return;const t=.14,r={N:[a,loc,bb,loc+t],S:[a,loc-t,bb,loc],W:[loc,a,loc+t,bb],E:[loc-t,a,loc,bb]}[side];const tall=side==='N'?.53:side==='S'?.25:.37;box(r,0,tall,'#ddd1b4');box(r,tall,tall+.06,'#724e34');};
    for(const [a,bb,k] of roomWall(i,side)){wall(beg,a);beg=bb;let r=horiz?[a,loc-.07,bb,loc+.07]:[loc-.07,a,loc+.07,bb];box(r,0,.055,colors[k]);if(k==='rose'&&!trace?.reveals)box(r,.055,.48,'#a66b5d');}
    wall(beg,end);
   }
  }
 }else{
  for(const r of b.shells){
   const {x0:x,z0:z,x1:u,z1:v,height:hh}=r,m=(z+v)/2;
   box([x,z,u,v],0,hh*.78,'#c6ac86');
   const peaks=hh*.78+Math.min(1.18,(v-z)*.28),e=hh*.78;
   face([[x,z,e],[u,z,e],[u,m,peaks],[x,m,peaks]],'#76624f',8,'#34281c');
   face([[x,m,peaks],[u,m,peaks],[u,v,e],[x,v,e]],'#a17958',8,'#34281c');
   face([[x,z,e],[x,m,peaks],[x,v,e]],'#c0a379',3,'#684d36');
   face([[u,z,e],[u,m,peaks],[u,v,e]],'#b0916e',3,'#684d36');
  }
 }
 faces.sort((a,b)=>a.depth-b.depth);for(const f of faces)polygon(f.v.map(q=>p(...q)),f.col,f.stroke);
 if(!roof)for(let i=0;i<b.rooms.length;i++){
  const r=b.rooms[i],s=r.mid,q=p(s[0],s[1],planView?.04:.22);text(r.name,q[0],q[1], '#fbecd1',w<550?11:14);
 }
 for(const d of b.doors){
  const [x,z]=d.at,a=p(x,z+(d.side==='N'?-.18:.18),.08),s=p(x,z+(d.side==='N'?-.66:.66),0);
  line(a,s,colors.gold,2);ctx.beginPath();ctx.arc(...s,4,0,Math.PI*2);ctx.fillStyle=colors.gold;ctx.fill();text(d.title,s[0],s[1]+(d.side==='N'?-8:15),colors.gold,w<550?10:12);
 }
 if(trace&&!roof){
  const arr=trace.points,head=trace.f*(arr.length-1),k=Math.min(arr.length-2,Math.floor(head));
  for(let i=1;i<arr.length;i++)line(p(...arr[i-1],.08),p(...arr[i],.08),'#e3f3bbaa',2);
  const a=arr[k],t=arr[k+1],f=head-k,q=p(a[0]+(t[0]-a[0])*f,a[1]+(t[1]-a[1])*f,.16);
  if(!planView)line(q,[q[0],q[1]-10],'#d5ed8b',4);
  ctx.beginPath();ctx.arc(q[0],q[1]-(planView?0:11),6,0,Math.PI*2);ctx.fillStyle='#f0f798';ctx.fill();ctx.lineWidth=1;ctx.strokeStyle='#224631';ctx.stroke();
 }
 text('N ↑',w-38,24,'#d9e6ce',11);
}
function mode(){ $('plan').setAttribute('aria-pressed',planView);$('plan').textContent=planView?'3D view':'Top view';$('roof').setAttribute('aria-pressed',roof);$('roof').textContent=roof?'Remove roof':'Show roof';$('tag').textContent=(roof?'ROOF ON':'ROOF OFF')+(planView?' · TOP VIEW':' · DRAG TO ORBIT');draw();}
function run(path){cancelAnimationFrame(raf);roof=false;mode();trace={points:path.points,f:0,reveals:path.title==='Through the secret wall'};$('status').textContent='Tracing: '+path.title;const start=performance.now(),duration=(path.points.length-1)*410;const sample=now=>{trace.f=reduced?1:Math.max(0,Math.min(1,(now-start)/duration));draw();if(trace.f<1)raf=requestAnimationFrame(sample);else $('status').textContent='Trace complete: '+path.title+'.';};raf=requestAnimationFrame(sample);}
function setup(){
 cancelAnimationFrame(raf);trace=null;const b=scene();$('title').textContent=b.title;$('note').textContent=b.note;$('status').textContent='Pick a route to trace it.';
 $('paths').replaceChildren(...b.tests.map(t=>{const el=document.createElement('button');el.textContent=t.title;el.onclick=()=>run(t);return el;}));
 $('crops').replaceChildren(...b.rooms.map(r=>{
  const x=document.createElement('figure'),m=document.createElement('img'),f=document.createElement('figcaption');
  m.loading='lazy';m.src=r.sourceImage;m.alt='SNES reference for '+r.name;f.textContent=r.name+' · ROM room '+r.source;x.append(m,f);return x;
 }));
 $('doorData').replaceChildren(...b.doors.map(d=>{const x=document.createElement('li');x.textContent=d.title+': exterior tile '+d.source.join(', ')+' · facing '+d.side+'.';return x;}));
 mode();
}
$('building').onchange=()=>{key=$('building').value;setup()};
$('roof').onclick=()=>{roof=!roof;mode()};$('plan').onclick=()=>{planView=!planView;mode()};
$('turn').onclick=()=>{planView=false;yaw-=Math.PI/4;mode()};$('turn2').onclick=()=>{planView=false;yaw+=Math.PI/4;mode()};
c.addEventListener('pointerdown',e=>{down={p:e.pointerId,x:e.clientX};c.setPointerCapture(e.pointerId);});
c.addEventListener('pointermove',e=>{if(!down||e.pointerId!==down.p||planView)return;yaw+=(e.clientX-down.x)*.012;down.x=e.clientX;draw();});
for(const type of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(type,()=>down=null);
new ResizeObserver(draw).observe(c);setup();
