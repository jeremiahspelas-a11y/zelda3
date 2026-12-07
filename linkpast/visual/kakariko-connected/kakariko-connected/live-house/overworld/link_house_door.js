// Shared Asset Studio trial mesh, no replacement jamb or proxy door.
function makeLinkHomeDoor(){
 let from=0,to=0,at=0;
 const state=t=>{
  const u=Math.max(0,Math.min(1,(t-at)/470));
  return from+(to-from)*u*u*(3-2*u);
 };
 return {state,passable:t=>state(t)>.935,
  toggle(t){from=state(t);to=1-to;at=t;return to;},
  moving:t=>from!==to&&t<at+470,target:()=>to};
}
function linkHomeDoorMesh(room,m,h,turn,v,start,end){
 // Preserve studio coordinates and original hinge; scale the arch into
 // the same footprint used by the cottage opening and collision lane.
 const sx=1.26,sy=1.26,sz=.94, angle=turn*Math.PI/2,c=Math.cos(angle),s=Math.sin(angle);
 for(let k=start,o=0;k<end;k+=3,o+=10){
  const dx=m.p[k]-h.x,dz=m.p[k+2]-h.z,nx=m.n[k],nz=m.n[k+2];
  const x=h.x+dx*c+dz*s,z=h.z-dx*s+dz*c;
  const X=(nx*c+nz*s)/sx,Y=m.n[k+1]/sy,Z=(-nx*s+nz*c)/sz;
  const l=Math.hypot(X,Y,Z)||1;
  const wooden=k<m.frameWoodEnd||k>=m.movingStart&&k<m.panelWoodEnd;
  v.set([room.x+x*sx,room.y+m.p[k+1]*sy,room.door+z*sz,
    m.c[k],m.c[k+1],m.c[k+2],wooden?5:0,X/l,Y/l,Z/l],o);
 }
 return v;
}
function linkHomeFloor(room){
 const {x0,x1,door,back,y,x}=room;
 const L=x0+.245,R=x1-.245,N=back+.255,F=door-.044;
 const image='r260-link-home.png',rect=[L,N,R-L,F-N];
 const v=[],m=58;
 const quad=(a,k,c)=>{for(const i of [0,1,2,0,2,3])v.push(...a[i],...c,k,0,1,0);};
 quad([[L,y+.002,N],[L,y+.002,F],[R,y+.002,F],[R,y+.002,N]],m,[1,1,1]);
 quad([[x-room.half,y,F],[x-room.half,y,door+.085],[x+room.half,y,door+.085],[x+room.half,y,F]],5,[.40,.286,.17]);
 return {image,rect,v:new Float32Array(v)};
}
// Occupied footprints traced from the lit room's visible furniture feet.
// Do not treat the full projected sprite silhouette of a wall as a floor obstacle.
const LINK_HOME_TABLE_FEET=[[297,428,336,448],[403,380,456,411],[420,364,435,376],
 [422,416,440,425],[308,350,337,380],[296,346,310,383],[448,426,465,440]];
function linkHomeFloorBlocked(room,x,z,r){
 const L=room.x0+.245,R=room.x1-.245,N=room.back+.255,F=room.door-.044;
 const u=272+(x-L)/(R-L)*224,v=320+(z-N)/(F-N)*176;
 return LINK_HOME_TABLE_FEET.some(([a,b,c,d])=>u+r*224/(R-L)>a&&u-r*224/(R-L)<c&&v+r*176/(F-N)>b&&v-r*176/(F-N)<d);
}
