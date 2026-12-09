"""Apply opening items to the existing shipped scene; requires the private extracted Lamp cue."""
import argparse,json,shutil
from pathlib import Path
P=Path(__file__).resolve().parent
def apply(s,cue):
 if 'const OPENING_LAMP_COST=' in s:return s
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:125],s.count(a))
  s=s.replace(a,b,1)
 def before(a,b):one(a,b+a)
 before('const DUNGEON_RECEIPT_MS=',(P/'lamp.js').read_text()+'\n')
 before('const TREASURE_ENTRY_EFFECTS=','const OPENING_LAMP_AUDIO='+json.dumps(cue,separators=(',',':'))+';\n')
 one('makeRomEffects(audio,{...SECRET_REVEAL_FX,','makeRomEffects(audio,{...OPENING_LAMP_AUDIO,...SECRET_REVEAL_FX,')
 before(' const dungeonNow=',''' let lampFlash=null,lampTorch=null;
 function lampAt(now){
  const used=lampFlash?.scene===scene&&now>=lampFlash.at&&now<lampFlash.at+OPENING_LAMP_FLASH?lampFlash:null;
  const torch=lampTorch?.scene===scene&&now<lampTorch.until?lampTorch:null;
  return {used,torch};
 }
 function openingLampLights(now){
  const {used,torch}=lampAt(now);
  const fall=used?1-(now-used.at)/OPENING_LAMP_FLASH:0;
  return {live:!!(used||torch||(lampTorch&&lampTorch.scene===scene)||(lampFlash&&lampFlash.scene===scene)),
          flame:used?[used.x,used.y+.12,used.z,fall]:[0,0,0,0],
          torch:torch?[torch.x,torch.y+.16,torch.z,.90+.10*Math.sin(now*.019)]:[0,0,0,0]};
 }
 function changeOpeningLamp(){
  const r=lightSave.get();
  if(r.error||!r.data.lamp)return;
  try{writeAdventure({...r.data,activeItem:openingLampEquipped(r.data)?null:'lamp'});}
  catch{msg('Could not save equipment');return;}
  dirty=true;
 }
 function useOpeningLamp(){
  if(!allowed()||!touchActor||walker.drop||propHeld||propPending||dungeonHeld||dungeonPendingPot||touchActor.guardPlanted||swordPressAt!==null||rollingUntil>performance.now()||castleDodge)return;
  const now=performance.now();if(lampAt(now).used)return;
  const r=lightSave.get(), use=spendOpeningLamp(r.data);
  if(r.error||!use.ok){msg(r.error||use.reason);return;}
  const dx=Math.sin(linkYaw),dz=Math.cos(linkYaw);
  const torch=openingCellarTorch(scene,castleCellar85);
  const canLight=openingTorchReach(walker,linkYaw,torch,(x,z)=>!!free(scene,x,z,0));
  let reach=.52;
  while(reach>.20&&scene&&!free(scene,walker.x+dx*reach,walker.z+dz*reach,0))reach-=.10;
  try{writeAdventure(use.next);}catch{msg('Could not save magic');return;}
  lampFlash={scene,at:now,x:walker.x+dx*reach,y:walker.y+.56,z:walker.z+dz*reach};
  if(canLight&&!lampAt(now).torch)lampTorch={...torch,scene,until:now+OPENING_TORCH_MS};
  dungeonCue('item.lamp');
  msg(canLight?'Torch lit':'Lamp · '+use.next.magic+'/128 magic');
  dirty=true;refresh();syncExplore(true);
 }
''')
 before("  if(!out.length)return;\n  dungeonMeshBuffer",'''  const torchModel=openingCellarTorch(scene,castleCellar85),lampState=lampAt(now);
  if(torchModel){
   const {x,y,z}=torchModel,g=y-.58;
   mesh.box(x-.18,x+.18,z-.18,z+.18,g,.06,[.36,.22,.13]);
   mesh.box(x-.045,x+.045,z-.045,z+.045,g+.045,.47,[.41,.29,.15]);
   mesh.box(x-.13,x+.13,z-.13,z+.13,y-.105,.075,[.56,.39,.17]);
   mesh.box(x-.055,x+.055,z-.055,z+.055,y-.040,.062,[.26,.17,.115]);
   if(lampState.torch)emitOpeningLampFlame(put,torchModel,now,1.22);
  }
  if(lampState.used)emitOpeningLampFlame(put,lampState.used,now,.70+.30*Math.sin((now-lampState.used.at)/OPENING_LAMP_FLASH*Math.PI));
  if(lampFlash?.scene===scene&&!lampState.used)lampFlash=null;
  if(lampTorch?.scene===scene&&!lampState.torch)lampTorch=null;
''')
 # Stand collides independently of native terrain. The original $C0 stamp is a torch,
 # not a floor-wide wall; retain the original grid everywhere else.
 before("  if(s.type==='room'&&s.id===47)return westWell.at(x,z,r);","  const stand=s.type==='room'&&s.id===85?openingCellarTorch(s,castleCellar85):null;\n  if(stand&&Math.hypot(x-stand.x,z-stand.z)<.18+r)return null;\n")
 one("   ['Move & look','Move with the left stick.", "   ['Y · Item','Tap Y to use your equipped Lamp. Equip or stow it from Pause → Equipment.'],\n   ['Move & look','Move with the left stick.")
 before("  const inventory=document.createElement('ul');gear.append(inventory);",'''  const lampHelp=document.createElement('p');lampHelp.className='opening-lamp-help';
  const lampEquip=btn('Equip Lamp','Equip Lamp in the Y slot',()=>{
   changeOpeningLamp();padMenu.dispatchEvent(new Event('game-pause'));
  });lampEquip.className='opening-lamp-equip';lampEquip.hidden=true;
''')
 before("  menuList.id='hybrid-view';", "  gear.append(lampHelp,lampEquip);\n")
 before('   inventory.replaceChildren(...list);','''   lampEquip.hidden=!state.lamp;
   const inSlot=state.lamp&&openingLampEquipped(lightSave.get().data);
   lampEquip.textContent=inSlot?'Stow Lamp':'Equip Lamp';
   lampEquip.setAttribute('aria-label',inSlot?'Stow the Lamp from the Y item slot':'Equip the Lamp in the Y item slot');
   lampHelp.textContent=state.lamp?(inSlot?'Y · Lamp equipped. ':'Lamp stowed. ')+state.magic+'/128 magic. One use costs 4.':'No item equipped yet.';
''')
 # The menu runs after all controller buttons are initialized on first user pause.
 before('  bBtn.hidden=looking||!storyGearReady()&&!dungeonCarrying();','''  const lampData=lightSave.get().data;
  yItemBtn.hidden=looking||!openingLampEquipped(lampData)||!!homeOpening?.active||!!tableau;
  if(!yItemBtn.hidden){
   const mana=Math.max(0,Math.min(128,Number(lampData.magic)||0));
   yItemBtn.dataset.dry=String(mana<OPENING_LAMP_COST);
   yItemBtn.setAttribute('aria-label','Y: Use Lamp ('+mana+' magic)');
  }
''')
 before(" const [zBtn,zCaption]=padded('Z',",''' const [yItemBtn]=padded('Y','Y: Use Lamp','oot-item opening-item','Lamp',useOpeningLamp);
 yItemBtn.hidden=true;
 if(compactPlay)bindPlayTap(yItemBtn);
''')
 before("  if(e.code==='KeyX'){e.preventDefault();swordKey=true;","  if(e.code==='KeyY'&&openingLampEquipped(lightSave.get().data)){e.preventDefault();useOpeningLamp();return;}\n")
 one('swordLift,drawDungeonObjects,storyGearReady','swordLift,drawDungeonObjects,openingLampLights,storyGearReady')
 before('uniform vec3 sunDir,lightRight,lightUp,viewDir;', 'uniform vec4 openingLampPoint,openingTorchPoint;\n')
 before('void main(){if(portalDrawMode>.5){gl_FragColor=', '''vec3 openingWarmth(vec4 light,vec3 p,vec3 n){
 if(light.w<=0.)return vec3(0.);
 vec3 d=light.xyz-p;float len=length(d);
 if(len>=2.65)return vec3(0.);
 float spread=(1.-smoothstep(.35,2.65,len))/(1.+len*len*.35);
 return vec3(.62,.29,.089)*light.w*spread*(.33+.67*max(0.,dot(n,d/max(len,.001))));
}
''')
 # Dedicated emissive material; leave reserved water markers alone.
 one('bool moatPaint=kind>66.5','if(kind>63.48&&kind<63.52){gl_FragColor=vec4(vcolor,1.);return;}\n bool moatPaint=kind>66.5')
 one('+linkHouseBounce(world,N));float gloss=', '+linkHouseBounce(world,N)+openingWarmth(openingLampPoint,world,N)+openingWarmth(openingTorchPoint,world,N));float gloss=')
 before(' const clock=now*.001,cottageCutaway=', ''' const openingLampFrame=conn.openingLampLights(now);
 if(openingLampFrame.live&&now-lastOpeningLampFrame>32){lastOpeningLampFrame=now;dirty=true;}
''')
 one('lastCloudFrame=0,lastSourceFrame=0;function draw()', 'lastCloudFrame=0,lastSourceFrame=0,lastOpeningLampFrame=0;function draw()')
 before("bindMain();gl.uniform1f(gl.getUniformLocation(p,'palaceCut'),0);",'''bindMain();
gl.uniform4fv(gl.getUniformLocation(p,'openingLampPoint'),openingLampFrame.flame);
gl.uniform4fv(gl.getUniformLocation(p,'openingTorchPoint'),openingLampFrame.torch);
''')
 before('</style><script type="importmap">', '''

#oot-pad .opening-item{left:68px;bottom:110px;min-width:53px;min-height:48px;background:linear-gradient(#e2b86a,#826229);color:#211a0c;border-color:#ffe5a8}
#oot-pad .opening-item[data-dry=true]{filter:saturate(.62)}
#oot-pad .opening-item[hidden],.hybrid-pause .opening-lamp-equip[hidden]{display:none}
.hybrid-pause .opening-lamp-equip{min-height:44px;width:100%;background:#604925}
.hybrid-pause .opening-lamp-help{font-size:.86rem;line-height:1.3;color:#f1d5a3;margin:.52rem 0}
''')
 return s

def main():
 ap=argparse.ArgumentParser(description=__doc__)
 ap.add_argument('game',type=Path,help='dist/connected-village or a copy of it')
 ap.add_argument('private_assets',type=Path)
 a=ap.parse_args()
 cue=json.loads((a.private_assets/'lamp-flame.json').read_text())
 assert cue['romSha1']=='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
 e=cue['cues']['item.lamp']
 assert (e['apuPort'],e['command'],e['file'])==(2,42,'lamp-flame.opus')
 src=a.private_assets/e['file']
 assert src.read_bytes().startswith(b'OggS')
 p=a.game/'index.html'
 updated=apply(p.read_text(),cue['cues'])
 (a.game/'rom-audio').mkdir(exist_ok=True)
 shutil.copyfile(src,a.game/'rom-audio'/e['file'])
 with p.open('w') as f:f.write(updated)

if __name__=='__main__':main()
