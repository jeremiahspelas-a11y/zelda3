// Rendering-independent input and silhouette helpers, shared with headless tests.
function enqueueSwordIntent(queue,intent,now){
 if(queue.length<2)queue.push({intent,until:now+520});
}
function consumeSwordIntent(queue,now,canStart,start){
 while(queue.length&&queue[0].until<now)queue.shift();
 if(!queue.length||!canStart)return false;
 if(!start(queue[0].intent))return false;
 queue.shift();return true;
}
function flightPosition(from,to,t,arc){
 const u=Math.max(0,Math.min(1,t)),v=u*(1-u);
 return {x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u+arc*4*v,z:from.z+(to.z-from.z)*u};
}
function propBreakMotion(o,yaw,age,i){
 const k=Math.max(0,Math.min(1,age)),bush=o.kind==='bush';
 const a=yaw+(i-3.5)*.58+Math.sin(i*7.13)*.28;
 const distance=k*(.38+(i%4)*.10),arc=k*(1-k)*(.82+(i%3)*.38);
 return {x:o.x+Math.sin(a)*distance,y:o.y+.045+.30*(1-k)+arc,z:o.z+Math.cos(a)*distance,
  angle:a+k*(bush?4.1:2.2)*(i%2?1:-1),size:(.105+(i%3)*.023)*(1-k*k)};
}
