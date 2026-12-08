// SNES-inspired 2.5D framing from real room geometry, not the atlas camera.
// North stays at the top and the far furniture doesn't shrink in perspective.
function overheadOpeningFrame(room,aspect){
 const width=room.x1-room.x0,deep=room.front-room.back;
 const b=basis(0,-Math.PI*.414),halfX=Math.max(width*.556,(deep*.60+.32)*aspect);
 const halfY=halfX/aspect,center=[(room.x0+room.x1)*.5,room.y+.46,(room.back+room.front)*.5+.16];
 const lift=4.4,headroom=halfY*.175;
 const origin=center.map((v,i)=>v+b.back[i]*lift-b.up[i]*headroom);
 return {origin,b,halfX,halfY,perspective:false};
}
