// Game-only rules; the encounter provides the actual swept, same-floor contact.
const SHIELD_BLOCKED='shield-blocked';
function shieldContact(player,yaw,enemy,phase) {
 const x=enemy?.x-player?.x,z=enemy?.z-player?.z;
 const d=Math.hypot(x,z),dy=Math.abs(enemy?.y-player?.y);
 if(!['guarding','impact'].includes(phase)||player?.drop||!Number.isFinite(yaw)||!Number.isFinite(d)||!Number.isFinite(dy)||dy>=.43||d<=.015)
  return 'hit';
 const face=(x*Math.sin(yaw)+z*Math.cos(yaw))/d;
 return face>=.56?'block':'flanked';
}
