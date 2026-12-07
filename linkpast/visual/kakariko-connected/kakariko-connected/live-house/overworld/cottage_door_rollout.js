// One modular design; each fitted cottage keeps its own hinge state.
function cottageDoorRegistry(first){
 const doors=new Map([['link-home',first]]);
 return Object.assign(first,{doorFor(id){
  if(!doors.has(id))doors.set(id,makeLinkHomeDoor());
  return doors.get(id);
 }});
}
function cottageDoorSill(room){
 const {x,y,door,half,front}=room,l=x-half-.093,r=x+half+.093;
 const n=door-.047,f=front+.075,wood=[.70,.553,.365],shade=[.42,.318,.233],arr=[];
 const q=(a,b,c,d,col,normal,m=5)=>{for(const t of [a,b,c,a,c,d])arr.push(...t,...col,m,...normal);};
 const h=y+.002;
 // Broad flush saddle slides under the existing arch, with a tapered
 // front edge and anchored shoes at the foot of the jambs.
 q([l,h,n],[l,h,f-.032],[r,h,f-.032],[r,h,n],wood,[0,1,0]);
 q([l,h,f-.032],[l,h-.018,f],[r,h-.018,f],[r,h,f-.032],wood,[0,.874,.486]);
 q([l,y-.12,f],[r,y-.12,f],[r,h-.018,f],[l,h-.018,f],shade,[0,0,1]);
 q([l,y-.12,n],[l,y-.12,f],[l,h-.018,f],[l,h,n],shade,[-1,0,0]);
 q([r,y-.12,f],[r,y-.12,n],[r,h,n],[r,h-.018,f],shade,[1,0,0]);
 for(const sign of [-1,1]){
  const at=x+sign*(half+.059),a=at-.065,b=at+.065,e=door+.109,t=y+.082;
  q([a,h,e],[b,h,e],[b,t,e],[a,t,e],shade,[0,0,1]);
  q([a,t,e],[b,t,e],[b,t,door-.025],[a,t,door-.025],wood,[0,1,0]);
  q([a,h,door-.025],[a,h,e],[a,t,e],[a,t,door-.025],shade,[-1,0,0]);
  q([b,h,e],[b,h,door-.025],[b,t,door-.025],[b,t,e],shade,[1,0,0]);
 }
 return new Float32Array(arr);
}
